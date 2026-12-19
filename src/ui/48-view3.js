/* 48-view3.js — the 3-D picture of a cabinet, drawn on the graphics card (three.js, the same library the realistic
   room picture loads). Replaces the live software-drawn view in the cabinet workspace: smooth turning at full
   sharpness, lit boards with crisp outlines, doors that swing on their hinges and drawers that run out, and — in the
   same picture — click a board to change it, or switch "Kraštai" on and click an edge to band it.
   Built from the engine's real parts (r.panels with their placement), so it shows exactly what will be cut.
   The live view stays for what this one does not do yet: editing connectors (Jungtys) and 3-D constructions.
   Cabinet axes: x right, y from the front to the back, z up → the whole model sits in a group turned −90° about x. */
var NV3 = { T: null, OC: null, loading: false, failed: false, R: null, scene: null, cam: null, ctl: null, root: null, env: null,
  open: 0.65, mode: 'assembly', edges: false, focus: null, joints: false, jSel: null, jBoth: true, jpick: [], jdrag: null, dims: true, handles: false, hw: true, full: false,
  pick: [], labels: [], links: [], hover: null, cabId: null, raf: 0, down: null, mats: {} };
function nv3Load() {
  if (NV3.T || NV3.loading || NV3.failed) return;
  NV3.loading = true;
  Promise.all([import('three'), import('three/examples/jsm/controls/OrbitControls.js'), import('three/examples/jsm/environments/RoomEnvironment.js')]).then(function (m) {
    NV3.T = m[0]; NV3.OC = m[1].OrbitControls; NV3.RE = m[2].RoomEnvironment; NV3.loading = false;
    if (!S.home && S.tab === 'cab' && NV.view === '3d') {   // show it — without disturbing a field that is being typed in (its selection is kept)
      var ae = document.activeElement, id = ae && ae.id, a0 = null, a1 = null; try { a0 = ae.selectionStart; a1 = ae.selectionEnd; } catch (e) {}
      render();
      var el = id && document.getElementById(id); if (el && a0 != null) { try { el.setSelectionRange(a0, a1); } catch (e2) {} }
    }
  }).catch(function (e) { NV3.failed = true; NV3.loading = false; if (window.console) console.warn('three.js not loaded — the built-in 3-D view is used', e); });
}
function nv3On() { var c = cur(); if (NV.r3off === 'box' && c && c.kind !== 'box') NV.r3off = null;   /* the board editor belongs to free constructions only */
  return NV.view === '3d' && !NV.r3off && !!NV3.T && !NV3.failed && !!c; }
/* the markup of the view; null → the live view is used (30-editor.js asks) */
function nv3Html() {
  nv3Load(); if (!nv3On()) return null;
  var b = function (attr, label, on, title) { return '<button type="button" class="nv3-b' + (on ? ' on' : '') + '" data-nv="nv3" data-v="' + attr + '"' + (on != null ? ' aria-pressed="' + !!on + '"' : '') + (title ? ' title="' + esc(title) + '"' : '') + '>' + label + '</button>'; };
  var c = cur(), fp = NV3.focus && S._info[S.sel] && S._info[S.sel].r.panels.filter(function (p) { return p.key === NV3.focus; })[0];
  if (NV3.focus && !fp) NV3.focus = null;
  var plain = c.kind === 'panel'; if (plain) NV3.joints = false;   // a loose board: no fronts, joints or opening
  return '<div class="nv3' + (NV3.full ? ' full' : '') + '" id="nv3"><div class="nv3-tools">' +
      (plain ? '' : b('m:assembly', L('Surinkta', 'Assembled'), NV3.mode === 'assembly') + b('m:interior', L('Be fasadų', 'No fronts'), NV3.mode === 'interior')) +
      /* one "Rodyti ▾" menu: what is drawn on the model, the front style (48-view3fs.js puts it at the separator), the angle */
      '<details class="nv3-menu"' + (NV3.menu ? ' open' : '') + '><summary class="nv3-b">' + L('Rodyti', 'Show') + ' ▾</summary><div class="nv3-pop">' +
        '<div class="nv3-pg"><b>' + L('Modelyje', 'On the model') + '</b>' +
          '<label class="chk"><input type="checkbox" data-nv3="dims"' + (NV3.dims ? ' checked' : '') + '> ' + L('Matmenys', 'Dimensions') + '</label>' +
          (plain ? '' : '<label class="chk"><input type="checkbox" data-nv3="hw"' + (NV3.hw ? ' checked' : '') + '> ' + L('Furnitūra', 'Hardware') + '</label><label class="chk"><input type="checkbox" data-nv3="handles"' + (NV3.handles ? ' checked' : '') + '> ' + L('Rankenos', 'Handles') + '</label>') +
          '<span class="nv3-pb">' +
      b('edges', '▭ ' + L('Kraštai', 'Edges'), NV3.edges, L('Kraštų laminavimas: spustelėkite kraštą modelyje', 'Edge banding: click an edge on the model')) +
      (plain || c.dishwasher ? '' : b('joints', '⊙ ' + L('Jungtys', 'Joints'), NV3.joints, L('Jungtys: spustelėkite jungtį modelyje, tempkite tašką', 'Connectors: click a joint on the model, drag a point'))) +
          '</span></div>' +
        '<span class="nv3-sep"></span>' +
        '<div class="nv3-pg"><b>' + L('Žiūrėti', 'Look') + '</b><span class="nv3-angles" role="group">' + b('v:front', L('Iš priekio', 'From the front')) + b('v:iso', L('Kampu', 'Angled')) + b('v:under', L('Iš apačios', 'From below')) + b('v:back', L('Iš galo', 'From the back')) + '</span></div>' +
      '</div></details>' +
      (c.dishwasher ? '' : '<button type="button" class="nv3-b" data-act="skopen" title="' + esc(L('Detalių operacijos: braižykite ant detalės — išpjovos, frezavimas, gręžimas', 'Part operations: draw on a part — cutouts, routing, drilling')) + '">✎ ' + L('Braižyti', 'Draw') + (skCount(c) ? ' <b>' + skCount(c) + '</b>' : '') + '</button>') +
      (c.kind === 'box' && !(typeof mdOn === 'function' && mdOn(c)) ? '<button type="button" class="nv3-b" data-nv="nv3old" title="' + esc(L('Plokštes dėti ir stumdyti modelyje', 'Place and move the boards in the model')) + '">▣ ' + L('Plokštės', 'Boards') + '</button>' : '') +
      '<span class="nv3-grow"></span>' + (NV3.joints ? '' : b('full', NV3.full ? L('Uždaryti ✕', 'Close ✕') : L('Išplėsti ⤢', 'Expand ⤢'), NV3.full)) + '</div>' +
    (NV3.edges ? '<div class="nv3-bar">' + (fp ? '<b>' + L('Kraštai', 'Edges') + ' — ' + esc(typeof nvpName === 'function' ? nvpName({ kind: 'panel', role: fp.role }, fp) : fp.short) + '</b> <span class="nv-muted">' + fmt(fp.L) + ' × ' + fmt(fp.W) + '</span>' : '<b>' + L('Kraštų laminavimas', 'Edge banding') + '</b>') +
      ' <span class="nv3-leg"><i style="background:#1f5fbf"></i>' + esc(c.edge.carc || L('karkaso kraštas', 'carcass edge')) + ' <i style="background:#d9730d"></i>' + L('pagal fasadą', 'as the fronts') + ' <i style="background:#b9b4a8"></i>' + L('nelaminuojama', 'not banded') + '</span>' +
      '<span class="nv3-grow"></span>' + (fp ? '<button type="button" class="nv-btn sm" data-act="ebk" data-v="' + esc(fp.key) + '" data-i="all">' + L('Visi 4 / nė vieno', 'All 4 / none') + '</button><button type="button" class="nv-btn sm ghost" data-nv="nv3" data-v="unfocus">' + L('Visa spintelė', 'Whole cabinet') + '</button>' : '<button type="button" class="nv-btn sm' + (NV3.eExp !== false ? ' on' : '') + '" data-nv="nv3" data-v="e:exp" aria-pressed="' + (NV3.eExp !== false) + '">⤢ ' + L('Išskleista', 'Pulled apart') + '</button>') +
      '<button type="button" class="nv-btn sm pri" data-nv="nv3" data-v="edges">' + L('Gerai', 'Done') + '</button></div>' : '') +
    (typeof mdBar === 'function' ? mdBar(c) : '') +   // the free model's tools (74-model.js)
    '<div class="nv3-stage" id="nv3-stage"><div class="nv3-cam"><button type="button" data-nv="nv3" data-v="z:0.8" aria-label="+">+</button><button type="button" data-nv="nv3" data-v="z:1.25" aria-label="−">−</button><button type="button" data-nv="nv3" data-v="v:iso" aria-label="reset">↺</button></div>' +
      '<div class="nv3-hint">' + (NV3.joints ? L('Spustelėkite jungties liniją ar tašką · tempkite tašką išilgai · spustelėjus liniją pridedama jungtis · pažymėjus ekscentriką — „Pakeisti puses“', 'Click a joint line or a point · drag a point along it · a click on the line adds a connector · with a cam picked — “Swap sides”') : NV3.edges ? L('Spustelėkite kraštą: nelaminuojama → karkaso kraštas → pagal fasadą', 'Click an edge: not banded → carcass edge → as the fronts') : L('Tempkite — sukite · ratukas — mastelis · dešinys klavišas — perstumti · spustelėkite detalę — keisti', 'Drag to turn · wheel to zoom · right button to pan · click a board to change it')) + '</div></div>' +
    (NV3.joints || plain ? '' : '<div class="nv3-foot">' + (plain ? '' : '<label class="nv3-range"><span>' + L('Atidarymas', 'Opening') + '</span><input type="range" min="0" max="100" step="1" value="' + Math.round(NV3.open * 100) + '" id="nv3-open"><output id="nv3-open-o">' + Math.round(NV3.open * 100) + '%</output></label>') +
      '</div>') +
    '<span data-live="nv3" hidden></span></div>';
}
NVLIVE.nv3 = function () { nv3Build(); return ''; };
/* the menu stays open while its boxes are ticked; a click outside, Escape or an angle closes it */
app.addEventListener('toggle', function (e) { if (e.target && e.target.classList && e.target.classList.contains('nv3-menu')) NV3.menu = e.target.open; }, true);
document.addEventListener('click', function (e) {
  var m = document.querySelector('.nv3-menu[open]'); if (!m) return;
  var t = e.target, inMenu = m.contains(t);
  if (!inMenu || (t.closest && t.closest('.nv3-pop [data-v^="v:"], .nv3-pop [data-v="edges"], .nv3-pop [data-v="joints"]'))) { NV3.menu = false; m.open = false; }
}, true);
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var m = document.querySelector('.nv3-menu[open]'); if (m) { NV3.menu = false; m.open = false; } } });
NVA.nv3 = function (el, v) {
  if (v.indexOf('m:') === 0) { NV3.mode = v.slice(2); if (NV.topic === 'joints') NV.topic = NV.jPrev || 'body'; return; }
  if (v === 'edges' && NV.topic === 'review' && NV.rvLook === 'edges') { NV.rvLook = null; return; }   // "Gerai" while Peržiūra shows the edges
  if (v === 'edges') { if (typeof nvkToggle === 'function') return nvkToggle(); NV3.edges = !NV3.edges; NV3.focus = null; if (NV.topic === 'joints') NV.topic = NV.jPrev || 'body'; return; }   // the topic "Kraštai" is the place; the picture follows it (49-ktopic.js)
  if (v === 'unfocus') { NV3.focus = null; return; }
  if (v === 'ecall') { S.echeck = true; S.jcheck = false; return; }
  if (v === 'e:exp') { NV3.eExp = NV3.eExp === false; return; }
  if (v === 'joints') { if (NV.topic === 'joints') NV.topic = NV.jPrev || 'body'; else { NV.jPrev = NV.topic; NV.topic = 'joints'; NV.secSel = null; } return; }   // the topic "Jungtys" is the place; the picture follows it (49-joints.js)
  if (v.indexOf('j:') === 0) return nv3JAct(v.slice(2), el);
  if (v === 'full') { NV3.full = !NV3.full; return; }
  if (v.indexOf('v:') === 0) { nv3View(v.slice(2)); return false; }
  if (v.indexOf('z:') === 0) { var k = +v.slice(2), cm = NV3.cam, tg = NV3.ctl.target; cm.position.sub(tg).multiplyScalar(k).add(tg); NV3.ctl.update(); return false; }
};
NVA.nv3back = function () { NV.r3off = null; };
NVA.nv3old = function () { NV.r3off = 'box'; NV3.joints = false; NV3.edges = false; };   // a free construction: its boards are placed in the live model
app.addEventListener('input', function (e) { if (e.target.id === 'nv3-open') { NV3.open = +e.target.value / 100; var o = document.getElementById('nv3-open-o'); if (o) o.textContent = e.target.value + '%'; nv3Pose(); } });
app.addEventListener('change', function (e) { var k = e.target.getAttribute && e.target.getAttribute('data-nv3'); if (k) { NV3[k] = e.target.checked; nv3Build(); } });

function nv3Init() {
  var T = NV3.T; if (NV3.R) return;
  var R = NV3.R = new T.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: false });
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5)); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.outputColorSpace = T.SRGBColorSpace;
  var sc = NV3.scene = new T.Scene(); sc.background = new T.Color('#f6f5f1');
  var pm = new T.PMREMGenerator(R); sc.environment = pm.fromScene(new NV3.RE(), 0.03).texture; sc.environmentIntensity = 0.55;
  var key = new T.DirectionalLight(0xffffff, 1.6); key.position.set(-900, 1500, 1300); sc.add(key);
  var fill = new T.DirectionalLight(0xffffff, 0.5); fill.position.set(1200, 500, 600); sc.add(fill);
  sc.add(new T.AmbientLight(0xffffff, 0.35));
  NV3.cam = new T.PerspectiveCamera(26, 1, 10, 60000);
  NV3.ctl = new NV3.OC(NV3.cam, R.domElement); NV3.ctl.enableDamping = true; NV3.ctl.dampingFactor = 0.12; NV3.ctl.zoomToCursor = true; NV3.ctl.rotateSpeed = 0.8;
  NV3.root = new T.Group(); NV3.root.rotation.x = -Math.PI / 2; sc.add(NV3.root);
  NV3.ray = new T.Raycaster();
  var cv = R.domElement; cv.className = 'nv3-cv';
  cv.addEventListener('wheel', function () { NV3.fly = null; }, { passive: true });
  cv.addEventListener('pointerdown', function (e) { NV3.fly = null; if (typeof mdPtr === 'function' && mdPtr('down', e)) return; NV3.down = e.button === 0 ? [e.clientX, e.clientY] : null;
    if (NV3.joints && e.button === 0) { var h = nv3JHit(e); if (h && h.object.userData.dot != null) { NV3.jdrag = { seam: h.object.userData.seam, i: h.object.userData.dot, obj: h.object, o: h.object.userData.o, moved: false }; NV3.ctl.enabled = false; try { cv.setPointerCapture(e.pointerId); } catch (x) {} } } });
  cv.addEventListener('pointerup', function (e) { if (typeof mdPtr === 'function' && mdPtr('up', e)) { NV3.ctl.enabled = true; return; } var d = NV3.down; NV3.down = null; var jd = NV3.jdrag; NV3.jdrag = null; NV3.ctl.enabled = true;
    if (jd && jd.moved) { nv3JDrop(jd); return; }
    if (!d || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 4) return; if (NV3.joints) nv3JClick(e); else nv3Click(e); });
  cv.addEventListener('pointermove', function (e) { if (typeof mdPtr === 'function' && mdPtr('move', e)) return; if (NV3.jdrag) { nv3JMove(e); return; } if (e.buttons) return; if (NV3.joints) { var h = nv3JHit(e); cv.style.cursor = h ? 'pointer' : 'grab'; return; } nv3Hover(e); });
  cv.addEventListener('pointerleave', function (e) { nv3SetHover(null); if (typeof mdPtr === 'function') mdPtr('leave', e); });
  cv.addEventListener('dragover', function (e) { if (typeof MD !== 'undefined' && MD.name) { e.preventDefault(); e.stopPropagation(); } });
  cv.addEventListener('drop', function (e) { if (typeof MD === 'undefined' || !MD.name) return; e.preventDefault(); e.stopPropagation(); var h = nv3Hit(e), nm = MD.name; MD.name = null; document.body.classList.remove('mddrag'); if (h && h.object.userData.part) dropMat(cur(), h.object.userData.part, nm); else toast(t('mdNone'), true); });
}
function nv3Mount() {
  var st = document.getElementById('nv3-stage');
  if (!st) { if (NV3.raf) { cancelAnimationFrame(NV3.raf); NV3.raf = 0; } return; }
  nv3Init(); st.insertBefore(NV3.R.domElement, st.firstChild);
  nv3Build();
  if (!NV3.raf) { var loop = function () { if (!document.getElementById('nv3-stage')) { NV3.raf = 0; return; } NV3.raf = requestAnimationFrame(loop); nv3Frame(); }; NV3.raf = requestAnimationFrame(loop); }
}
NVAFTER.push(nv3Mount);
function nv3Frame() {
  var st = NV3.R.domElement.parentNode; if (!st) return;
  var w = st.clientWidth, h = st.clientHeight; if (!w || !h) return;
  if (NV3.w !== w || NV3.h !== h) { NV3.w = w; NV3.h = h; NV3.R.setSize(w, h, false); NV3.cam.aspect = w / h; NV3.cam.updateProjectionMatrix(); }
  if (NV3.fly) { var f = NV3.fly; NV3.cam.position.lerp(f.pos, 0.2); NV3.ctl.target.lerp(f.tg, 0.2); if (NV3.cam.position.distanceTo(f.pos) < 2) { NV3.cam.position.copy(f.pos); NV3.ctl.target.copy(f.tg); NV3.fly = null; } var dd = NV3.cam.position.distanceTo(NV3.ctl.target); NV3.cam.near = dd / 60; NV3.cam.far = dd * 14; NV3.cam.updateProjectionMatrix(); }
  NV3.ctl.update(); NV3.R.render(NV3.scene, NV3.cam);
  var V = new NV3.T.Vector3();
  NV3.labels.forEach(function (l) { V.copy(l.p).applyMatrix4(NV3.root.matrixWorld).project(NV3.cam); l.el.style.transform = 'translate(-50%,-50%) translate(' + ((V.x + 1) / 2 * w).toFixed(1) + 'px,' + ((1 - V.y) / 2 * h).toFixed(1) + 'px)'; l.el.style.display = V.z < 1 ? '' : 'none'; });
}
function nv3Mat(color, opt) {
  if (opt && opt.noLine != null) { opt = Object.assign({}, opt); delete opt.noLine; }
  var T = NV3.T, k = color + '|' + JSON.stringify(opt || {});
  if (!NV3.mats[k]) NV3.mats[k] = new T.MeshStandardMaterial(Object.assign({ color: new T.Color(color), roughness: 0.62, metalness: 0 }, opt || {}));
  return NV3.mats[k];
}
function nv3Shade(hex, k) { var c = new NV3.T.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); }
/* a board from its engine placement: local x = its length (u), y = its width (v), z = its thickness (against n).
   Box faces in three's order: +x −x +y −y +z −z  →  edges x1 x0 y1 y0, then the two big faces. */
function nv3Board(p, color, opt) {
  var T = NV3.T, q = p.place, g = null, fe = (cur().edge.facade || 'PAGAL FASADA'), mats;
  var dim = opt && opt.dim, edgeMode = NV3.edges && !dim && p.key, cuts = !edgeMode && p.key && nv3Cuts(p);
  var OLs = p.outline && p.outline.length > 2 ? p.outline : null;   // a part routed to a shape (a rounded end, round_patches.py): its outline, not its blank
  if (OLs && edgeMode) { try { g = nv3ShapeEdgeGeo(p); } catch (e) { g = null; } }
  else if (OLs) { try { g = new T.ExtrudeGeometry(nv3OutlineShape(p, cuts || []), { depth: p.T, bevelEnabled: false, curveSegments: 28 }); g.translate(-p.L / 2, -p.W / 2, -p.T / 2); } catch (e) { g = null; } }
  else if (cuts && cuts.length) { try { var shp = nv3CutShapes(p.L, p.W, cuts); if (shp.length) { g = new T.ExtrudeGeometry(shp, { depth: p.T, bevelEnabled: false, curveSegments: 28 }); g.translate(-p.L / 2, -p.W / 2, -p.T / 2); } } catch (e) { g = null; } }
  if (!g) g = new T.BoxGeometry(p.L, p.W, p.T);
  else if (edgeMode) { var em = function (e, st0) { var st = e ? ecState(p, e, fe) : st0; return new T.MeshStandardMaterial({ color: new T.Color(st === 1 ? '#1f5fbf' : st === 2 ? '#d9730d' : '#b9b4a8'), roughness: 0.6, emissive: new T.Color(st === 1 ? '#0b2a5c' : st === 2 ? '#6a3200' : '#000000'), emissiveIntensity: st ? 0.35 : 0 }); };
    var face = nv3Mat(color); mats = [em('x1'), em('x0'), em('y1'), em('y0'), face, face];
    if (OLs && g && g.userData.shapeEdges) mats.push(em(null, p.arc && p.arc.eb ? (p.arc.ebFac ? 2 : 1) : 0)); }   // 6: the curve, banded as p.arc.eb says
  else mats = dim ? nv3Mat(color, { transparent: true, opacity: 0.1, depthWrite: false }) : nv3Mat(color);
  var m = new T.Mesh(g, mats), u = new T.Vector3().fromArray(q.u).normalize(), v = new T.Vector3().fromArray(q.v).normalize(), n = new T.Vector3().fromArray(q.n).normalize();
  var z = new T.Vector3().crossVectors(u, v);   // right-handed third axis: n or −n, the box is symmetric
  m.matrixAutoUpdate = false;
  var cx = [0, 1, 2].map(function (i) { return q.o[i] + q.u[i] * p.L / 2 + q.v[i] * p.W / 2 - q.n[i] * p.T / 2; });
  m.matrix.makeBasis(u, v, z).setPosition(cx[0], cx[1], cx[2]); void n;
  var ln = new T.LineSegments(new T.EdgesGeometry(g, 25), new T.LineBasicMaterial({ color: 0x1c211e, transparent: true, opacity: dim ? 0.42 : 0.28 })); m.add(ln);
  if (!dim && !edgeMode) nv3Routed(p, m);
  m.userData = { part: { kind: 'panel', role: p.role, name: p.name }, key: p.key, cen: cx, edge: !!edgeMode, arcEdge: OLs && p.arc && p.arc.edges ? p.arc.edges[0] : null };
  if (!dim) NV3.pick.push(m);
  return m;
}
/* the outline of a board after its cutouts (49-sketch.js): rectangles may cross the board's edges (notches), so the
   kept area is found on the grid of all their edges and its border traced into loops; round holes are added inside. */
/* a shaped part's outline as a three.js shape, the cuts that lie wholly inside it as its holes (a rect cut that crosses the curve is left
   out: nothing on a rounded board makes one) */
function nv3OutlineShape(p, cuts) {
  var T = NV3.T, OL = p.outline, sh = new T.Shape(OL.map(function (q) { return new T.Vector2(q[0], q[1]); }));
  var inside = function (pt) { var c = false; for (var a = 0, b = OL.length - 1; a < OL.length; b = a++) if ((OL[a][1] > pt[1]) !== (OL[b][1] > pt[1]) && pt[0] < (OL[b][0] - OL[a][0]) * (pt[1] - OL[a][1]) / (OL[b][1] - OL[a][1]) + OL[a][0]) c = !c; return c; };
  var clear = function (pt, rr) { for (var a = 0; a < OL.length; a++) { var u = OL[a], w = OL[(a + 1) % OL.length], dx = w[0] - u[0], dy = w[1] - u[1], l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((pt[0] - u[0]) * dx + (pt[1] - u[1]) * dy) / l2)) : 0;
    if (Math.hypot(pt[0] - u[0] - t * dx, pt[1] - u[1] - t * dy) < rr + 0.5) return false; } return inside(pt); };
  cuts.forEach(function (q) {
    if (q.k === 'circ' && q.d > 0 && clear([q.x, q.y], q.d / 2)) { var h = new T.Path(); h.absarc(q.x, q.y, q.d / 2, 0, Math.PI * 2, true); sh.holes.push(h); }
    else if (q.k === 'rect' && q.w > 0 && q.h > 0 && [[q.x, q.y], [q.x + q.w, q.y], [q.x + q.w, q.y + q.h], [q.x, q.y + q.h]].every(function (c) { return clear(c, 0); }))
      sh.holes.push(new T.Path([new T.Vector2(q.x, q.y), new T.Vector2(q.x, q.y + q.h), new T.Vector2(q.x + q.w, q.y + q.h), new T.Vector2(q.x + q.w, q.y)])); });
  return sh;
}
/* a shaped part in the edge view: its two faces (material 4) and one side per outline piece, in the material of the blank edge the piece
   lies on (0 x1, 1 x0, 2 y1, 3 y0, as a box's — so a click finds that edge) or of the curve (6) */
function nv3ShapeEdgeGeo(p) {
  var T = NV3.T, OL = p.outline, n = OL.length, L = p.L, W = p.W, h = p.T / 2, pos = [], groups = [];
  var P = function (q, z) { return [q[0] - L / 2, q[1] - W / 2, z]; }, push = function (a, b, c) { pos.push.apply(pos, a.concat(b, c)); };
  T.ShapeUtils.triangulateShape(OL.map(function (q) { return new T.Vector2(q[0], q[1]); }), []).forEach(function (t) {
    push(P(OL[t[0]], h), P(OL[t[1]], h), P(OL[t[2]], h)); push(P(OL[t[0]], -h), P(OL[t[2]], -h), P(OL[t[1]], -h)); });
  groups.push([0, pos.length / 3, 4]);
  var on = function (q, k) { return k === 'y0' ? Math.abs(q[1]) < 0.005 : k === 'y1' ? Math.abs(q[1] - W) < 0.005 : k === 'x0' ? Math.abs(q[0]) < 0.005 : Math.abs(q[0] - L) < 0.005; }, MI = { x1: 0, x0: 1, y1: 2, y0: 3 };
  for (var i = 0; i < n; i++) { var a = OL[i], b = OL[(i + 1) % n], k = ['x1', 'x0', 'y1', 'y0'].filter(function (e) { return on(a, e) && on(b, e); })[0], s0 = pos.length / 3;
    push(P(a, -h), P(b, -h), P(b, h)); push(P(a, -h), P(b, h), P(a, h));   // the outline runs counter-clockwise: outward on the right
    groups.push([s0, 6, k ? MI[k] : 6]); }
  var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  groups.forEach(function (q) { g.addGroup(q[0], q[1], q[2]); }); g.computeVertexNormals(); g.userData.shapeEdges = true; return g;
}
function nv3CutShapes(L, W, cuts) {
  var T = NV3.T, xs = [0, L], ys = [0, W], rects = cuts.filter(function (q) { return q.k === 'rect' && q.w > 0 && q.h > 0; });
  rects.forEach(function (q) { [q.x, q.x + q.w].forEach(function (v) { if (v > 0 && v < L) xs.push(v); }); [q.y, q.y + q.h].forEach(function (v) { if (v > 0 && v < W) ys.push(v); }); });
  var uq = function (a) { a.sort(function (p, q) { return p - q; }); return a.filter(function (v, i) { return !i || v - a[i - 1] > 0.01; }); }; xs = uq(xs); ys = uq(ys);
  var nx = xs.length - 1, ny = ys.length - 1, keep = function (i, j) { if (i < 0 || j < 0 || i >= nx || j >= ny) return false; var cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2; return !rects.some(function (q) { return cx > q.x && cx < q.x + q.w && cy > q.y && cy < q.y + q.h; }); };
  var next = {}, key = function (i, j) { return i + ',' + j; }, edge = function (a, b) { next[key(a[0], a[1])] = b; };
  for (var i = 0; i < nx; i++) for (var j = 0; j < ny; j++) { if (!keep(i, j)) continue;   // counter-clockwise border edges of every kept cell that has no kept neighbour there
    if (!keep(i, j - 1)) edge([i, j], [i + 1, j]); if (!keep(i + 1, j)) edge([i + 1, j], [i + 1, j + 1]); if (!keep(i, j + 1)) edge([i + 1, j + 1], [i, j + 1]); if (!keep(i - 1, j)) edge([i, j + 1], [i, j]); }
  var loops = [], guard = 0;
  Object.keys(next).forEach(function (k0) { if (!next[k0]) return; var pts = [], k = k0; while (next[k] && guard++ < 20000) { var p = k.split(',').map(Number), n = next[k]; next[k] = null; pts.push([xs[p[0]], ys[p[1]]]); k = key(n[0], n[1]); } if (pts.length > 2) loops.push(pts); });
  var area = function (P) { var a = 0; for (var q = 0; q < P.length; q++) { var r2 = P[(q + 1) % P.length]; a += P[q][0] * r2[1] - r2[0] * P[q][1]; } return a / 2; };
  var inside = function (pt, P) { var c = false; for (var q = 0, r3 = P.length - 1; q < P.length; r3 = q++) if ((P[q][1] > pt[1]) !== (P[r3][1] > pt[1]) && pt[0] < (P[r3][0] - P[q][0]) * (pt[1] - P[q][1]) / (P[r3][1] - P[q][1]) + P[q][0]) c = !c; return c; };
  var outers = loops.filter(function (P) { return area(P) > 0; }), holes = loops.filter(function (P) { return area(P) < 0; });
  return outers.map(function (P) { var sh = new T.Shape(P.map(function (q) { return new T.Vector2(q[0], q[1]); }));
    holes.forEach(function (H) { if (inside(H[0], P)) sh.holes.push(new T.Path(H.map(function (q) { return new T.Vector2(q[0], q[1]); }))); });
    cuts.forEach(function (q) { if (q.k !== 'circ' || !(q.d > 0)) return; var rr = q.d / 2; if (q.x - rr < 0.5 || q.y - rr < 0.5 || q.x + rr > L - 0.5 || q.y + rr > W - 0.5 || !inside([q.x, q.y], P)) return;
      if (rects.some(function (r4) { return q.x + rr > r4.x && q.x - rr < r4.x + r4.w && q.y + rr > r4.y && q.y - rr < r4.y + r4.h; })) return;
      var h = new T.Path(); h.absarc(q.x, q.y, rr, 0, Math.PI * 2, true); sh.holes.push(h); });
    return sh; });
}
/* part operations of the live app (c.sketch → p.sketch, p.paths, p.holes with op 'sketch'):
   what goes right through becomes a real opening in the board … */
function nv3Cuts(p) {
  var thrD = p.T - E.R.rout.skin - 0.01, out = [];
  (p.sketch || []).forEach(function (sh) { if (sh.op !== 'in' || !sh.closed || sh.pts.length < 3) return;
    var g = (p.paths || []).filter(function (x) { return x.name === 'ESKIZAS_' + sh.n; })[0]; if (!g || g.depth < thrD) return;
    var xs = sh.pts.map(function (q) { return q[0]; }), ys = sh.pts.map(function (q) { return q[1]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    if (x0 < 0.5 || y0 < 0.5 || x1 > p.L - 0.5 || y1 > p.W - 0.5) return;   /* over the part's edge (a notch): drawn as routed, not opened as a hole */
    if (sh.t === 'rect') out.push({ k: 'rect', x: x0, y: y0, w: x1 - x0, h: y1 - y0, n: sh.n });
    else if (sh.t === 'circle') out.push({ k: 'circ', x: (x0 + x1) / 2, y: (y0 + y1) / 2, d: x1 - x0, n: sh.n }); });
  (p.holes || []).forEach(function (h) { if (h.op === 'sketch' && h.through) out.push({ k: 'circ', x: h.x, y: h.y, d: h.d }); });
  return out;
}
/* … and everything else the cutter takes away is drawn on the face it works from: pockets, grooves along a line, blind holes */
function nv3Routed(p, m) {
  if (!(p.sketch && p.sketch.length) && !(p.holes || []).some(function (h) { return h.op === 'sketch'; })) return;
  var T = NV3.T, rr = E.R.rout.dia / 2, thrD = p.T - E.R.rout.skin - 0.01, opened = {}; nv3Cuts(p).forEach(function (q) { if (q.n) opened[q.n] = 1; });
  var flat = function (shape, fB, color) { var g = new T.ShapeGeometry(shape, 20), x = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(color), side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    x.position.set(-p.L / 2, -p.W / 2, 0); var hold = new T.Group(); hold.add(x); hold.userData.face = fB ? 'B' : 'A'; m.add(hold); return hold; };
  var zs = m.matrix.elements, nz = new T.Vector3(zs[8], zs[9], zs[10]), sgn = nz.dot(new T.Vector3().fromArray(p.place.n)) > 0 ? 1 : -1;   // local +z is face A when it points along n
  var zOf = function (fB) { return (fB ? -1 : 1) * sgn * (p.T / 2 + 0.3); };
  var poly = function (pts) { return new T.Shape(pts.map(function (q) { return new T.Vector2(q[0], q[1]); })); };
  (p.paths || []).forEach(function (g) { var m0 = /^ESKIZAS_(\d+)/.exec(g.name || ''); if (!m0 || opened[+m0[1]]) return;
    var fB = g.face === 'B', thr = g.depth >= thrD, col = thr ? '#2b302d' : '#7a6650', P = g.pts, faces = thr ? [false, true] : [fB];
    faces.forEach(function (f) {
      for (var i = 0; i < P.length - 1; i++) { var a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 1e-6) continue; var nx = -dy / l * rr, ny = dx / l * rr;
        flat(poly([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]), f, col).position.z = zOf(f);
        var c0 = new T.Shape(); c0.absarc(a[0], a[1], rr, 0, Math.PI * 2, false); flat(c0, f, col).position.z = zOf(f); }
      if (P.length) { var e = P[P.length - 1], c1 = new T.Shape(); c1.absarc(e[0], e[1], rr, 0, Math.PI * 2, false); flat(c1, f, col).position.z = zOf(f); } }); });
  (p.sketch || []).forEach(function (sh) { if (sh.op !== 'pocket' || !sh.closed || sh.pts.length < 3) return; flat(poly(sh.pts), sh.face === 'B', '#7a6650').position.z = zOf(sh.face === 'B'); });
  (p.holes || []).forEach(function (h) { if (h.op !== 'sketch' || h.through) return; var c2 = new T.Shape(); c2.absarc(h.x, h.y, h.d / 2, 0, Math.PI * 2, false); flat(c2, h.face === 'B', '#3d342b').position.z = zOf(h.face === 'B'); });
}
/* connectors as they sit in the boards, from the engine's real drillings: confirmat heads, cam housings, shelf pins */
function nv3Screws(r, root, expOff) {
  var T = NV3.T, steel = { metalness: 0.9, roughness: 0.3 }, gHead = NV3.gHead = NV3.gHead || new T.CylinderGeometry(5.2, 5.2, 1.6, 20), gHex = NV3.gHex = NV3.gHex || new T.CylinderGeometry(2.2, 2.2, 1.8, 6),
    gCam = NV3.gCam = NV3.gCam || new T.CylinderGeometry(7.4, 7.4, 1.2, 28), gSlot = NV3.gSlot = NV3.gSlot || new T.BoxGeometry(9, 1.5, 1.4), gPin = NV3.gPin = NV3.gPin || new T.CylinderGeometry(2.5, 2.5, 7, 12), up = new T.Vector3(0, 1, 0);
  var all = (r.panels || []).filter(function (q) { return q.place && !q.drawerOf && q.role !== 'FASADAS' && q.role !== 'DURYS'; });
  all.forEach(function (p) { var pl = p.place, ax = 0; [1, 2].forEach(function (i) { if (Math.abs(pl.n[i]) > Math.abs(pl.n[ax])) ax = i; });
    var ext = []; all.forEach(function (q) { [0, q.L].forEach(function (a) { [0, q.W].forEach(function (b) { [0, q.T].forEach(function (d) { ext.push(q.place.o[ax] + a * q.place.u[ax] + b * q.place.v[ax] - d * q.place.n[ax]); }); }); }); });
    var outA = Math.abs(pl.o[ax] - (pl.n[ax] > 0 ? Math.max.apply(null, ext) : Math.min.apply(null, ext))) < 0.5;   // face A is the cabinet's outside (an outside back)
    (p.holes || []).forEach(function (h) {
      if (h.op === 'sketch') return;   // a hole drawn by hand, not a connector
      var cam = !h.op && !h.mark && !h.through && Math.abs(h.d - 15) < 0.1, conf = !h.op && !h.mark && h.through && Math.abs(h.d - 8) < 0.1, pin = h.op === 'pin'; if (!cam && !conf && !pin) return;
      var face = conf ? (outA ? 'A' : (h.face === 'B' ? 'A' : 'B')) : (h.face || 'A'), sg = face === 'B' ? -1 : 1, n = new T.Vector3(pl.n[0] * sg, pl.n[1] * sg, pl.n[2] * sg);
      var o = new T.Vector3(pl.o[0] + pl.u[0] * h.x + pl.v[0] * h.y + pl.n[0] * (face === 'B' ? -p.T : 0), pl.o[1] + pl.u[1] * h.x + pl.v[1] * h.y + pl.n[1] * (face === 'B' ? -p.T : 0), pl.o[2] + pl.u[2] * h.x + pl.v[2] * h.y + pl.n[2] * (face === 'B' ? -p.T : 0));
      if (expOff) { var eo = expOff([0, 1, 2].map(function (i) { return pl.o[i] + pl.u[i] * p.L / 2 + pl.v[i] * p.W / 2 - pl.n[i] * p.T / 2; }), p); o.x += eo[0]; o.y += eo[1]; o.z += eo[2]; }
      var qn = new T.Quaternion().setFromUnitVectors(up, n), K = 1, put = function (g, color, off, opt) { var m = new T.Mesh(g, nv3Mat(color, opt || steel)); m.position.copy(o).addScaledVector(n, off * K); m.quaternion.copy(qn); m.scale.setScalar(K); root.add(m); return m; };   // true size, also when pulled apart: what is seen beside a board's edge is what will be drilled there
      var model = function (kind, lift) { var g = nv3ConnModel(kind); g.position.copy(o).addScaledVector(n, lift); g.quaternion.copy(qn); g.scale.setScalar(K); root.add(g); return g; };
      if (conf) model('confirmat', expOff ? 50 * K + 14 : 0);   // pulled apart: the whole screw, out of its hole, on the side it is driven from
      else if (cam) { if (expOff) put(gCam, '#3a4043', 0.3, { metalness: 0.2, roughness: 0.8 }); model('cam', expOff ? 12.5 * K + 10 : 0); }   // the housing above its pocket
      else put(gPin, '#a4adb2', 3.5);
    }); });
}
function nv3Box(o, s, color, opt, part) {   // a plain box given by its low corner and size, in cabinet axes
  var T = NV3.T, m = new T.Mesh(new T.BoxGeometry(s[0], s[1], s[2]), nv3Mat(color, opt));
  m.position.set(o[0] + s[0] / 2, o[1] + s[1] / 2, o[2] + s[2] / 2);
  if (!(opt && opt.noLine)) m.add(new T.LineSegments(new T.EdgesGeometry(m.geometry), new T.LineBasicMaterial({ color: 0x1c211e, transparent: true, opacity: 0.22 })));
  if (part) { m.userData = { part: part }; NV3.pick.push(m); }
  return m;
}
function nv3Rod(a, b, rad, color, opt) {
  var T = NV3.T, A = new T.Vector3().fromArray(a), B = new T.Vector3().fromArray(b), d = B.clone().sub(A), len = d.length(); if (len < 0.01) return new T.Group();
  var m = new T.Mesh(new T.CylinderGeometry(rad, rad, len, 20), nv3Mat(color, opt || { metalness: 0.85, roughness: 0.32 }));
  m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m;
}
/* a fitting from the maker's own model (Blum STEP files, src/lib/fittings.js): its triangles mapped into the cabinet by
   map(x, y, z) → [X, Y, Z]; mirrored for the right-hand side. Flat-shaded, so the pressed-steel edges stay crisp. */
function nv3Fit(name, part, map, color, mirrored) {
  var T = NV3.T, F = window.DBFit, ms = F && F.mesh(name, part); if (!ms) return null;
  var v = ms.v, t = ms.t, P = new Float32Array(t.length * 3), q;
  for (var i = 0; i < t.length; i += 3) { var idx = [t[i], mirrored ? t[i + 2] : t[i + 1], mirrored ? t[i + 1] : t[i + 2]];
    for (var k = 0; k < 3; k++) { q = map(v[3 * idx[k]], v[3 * idx[k] + 1], v[3 * idx[k] + 2]); P[(i + k) * 3] = q[0]; P[(i + k) * 3 + 1] = q[1]; P[(i + k) * 3 + 2] = q[2]; } }
  var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.computeVertexNormals();
  return new T.Mesh(g, nv3Mat(color, { metalness: 0.82, roughness: 0.36, flatShading: true, side: T.DoubleSide }));
}
/* the inner faces of the boards left and right of a point — where a drawer's runners are screwed on */
function nv3Opening(r, xc, zc) {
  var Lf = null, Rf = null;
  (r.panels || []).forEach(function (p) { if (!p.place || p.drawerOf || /^(DURYS|FASADAS)$/.test(p.role)) return;
    var q = p.place, e = [[1e9, -1e9], [1e9, -1e9], [1e9, -1e9]];
    [0, p.L].forEach(function (a) { [0, p.W].forEach(function (b) { [0, p.T].forEach(function (d) { for (var k = 0; k < 3; k++) { var w = q.o[k] + a * q.u[k] + b * q.v[k] - d * q.n[k]; if (w < e[k][0]) e[k][0] = w; if (w > e[k][1]) e[k][1] = w; } }); }); });
    if (e[0][1] - e[0][0] >= Math.min(e[1][1] - e[1][0], e[2][1] - e[2][0])) return;   // not an upright board
    if (zc < e[2][0] || zc > e[2][1] || e[1][1] < 100 || e[1][0] > 100) return;
    if (e[0][1] <= xc + 1 && (Lf == null || e[0][1] > Lf)) Lf = e[0][1]; if (e[0][0] >= xc - 1 && (Rf == null || e[0][0] < Rf)) Rf = e[0][0]; });
  return Lf != null && Rf != null && Rf - Lf > 60 ? [Lf, Rf] : null;
}
/* a TANDEMBOX / TANDEM drawer from Blum's models: runners on the sides at their hole line (the middle member half way
   out), the antaro sides / the wooden box moving with the front. Returns false when the models do not cover it. */
function nv3BlumDrawer(c, r, m, sec, x, z, w, h, inner, root, rail) {
  var F = window.DBFit, hw = sec.hw || m.hw, tb = hw === 'BLUM TANDEMBOX', rn = hw === 'BLUM MOVENTO' ? 'moRunner' : 'tdRunner'; if (!F || !(tb || hw === 'BLUM TANDEM' || hw === 'BLUM MOVENTO') || !F.has(tb ? 'tbSide' : rn)) return false;
  var op = m.ox0 != null && m.ox1 != null ? [m.ox0, m.ox1] : nv3Opening(r, x + w / 2, z + Math.min(h / 2, 60)); if (!op) return false;
  var T = NV3.T, L0 = op[0], R0 = op[1], rt = (E.R.runner || {})[hw] || {}, up = +rt.up || (tb ? 33 : 37), t0 = num(c.thick) || 18, ax = Math.max(t0 + up, z + up), nl = Math.max(250, +sec.rail || 500);
  var carc = window.DBFront.matColor((c.mat || {}).carc, '#e5e2da'), Y = function (sz) { return F.FRONT_Z - F.zmap(sz, nl); }, add = function (g, o) { if (o) g.add(o); };
  var half = new T.Group(); root.add(half); NV3.moving.push({ g: half, door: false, travel: rail * 0.4 });
  [false, true].forEach(function (rgt) { var X = function (sx) { return rgt ? R0 - sx : L0 + sx; }, mapR = function (sx, sy, sz) { return [X(sx), Y(sz), ax + sy]; };
    if (tb) { var top = F.sideTop(h >= 170 ? 115.5 : h >= 125 ? 83 : 68.5), mapS = function (sx, sy, sz) { return [X(sx), Y(sz), ax + F.ymap(sy, top)]; };
      if (NV3.hw) { add(root, nv3Fit('tbRunner', 0, mapR, '#8f989d', rgt)); add(half, nv3Fit('tbRunner', 0, mapR, '#a9b1b5', rgt)); }
      add(inner, nv3Fit('tbSide', 0, mapS, '#c3c8ca', rgt)); add(inner, nv3Fit('tbFix', 0, mapS, '#8d969b', rgt)); }
    else if (NV3.hw) { add(root, nv3Fit(rn, 0, mapR, '#8f989d', rgt)); add(half, nv3Fit(rn, 0, mapR, '#a9b1b5', rgt)); if (F.has(rn) && rn === 'tdRunner') add(inner, nv3Fit(rn, 1, mapR, '#c4cacc', rgt)); } });
  if (tb) { var top2 = F.sideTop(h >= 170 ? 115.5 : h >= 125 ? 83 : 68.5), gal = h >= 250, backTop = gal ? Math.min(ax + 180, z + h - 40) : ax + top2 - 4, bx0 = L0 + 36.9, bw = R0 - L0 - 73.8;
    inner.add(nv3Box([bx0, 2, ax - 24], [bw, nl - 14, 16], carc)); inner.add(nv3Box([bx0, nl - 28, ax - 8], [bw, 16, Math.max(10, backTop - (ax - 8))], carc));
    if (gal) [L0 + 14, R0 - 14].forEach(function (gx) { inner.add(nv3Rod([gx, 6, backTop - 8], [gx, nl - 24, backTop - 8], 4, '#c9cdce')); }); }
  else { var bt = 16, zb = ax - 22.7, sH = Math.max(60, Math.min(250, h - 45)), len = nl - 10, iw = R0 - L0 - 10 - 2 * bt;
    inner.add(nv3Box([L0 + 5, 2, zb], [bt, len, sH], carc)); inner.add(nv3Box([R0 - 5 - bt, 2, zb], [bt, len, sH], carc));
    inner.add(nv3Box([L0 + 5 + bt, 2, zb + 13], [iw, len, 16], carc)); inner.add(nv3Box([L0 + 5 + bt, len - 14, zb + 29], [iw, bt, Math.max(10, sH - 29)], carc)); inner.add(nv3Box([L0 + 5 + bt, 2, zb + 29], [iw, bt, Math.max(10, sH - 29)], carc)); }
  return true;
}
/* LEGRABOX / MERIVOBOX / MOVENTO beside a drawer whose box is among the parts (base and back): Blum's runner on each side at its
   hole line (the middle member half way out) and, for the steel-sided boxes, the side on it moving with the front */
function nv3BlumRun(c, r, m, sec, x, z, w, h, inner, root, rail) {
  var F = window.DBFit, hw = sec.hw || m.hw, mdl = hw === 'BLUM LEGRABOX' ? 'lgxRunner' : hw === 'BLUM MERIVOBOX' ? 'mvRunner' : hw === 'BLUM MOVENTO' ? 'moRunner' : null;
  if (!F || !mdl || !F.has(mdl)) return false;
  var op = m.ox0 != null && m.ox1 != null ? [m.ox0, m.ox1] : nv3Opening(r, x + w / 2, z + Math.min(h / 2, 60)); if (!op) return false;
  var T = NV3.T, L0 = op[0], R0 = op[1], rt = (E.R.runner || {})[hw] || {}, up = +rt.up || (hw === 'BLUM MERIVOBOX' ? 54 : hw === 'BLUM LEGRABOX' ? 38 : 37), t0 = num(c.thick) || 18, ax = Math.max(t0 + up, z + up), nl = Math.max(250, +sec.rail || 500);
  var Y = function (sz) { return F.FRONT_Z - F.zmap(sz, nl); }, add = function (g, o) { if (o) g.add(o); };
  var sd = hw === 'BLUM LEGRABOX' ? F.LGX_SIDE[(m.lg && m.lg.code) || (h >= 257 ? 'F' : h >= 193 ? 'C' : h >= 144 ? 'K' : h >= 106 ? 'M' : 'N')] : hw === 'BLUM MERIVOBOX' ? 'mvSide' : null;
  var k = hw === 'BLUM MERIVOBOX' && m.mv && m.mv.sideH ? m.mv.sideH / F.MV_SIDE_H : 1, Ys = function (sy) { return k === 1 ? sy : F.MV_Y0 + (sy - F.MV_Y0) * k; };
  var half = new T.Group(); root.add(half); NV3.moving.push({ g: half, door: false, travel: rail * 0.4 });
  [false, true].forEach(function (rgt) { var X = function (sx) { return rgt ? R0 - sx : L0 + sx; }, mapR = function (sx, sy, sz) { return [X(sx), Y(sz), ax + sy]; };
    if (NV3.hw) { add(root, nv3Fit(mdl, 0, mapR, '#8f989d', rgt)); add(half, nv3Fit(mdl, 0, mapR, '#a9b1b5', rgt)); }
    if (sd && F.has(sd)) add(inner, nv3Fit(sd, 0, function (sx, sy, sz) { return [X(sx), Y(sz), ax + Ys(sy)]; }, '#c3c8ca', rgt)); });
  return true;
}
function nv3Clear(g) { g.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); while (g.children.length) g.remove(g.children[0]); }
function nv3Build() {
  if (!NV3.R || !document.getElementById('nv3-stage')) return;
  var T = NV3.T, c = cur(), inf = S._info && S._info[S.sel]; if (!c || !inf || !inf.r) return;
  var r = inf.r, root = NV3.root, st = document.getElementById('nv3-stage'), MC = function (name, d) { return window.DBFront && window.DBFront.matColor ? window.DBFront.matColor(name, d) : d; };
  nv3Clear(root); NV3.pick = []; NV3.moving = []; NV3.links = []; NV3.hover = null;
  NV3.labels.forEach(function (l) { l.el.remove(); }); NV3.labels = [];
  var isFront = function (p) { return p.role === 'FASADAS' || p.role === 'DURYS'; }, focus = NV3.edges ? NV3.focus : null, metal = { metalness: 0.85, roughness: 0.3 };
  var D = num(c.D) || 555, W = num(c.dishwasher ? c.dishWidth : c.W) || 600, H = num(c.H) || 720, ext = [W, D, H], mid = [W / 2, D / 2, H / 2];
  var place = function (m, p) {   // the board whose edges are being set comes out of the cabinet, along the axis it sits furthest out on
    if (!focus || p.key !== focus) return m;
    var cx = m.userData.cen, d = [0, 1, 2].map(function (i) { return (cx[i] - mid[i]) / Math.max(1, ext[i] / 2); }), ax = 0; [1, 2].forEach(function (i) { if (Math.abs(d[i]) > Math.abs(d[ax])) ax = i; });
    if (Math.abs(d[ax]) < 0.45) { ax = 1; d[1] = -1; }
    var off = [0, 0, 0]; off[ax] = (d[ax] > 0 ? 1 : -1) * Math.max(170, Math.min(W, D, H) * 0.5);
    var g = new T.Group(); g.position.set(off[0], off[1], off[2]); g.add(m); return g;
  };
  /* carcass */
  var jm = NV3.joints && !focus; NV3.jpick = [];
  var jKeep = null;
  if (jm && NV3.jSel) { var jj = (r.joints || []).filter(function (x) { return x.key === NV3.jSel.key; })[0]; jKeep = [];
    (r.seams || []).forEach(function (s0) { if (s0.key === NV3.jSel.key && (!jj || jj.single || NV3.jBoth || !s0.side || s0.side === NV3.jSel.side)) jKeep = jKeep.concat(nv3JKeys(r, s0)); }); }
  var ex = NV3.edges && !focus && NV3.eExp !== false, jx = (jm && NV3.jExp !== false) || ex, expOff = function (cen, p) {   // the boards pulled apart as an assembly drawing: the shell (sides, top, bottom, back) out along its own normal, the boards inside
      // only across (a shelf sideways from the sides and partitions, never up or down off its joints), a board outside the carcass one more step out
      var g = Math.max(130, Math.max(W, H, D) * 0.09), nx = -1; if (p && p.place) { var pn = p.place.n; nx = 0; [1, 2].forEach(function (i) { if (Math.abs(pn[i]) > Math.abs(pn[nx])) nx = i; }); }
      return [0, 1, 2].map(function (i) { var rt = (cen[i] - mid[i]) / Math.max(1, ext[i] / 2), cl = Math.max(-1, Math.min(1, rt));
        if (nx < 0) return cl * g;
        if (cen[i] < -1 || cen[i] > ext[i] + 1) return (rt < 0 ? -2 : 2) * g;   // an extra board beside the carcass
        if (i === nx) return Math.abs(rt) >= 0.85 ? (rt < 0 ? -g : g) : 0;     // along its normal: only the shell moves
        return cl * g; }); };   // the same gap whatever the cabinet's size   // joints: the boards pulled apart so every joint shows what goes into what
  (r.panels || []).forEach(function (p) { if (!p.place || isFront(p) || (p.drawerOf && !(focus && p.key === focus))) return;   // a drawer's own board comes out of its drawer when its edges are set
    var bm = nv3Board(p, MC(p.mat, '#e9e6de'), { dim: (jm && !jx) || (focus && p.key !== focus) || !!(jx && jKeep && jKeep.indexOf(p.key) < 0) });
    if (jx) { var eo = expOff(bm.userData.cen, p), eg = new T.Group(); eg.position.set(eo[0], eo[1], eo[2]); eg.add(bm); root.add(eg); } else root.add(place(bm, p)); });
  if (jm) nv3Seams(r, root, jx ? expOff : null);
  var faint = focus ? { transparent: true, opacity: 0.16, depthWrite: false } : null;
  if (c.hang !== true && !jx) (r.legs || []).forEach(function (l) {
    var rad = (l.d || 40) / 2, g1 = new T.CylinderGeometry(rad, rad, l.h, 28); g1.rotateX(Math.PI / 2);
    var a = new T.Mesh(g1, nv3Mat('#2b3230', Object.assign({ roughness: 0.5 }, faint || {}))); a.position.set(l.x, l.y, -l.h / 2); root.add(a);
    if (!l.feet) { var g2 = new T.CylinderGeometry(rad * 1.4, rad * 1.5, 10, 28); g2.rotateX(Math.PI / 2); var b2 = new T.Mesh(g2, nv3Mat('#222826', Object.assign({ roughness: 0.5 }, faint || {}))); b2.position.set(l.x, l.y, -l.h + 5); root.add(b2); }
  });
  /* inner drawers behind the doors (Blum TANDEMBOX inner drawers): the box from Blum's models and the aluminium front piece */
  if (!jm && !NV3.edges && !focus) ((r.visual || {}).inner || []).forEach(function (m) {
    var g = new T.Group(); root.add(g); var rail = Math.min(+m.rail || 500, D - 45), hh = m.tbH === 'D' ? 260 : m.tbH === 'C' ? 200 : 140;
    NV3.moving.push({ g: g, door: false, travel: rail * 0.6 });
    var ok = nv3BlumDrawer(c, r, m, { hw: m.hw, rail: m.rail }, m.x, m.bottom, m.w, hh, g, root, rail);
    var op = nv3Opening(r, m.x + m.w / 2, m.bottom + 50); if (!op) return;
    var t0 = num(c.thick) || 18, ax = Math.max(t0 + 33, m.bottom + 33), fh = m.tbH === 'D' ? 195 : m.tbH === 'C' ? 165 : 80, fp = m.tbH === 'M' ? 132 : 122;
    g.add(nv3Box([op[0] + fp / 2, (+m.set || 0) + 1, ax - 24], [Math.max(20, op[1] - op[0] - fp), 8, fh], '#c4cacd', { metalness: 0.8, roughness: 0.32 }));
    if (!ok) g.add(nv3Box([op[0] + 37, (+m.set || 0) + 2, ax - 24], [Math.max(20, op[1] - op[0] - 74), rail - 14, 16], '#ece9e2'));
  });
  var asm = NV3.mode === 'assembly' && !focus && !jm && !NV3.edges, vis = r.visual || {};
  if (asm || (focus && false)) {
    if (vis.plinth) { var pl = vis.plinth; root.add(nv3Box([pl.x0, pl.y0, pl.z0], [pl.x1 - pl.x0, pl.t, pl.z1 - pl.z0], MC(pl.mat, '#d5cbbd'), null, { kind: 'plinth' })); }
    if (r.worktop) { var wt = r.worktop; root.add(nv3Box([wt.x0, wt.y0, wt.z0], [wt.L, wt.y1 - wt.y0, wt.T], MC(wt.mat, '#b98d5e'), { roughness: 0.45 }, { kind: 'worktop' })); }
    if (E.sidePanels) E.sidePanels(c).forEach(function (q) { root.add(nv3Box([q.x0, q.y0, q.z0], [q.x1 - q.x0, q.y1 - q.y0, q.z1 - q.z0], MC(q.mat, '#d5cbbd'))); });
  }
  if (jx) nv3Screws(jKeep ? Object.assign({}, r, { panels: (r.panels || []).filter(function (p) { return jKeep.indexOf(p.key) >= 0 || !p.place; }) }) : r, root, expOff); else if (NV3.hw && !focus) nv3Screws(r, root);
  if (!jx && !focus) ((r.visual && r.visual.rails) || []).forEach(function (q) { root.add(nv3Rod([q.x0, q.y, q.z], [q.x1, q.y, q.z], 12.5, '#b4bcc1')); });   // hanging rails of a wardrobe (35-robe.js)
  /* fronts: doors on a pivot at their hinge side, drawers on a slide */
  var fronts = jm || ex ? [] : (r.panels || []).filter(isFront),   // pulled apart for the edges: the carcass only — a front or a drawer board is brought out from the list
    di = 0, fi = 0, showF = NV3.mode === 'assembly';
  fronts.forEach(function (p) {
    var door = p.role === 'DURYS', m = door ? (vis.doors || [])[di++] : (vis.drawers || [])[fi++];
    if (focus) { if (p.key === focus) root.add(place(nv3Board(p, MC(p.mat, '#d5cbbd')), p)); return; }
    var fixed = !m || c.dishwasher;
    var mesh = showF ? nv3Board(p, MC(p.mat, '#d5cbbd')) : null;
    if (fixed) { if (mesh) root.add(mesh); return; }
    var sec = m.box ? { hw: m.hw, rail: m.rail } : (c.sections || []).filter(function (s) { return (+s.col || 0) === (m.col || 0); })[m.sec] || {};
    var x = m.x, z = door ? m.z : m.bottom, w = m.w, h = m.h, t = p.T, g = new T.Group(), inner = new T.Group(); g.add(inner);
    if (mesh) inner.add(mesh);
    if (door && m.lift) {   // AVENTOS: the flap turns up about its top edge; Blum's mechanism on each side under the top panel
      var zt = z + h; g.position.set(0, 0, zt); inner.position.set(0, 0, -zt); NV3.moving.push({ g: g, lift: true });
      var FL = window.DBFit, lm = /HK/.test(m.lift) ? 'hk' : /HL/.test(m.lift) ? 'hl' : /HF/.test(m.lift) ? 'hf' : null, opL = nv3Opening(r, x + w / 2, Math.min(H - (num(c.thick) || 18), zt) - 60);
      if (NV3.hw && FL && lm && FL.has(lm) && opL) { var tU = H - (num(c.thick) || 18);
        [false, true].forEach(function (rgt) { var mesh2 = nv3Fit(lm, 0, function (sx, sy, sz) { return [rgt ? opL[1] + sx : opL[0] - sx, FL.FRONT_Z - sz, tU - (FL.LIFT_TOP[lm] || 36) + sy]; }, '#3b4246', !rgt); if (mesh2) root.add(mesh2); }); }
    } else if (door && !m.cargo) {
      var hx = m.hingeLeft ? x : x + w; g.position.set(hx, 0, 0); inner.position.set(-hx, 0, 0);
      NV3.moving.push({ g: g, door: true, sign: m.hingeLeft ? -1 : 1, hinged: m.hinged !== false });
      var hvM = window.DBFit && window.DBFit.HINGES && window.DBFit.HINGES[(m.hA && m.hA.app) || (m.inset ? 'inset' : 'full')], hvOk = hvM && window.DBFit.has(hvM.name);   // the door's own Blum hinge: full / half overlay / inset
      var hvV = m.hA && m.hA.app === 'inline' && window.DBFit && window.DBFit.HINGES && window.DBFit.HINGES.inline;   // in-line 79B9550 on a fixed front (corner cabinet)
      if (NV3.hw && m.hinged !== false && hvV && window.DBFit.has(hvV.name)) (m.ys || []).forEach(function (yy) {   /* plate (173H7130) and arm on the fixed front's back, the cup in the door: all in the fronts' plane */
        var hz = z + yy, lft = !!m.hingeLeft, cxV = lft ? x + m.hA.cup : x + w - m.hA.cup, mapV = function (sx, sy, sz) { return [lft ? cxV + (sz - hvV.cupZ) : cxV - (sz - hvV.cupZ), hvV.backX - sx, hz + sy]; };
        var armV = nv3Fit(hvV.name, 0, mapV, '#a3adb2', lft); if (armV) root.add(armV);
        var pltV = window.DBFit.has(hvV.plate) && nv3Fit(hvV.plate, 0, mapV, '#8f989d', lft); if (pltV) root.add(pltV);
        if (showF) { var cupV = nv3Fit(hvV.name, 1, mapV, '#c6cdd1', lft); if (cupV) inner.add(cupV); }
      });
      if (NV3.hw && m.hinged !== false && (!m.inset || hvOk) && !(m.hA && m.hA.app === 'inline')) (m.ys || []).forEach(function (yy) {
        var hz = z + yy, F = window.DBFit, cupE = m.hA ? m.hA.cup : +((E.R.hinge || {}).cupFromEdge) || 22.5, right = !m.hingeLeft, cxp = right ? x + w - cupE : x + cupE;
        if (hvOk || (F && F.has('hinge'))) {   // Blum CLIP top from its model: plate and arm on the side, the cup and its links on the door
          var HG = F.HINGE, mdl = hvOk ? hvM.name : 'hinge', cX = hvOk ? hvM.cupX : HG.cupX, mapH = function (sx, sy, sz) { return [right ? cxp + (sx - cX) : cxp - (sx - cX), -(sz - HG.doorZ), hz + sy]; };
          var arm = nv3Fit(mdl, 0, mapH, '#a3adb2', !right); if (arm) root.add(arm);
          var plt = F.has('plate') && nv3Fit('plate', 0, mapH, '#8f989d', !right); if (plt) root.add(plt);
          if (showF) { var cupM = nv3Fit(mdl, 1, mapH, '#c6cdd1', !right); if (cupM) inner.add(cupM); }
          if (showF) { var l1 = nv3Rod([0, 0, 0], [0, 1, 0], 5, '#9aa4aa'), l2 = nv3Rod([0, 0, 0], [0, 1, 0], 5.5, '#b9c1c6'); root.add(l1); root.add(l2);
            NV3.links.push({ a: [right ? x + w - 22 : x + 22, 30, hz], cup: [cxp, 8, hz], inner: inner, l1: l1, l2: l2 }); }
        } else {
          var sx0 = m.hingeLeft ? x + 16 : x + w - 16;
          if (showF) { var cup = new T.Mesh(new T.CylinderGeometry(17.5, 17.5, 5, 28), nv3Mat('#b9c1c6', metal)); cup.position.set(cxp, 2.5, hz); inner.add(cup); }
          root.add(nv3Box([sx0 + (m.hingeLeft ? 0 : -4), 22, hz - 24], [4, 34, 48], '#a6afb4', Object.assign({ noLine: true }, metal)));
        }
      });
    } else {
      var rail = Math.min(+sec.rail || 500, D - 45); NV3.moving.push({ g: g, door: false, travel: rail * 0.8 });
      var own = (r.panels || []).filter(function (q) { return q.drawerOf === p.name && q.place; });
      if ((sec.hw || m.hw) === 'BLUM TANDEMBOX' && !m.cargo && !door && nv3BlumDrawer(c, r, m, sec, x, z, w, h, inner, root, rail)) { /* its base / back are parts now (TANDEMBOX, build.py): the Blum model draws the whole box */ }
      else if (own.length) { own.forEach(function (q) { inner.add(nv3Board(q, MC(q.mat, '#e5e2da'))); }); if (!m.cargo && !door) nv3BlumRun(c, r, m, sec, x, z, w, h, inner, root, rail); }
      else if (!m.cargo && !door && nv3BlumDrawer(c, r, m, sec, x, z, w, h, inner, root, rail)) { /* drawn from Blum's models */ }
      else if (!m.cargo && !door) {   // a metal-sided box (TANDEMBOX and the like): sides, bottom, back
        var bw = w - 36, bx = x + 18, sh = Math.max(60, Math.min(h - 45, 170)), bz = z + 22, dep = rail - 10, grey = Object.assign({ noLine: false }, { metalness: 0.75, roughness: 0.38 });
        inner.add(nv3Box([bx, 0, bz], [13, dep, sh], '#c9cfd3', grey)); inner.add(nv3Box([bx + bw - 13, 0, bz], [13, dep, sh], '#c9cfd3', grey));
        inner.add(nv3Box([bx + 13, 0, bz + 8], [bw - 26, dep, 16], '#f1efea')); inner.add(nv3Box([bx + 13, dep - 16, bz + 24], [bw - 26, 16, sh - 30], '#f1efea'));
        if (NV3.hw) { root.add(nv3Box([bx - 2, 12, bz - 12], [15, dep, 10], '#9aa4aa', Object.assign({ noLine: true }, metal))); root.add(nv3Box([bx + bw - 13, 12, bz - 12], [15, dep, 10], '#9aa4aa', Object.assign({ noLine: true }, metal))); }
      } else if (m.cargo) { [0.18, 0.55].forEach(function (k) { inner.add(nv3Box([x + 30, 20, z + h * k], [w - 60, D - 120, 12], '#b5bdc2', metal)); }); }
    }
    var gOwn = ((r.visual && r.visual.grips) || []).filter(function (q) { var P0 = q.kind === 'bar' ? [(q.a[0] + q.b[0]) / 2, 0, (q.a[2] + q.b[2]) / 2] : q.kind === 'hexa' ? q.mid : null;
      return P0 && P0[0] >= x - 1 && P0[0] <= x + w + 1 && P0[2] >= z - 1 && P0[2] <= z + h + 1; });   // the handle chosen for this cabinet (c.grip, 32-grip.js) on this front
    if (showF && gOwn.length) gOwn.forEach(function (q) { nv3Grip(q, inner, t); });
    else if (NV3.handles && showF && sec.hinge !== 'BE FURNITŪROS' && !(c.grip && c.grip.type)) {
      var a, b; if (door) { var hx2 = m.hingeLeft ? x + w - 38 : x + 38, md = z + Math.min(h - 70, Math.max(90, h * 0.6)); a = [hx2, -t - 26, md - 64]; b = [hx2, -t - 26, md + 64]; } else { var mx = x + w / 2, zz = z + h - Math.min(38, h / 2); a = [mx - 80, -t - 26, zz]; b = [mx + 80, -t - 26, zz]; }
      inner.add(nv3Rod(a, b, 5, '#3c4447', { metalness: 0.7, roughness: 0.35 })); [a, b].forEach(function (q) { inner.add(nv3Rod(q, [q[0], -t, q[2]], 4, '#565f62', { metalness: 0.7, roughness: 0.35 })); });
    }
    root.add(g);
  });
  if (!jm && !ex && !focus && showF) ((r.visual && r.visual.grips) || []).forEach(function (q) { if ((q.kind === 'L' || q.kind === 'C') && q.mat !== 'board') nv3Grip(q, root); });   // VELLO profiles: in the carcass
  nv3Pose();
  if (NV3.markKey || NV3.markPart) nv3Remark();
  /* outer sizes */
  if (NV3.dims && !focus && !jx) { var lm = new T.LineBasicMaterial({ color: 0x69726c }), pts = [], seg = function (a, b) { pts.push(new T.Vector3().fromArray(a), new T.Vector3().fromArray(b)); }, o = 55, zb = c.hang === true || !(r.legs || []).length ? 0 : -((r.legs[0] || {}).h || 0);
    seg([0, -o, zb], [W, -o, zb]); seg([0, -o + 14, zb], [0, -o - 14, zb]); seg([W, -o + 14, zb], [W, -o - 14, zb]);
    seg([-o, 0, zb], [-o, D, zb]); seg([-o - 14, 0, zb], [-o + 14, 0, zb]); seg([-o - 14, D, zb], [-o + 14, D, zb]);
    seg([-o, -o, 0], [-o, -o, H]); seg([-o - 14, -o, 0], [-o + 14, -o, 0]); seg([-o - 14, -o, H], [-o + 14, -o, H]);
    root.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), lm));
    [[[W / 2, -o, zb], W], [[-o, D / 2, zb], D], [[-o, -o, H / 2], H]].forEach(function (x) { var el = document.createElement('span'); el.className = 'nv3-dim'; el.textContent = fmt(x[1]) + ' mm'; st.appendChild(el); NV3.labels.push({ el: el, p: new T.Vector3().fromArray(x[0]) }); });
  }
  if (typeof mdDecor === 'function') mdDecor(r, root);   // the free model: its size, the selected board, its handles (74-model.js)
  root.updateMatrixWorld(true);
  var fitId = c.id + '|' + W + '|' + H + '|' + D + '|' + (jx ? 'x' : '');
  if (NV3.cabId !== fitId) { var keep = NV3.cabId && NV3.cabId.split('|')[0] === c.id; NV3.cabId = fitId; nv3View(keep ? null : 'iso'); }
  if (jm) nv3JFocus(); else NV3.jFocus = null;
}
function nv3Pose() {   // doors and drawers at the opening of the slider
  (NV3.moving || []).forEach(function (m) { if (m.lift) m.g.rotation.x = -NV3.open * 1.45; else if (m.door) m.g.rotation.z = m.hinged ? m.sign * NV3.open * Math.PI * 0.55 : 0; else m.g.position.y = -m.travel * NV3.open; });
  if (!NV3.links || !NV3.links.length) return;
  var T = NV3.T, up = new T.Vector3(0, 1, 0); NV3.root.updateMatrixWorld(true);
  var set = function (mesh, A, B) { var d = B.clone().sub(A), len = d.length(); mesh.visible = len > 6; if (!mesh.visible) return; mesh.position.copy(A).addScaledVector(d, 0.5); mesh.scale.set(1, len, 1); mesh.quaternion.setFromUnitVectors(up, d.normalize()); };
  NV3.links.forEach(function (k) {   // the hinge's links between the arm on the side and the cup on the door, wherever the door is
    var A = new T.Vector3().fromArray(k.a), C = NV3.root.worldToLocal(k.inner.localToWorld(new T.Vector3().fromArray(k.cup)));
    var gap = C.distanceTo(A), M = A.clone().add(C).multiplyScalar(0.5); M.y -= Math.min(14, gap * 0.25);
    var show = gap > 22; k.l1.visible = k.l2.visible = show; if (show) { set(k.l1, A, M); set(k.l2, M, C); }
  });
}
function nv3View(kind, fly) {
  var T = NV3.T, c = cur(); if (!c || !NV3.cam) return;
  var W = num(c.dishwasher ? c.dishWidth : c.W) || 600, H = num(c.H) || 720, D = num(c.D) || 555, pad = ((NV3.joints && NV3.jExp !== false) || (NV3.edges && !NV3.focus && NV3.eExp !== false)) && c.kind !== 'panel' ? Math.max(260, Math.max(W, H, D) * 0.18) : 0,   // pulled apart: 130 mm further out on every side, plus the screws
    size = Math.hypot(W + pad, H + pad, D + pad), tg = new T.Vector3(W / 2, H / 2 - (pad ? 0 : 30), -D / 2 + (pad ? 0 : 60));
  var dirV = kind ? new T.Vector3().fromArray(kind === 'front' ? [0, 0.05, 1] : kind === 'under' ? [-0.5, -0.75, 1] : kind === 'back' ? [0.6, 0.45, -1] : [-0.62, 0.48, 1]) : NV3.cam.position.clone().sub(NV3.ctl.target);   // no kind: the same cabinet, another size or mode — keep the angle
  if (dirV.length() < 1e-6) dirV.set(-0.62, 0.48, 1);
  var dist = size / 2 / Math.tan(NV3.cam.fov * Math.PI / 360) * (pad ? 1.02 : 1.22) / Math.min(1, (function () { var e = document.getElementById('nv3-stage'); return e && e.clientHeight ? e.clientWidth / e.clientHeight : NV3.cam.aspect || 1; })());   // a narrow picture is limited by its width
  if (fly) { NV3.fly = { pos: tg.clone().add(dirV.normalize().multiplyScalar(dist)), tg: tg }; return; }
  NV3.fly = null;
  NV3.cam.position.copy(tg).add(dirV.normalize().multiplyScalar(dist)); NV3.cam.near = dist / 60; NV3.cam.far = dist * 12; NV3.cam.updateProjectionMatrix();
  NV3.ctl.target.copy(tg); NV3.ctl.update();
}
function nv3Hit(e) {
  var cv = NV3.R.domElement, rc = cv.getBoundingClientRect(), T = NV3.T;
  NV3.ray.setFromCamera(new T.Vector2((e.clientX - rc.left) / rc.width * 2 - 1, -((e.clientY - rc.top) / rc.height * 2 - 1)), NV3.cam);
  var hits = NV3.ray.intersectObjects(NV3.pick, false); return hits.length ? hits[0] : null;
}
function nv3EdgeOf(h) { var mi = h && h.face ? h.face.materialIndex : -1; if (!h || !h.object.userData.edge) return null;
  return mi >= 0 && mi < 4 ? ['x1', 'x0', 'y1', 'y0'][mi] : mi === 6 ? h.object.userData.arcEdge || null : null; }   // 6: a shaped part's curve (round_patches.py)
function nv3SetHover(mat) { if (NV3.hover === mat) return; if (NV3.hover) { NV3.hover.emissive.copy(NV3.hover.userData.em); NV3.hover.emissiveIntensity = NV3.hover.userData.ei; } NV3.hover = mat;
  if (mat) { if (!mat.userData.em) { mat.userData.em = mat.emissive.clone(); mat.userData.ei = mat.emissiveIntensity; } mat.emissive.set('#e8b90c'); mat.emissiveIntensity = 0.9; } }
function nv3Hover(e) {
  var h = nv3Hit(e), ed = NV3.edges ? nv3EdgeOf(h) : null;
  nv3SetHover(ed ? h.object.material[h.face.materialIndex] : null);
  NV3.R.domElement.style.cursor = ed || (h && !NV3.edges) ? 'pointer' : 'grab';
}
function nv3Click(e) {
  var h = nv3Hit(e); if (!h) return;
  var part = h.object.userData.part, key = h.object.userData.key;
  if (NV3.edges) {
    var ed = nv3EdgeOf(h);
    if (ed && key && h.face && h.face.materialIndex === 6) {   // a shaped part's curve (round_patches.py): its banding cycles as an edge's does —
      // not banded → carcass edge → as the fronts → not banded — read from the curve (the edge that holds it may be cut away, so never banded itself)
      var ck = cur(), ik = S._info && S._info[S.sel], pk = ik && ik.r && ik.r.panels.filter(function (q) { return q.key === key; })[0];
      if (ck && pk && pk.arc) { var EE = ck.ebEdit = ck.ebEdit || {}, o2 = EE[key] = EE[key] || {}; delete o2.fac;
        o2[ed] = !pk.arc.eb ? true : !pk.arc.ebFac ? 'fac' : false; save(); render(); return; } }
    if (ed && key) { var b = document.createElement('button'); b.hidden = true; b.setAttribute('data-act', 'ebk'); b.setAttribute('data-v', key); b.setAttribute('data-i', ed); app.appendChild(b); b.click(); return; }   // the live edge command does the work
    if (key && !NV3.focus) { NV3.focus = key; render(); }
    return;
  }
  if (h.object.userData.grain) { if (typeof nvpGrain === 'function' && nvpS.part) nvpGrain(nvpS.part, 'flip'); return; }   // the grain arrow of the open part: turn it
  if (part && typeof nvpOpen === 'function') { nvpOpen(part, e.clientX, e.clientY); nv3Mark(h.object); }
}
/* the grain arrow on the marked board (both big faces): along its length, or across when the part's grain runs along its width
   (p.grainVert). It is a click target: a click turns the grain (46-pick.js nvpGrain). */
function nv3Grain(obj) {
  var T = NV3.T, inf = S._info && S._info[S.sel], key = obj.userData.key, p = key && inf && inf.r ? inf.r.panels.filter(function (q) { return q.key === key; })[0] : null;
  if (!p || p.T < 8 || !obj.geometry) return null;
  var vert = !!p.grainVert, len = (vert ? p.W : p.L) * 0.62, oth = vert ? p.L : p.W, s = Math.max(9, Math.min(26, oth * 0.07)), hl = Math.min(s * 2.6, len * 0.3), hw = s * 1.45, a = len / 2;
  var sh = new T.Shape([[-a, 0], [-a + hl, hw], [-a + hl, s / 2], [a - hl, s / 2], [a - hl, hw], [a, 0], [a - hl, -hw], [a - hl, -s / 2], [-a + hl, -s / 2], [-a + hl, -hw]].map(function (q) { return new T.Vector2(q[0], q[1]); }));
  var geo = new T.ShapeGeometry(sh), mat = new T.MeshBasicMaterial({ color: 0xe8590c, side: T.DoubleSide, transparent: true, opacity: 0.95, depthWrite: false });
  var g = new T.Group(); NV3.gArrows = [];
  [1, -1].forEach(function (sg) { var m = new T.Mesh(geo, mat); m.position.z = sg * (p.T / 2 + 0.8); if (vert) m.rotation.z = Math.PI / 2; m.renderOrder = 10;
    m.userData = { grain: true, part: obj.userData.part, key: key }; m.updateMatrix(); g.add(m); NV3.gArrows.push(m); NV3.pick.unshift(m); });
  return g;
}
function nv3GrainAt(e) {   // is the pointer on the grain arrow? (then the card stays open)
  if (!NV3.gArrows || !NV3.gArrows.length || !NV3.R || e.target !== NV3.R.domElement) return false;
  var cv = NV3.R.domElement, rc = cv.getBoundingClientRect(), T = NV3.T;
  NV3.ray.setFromCamera(new T.Vector2((e.clientX - rc.left) / rc.width * 2 - 1, -((e.clientY - rc.top) / rc.height * 2 - 1)), NV3.cam);
  var hit = NV3.ray.intersectObjects(NV3.pick, false)[0]; return !!(hit && hit.object.userData.grain);
}
/* the part whose card is open is marked in the model: a blue outline and a light tint, seen through everything else */
function nv3Mark(obj) {
  var T = NV3.T; if (!T) return;
  if (NV3.mark) { if (NV3.mark.parent) NV3.mark.parent.remove(NV3.mark); NV3.mark.traverse(function (o) { if (o.geometry && o.userData.own) o.geometry.dispose(); }); NV3.mark = null; }
  NV3.markKey = null; NV3.markPart = null;
  if (NV3.gArrows) { NV3.pick = (NV3.pick || []).filter(function (o) { return NV3.gArrows.indexOf(o) < 0; }); NV3.gArrows = null; }
  if (!obj || !obj.geometry) return;
  var g = new T.Group(), eg = new T.EdgesGeometry(obj.geometry, 25);
  var ln = new T.LineSegments(eg, new T.LineBasicMaterial({ color: 0x1c4fd8, depthTest: false, transparent: true })); ln.renderOrder = 9; ln.userData.own = true; g.add(ln);
  var ln2 = new T.LineSegments(eg, new T.LineBasicMaterial({ color: 0x1c4fd8, depthTest: false, transparent: true, opacity: 0.55 })); ln2.scale.setScalar(1.004); ln2.renderOrder = 9; g.add(ln2);   // a second pass, a hair larger: a bolder line
  var fill = new T.Mesh(obj.geometry, new T.MeshBasicMaterial({ color: 0x1c4fd8, transparent: true, opacity: 0.16, depthTest: false })); fill.renderOrder = 8; g.add(fill);
  var ga = !NV3.edges && !NV3.joints && obj.userData.key ? nv3Grain(obj) : null; if (ga) g.add(ga);
  obj.add(g); NV3.mark = g; NV3.markKey = obj.userData.key || null; NV3.markPart = obj.userData.part || null;
}
function nv3Remark() {   // the model was rebuilt while the card is open: mark the same part again
  var k = NV3.markKey, pt = NV3.markPart; NV3.mark = null; if (!k && !pt) return;
  var m = (NV3.pick || []).filter(function (o) { return k ? o.userData.key === k : o.userData.part && pt && o.userData.part.kind === pt.kind && o.userData.part.name === pt.name; })[0];
  if (m) nv3Mark(m); else { NV3.markKey = null; NV3.markPart = null; }
}
document.addEventListener('keydown', function (e) { if (e.key !== 'Escape' || !document.getElementById('nv3')) return; if (NV3.focus) { NV3.focus = null; render(); } else if (NV3.joints && NV3.jSel) { NV3.jSel = null; render(); } else if (NV3.full) { NV3.full = false; render(); } });

/* ================================================================= Jungtys — the connectors, edited in this same picture
   The engine gives the seams (r.seams: where two boards meet — origin, direction, length) and the joints on them
   (r.joints: type and the connectors' places in mm along the seam, per side when left and right differ). The carcass
   is shown see-through; every seam is a line with a point per connector. A click selects a joint; a point is dragged
   along its seam; a click on the line adds one. Changes go through the live setJoint(), as the live editor's do. */
var NV3_JC = { confirmat: '#285ac4', cam: '#ca6b23', dowel: '#387b53' };
function nv3JSpec(r, s) { var j = (r.joints || []).filter(function (x) { return x.key === s.key; })[0]; if (!j) return null; return { j: j, sd: s.at || (j.sides ? j.sides[s.side || 'L'] || j.sides.L : j) }; }
function nv3JKeys(r, s) {   // the boards that meet at this joint
  var d = s.d, n = Math.hypot(d[0], d[1], d[2]) || 1, M = [0, 1, 2].map(function (i) { return s.o[i] + d[i] / n * s.w / 2; }), out = [];
  (r.panels || []).forEach(function (p) { if (!p.place || p.drawerOf || p.role === 'FASADAS' || p.role === 'DURYS') return;
    var pl = p.place, rel = [0, 1, 2].map(function (i) { return M[i] - pl.o[i]; }), dot = function (v) { return rel[0] * v[0] + rel[1] * v[1] + rel[2] * v[2]; }, a1 = dot(pl.u), b1 = dot(pl.v), t1 = -dot(pl.n);
    if (a1 >= -2 && a1 <= p.L + 2 && b1 >= -2 && b1 <= p.W + 2 && t1 >= -2 && t1 <= p.T + 2) out.push(p.key); });
  return out;
}
function nv3JName(j) { return typeof tJ === 'function' ? tJ('jk_' + j.key) : j.label || j.key; }
function nv3Seams(r, root, expOff) {
  NV3.jPairs = {}; NV3.jGeom = {};
  var T = NV3.T, sel = NV3.jSel, st = document.getElementById('nv3-stage'), boards = (r.panels || []).filter(function (p) { return p.place && !p.drawerOf && p.role !== 'FASADAS' && p.role !== 'DURYS'; });
  (r.seams || []).forEach(function (s, si) {
    var q = nv3JSpec(r, s); if (!q) return;
    var on = sel && sel.key === s.key && (q.j.single || NV3.jBoth || !s.side || sel.side === s.side), col = on ? '#1c4fd8' : '#7f93a8';
    var d = new T.Vector3().fromArray(s.d).normalize(), offs = [[0, 0, 0]];
    if (expOff) {   // pulled apart: the joint is drawn on each of the two boards it joins, and every connector spans the gap between them
      var M = [0, 1, 2].map(function (i) { return s.o[i] + d.getComponent(i) * s.w / 2; }), found = [];
      boards.forEach(function (p) { var pl = p.place, rel = [0, 1, 2].map(function (i) { return M[i] - pl.o[i]; }), dot = function (v) { return rel[0] * v[0] + rel[1] * v[1] + rel[2] * v[2]; }, a1 = dot(pl.u), b1 = dot(pl.v), t1 = -dot(pl.n);
        if (a1 < -2 || a1 > p.L + 2 || b1 < -2 || b1 > p.W + 2 || t1 < -2 || t1 > p.T + 2) return;
        var cen = [0, 1, 2].map(function (i) { return pl.o[i] + pl.u[i] * p.L / 2 + pl.v[i] * p.W / 2 - pl.n[i] * p.T / 2; }), o1 = expOff(cen, p);
        o1.key = p.key; o1.cen = cen; o1.edge = Math.abs(t1 - p.T / 2) < p.T / 4;   // the joint runs down the middle of this board's edge
        if (!found.some(function (f) { return Math.hypot(f[0] - o1[0], f[1] - o1[1], f[2] - o1[2]) < 1; })) found.push(o1); });
      if (found.length) offs = found.slice(0, 2);
      NV3.jPairs[si] = offs.map(function (f) { return f.key; });
      if (offs.length === 2) { var eB = offs[0].edge ? offs[0] : offs[1].edge ? offs[1] : null, fB = eB === offs[0] ? offs[1] : offs[0], ax = null;
        if (eB) { var v0 = new T.Vector3(eB.cen[0] - M[0], eB.cen[1] - M[1], eB.cen[2] - M[2]); v0.addScaledVector(d, -v0.dot(d)); if (v0.length() > 1) ax = v0.normalize(); }   // from the joint into the board whose edge it is
        if (eB && q.sd.type === 'cam') (q.sd.dowels || []).forEach(function (pp) {   // the dowels that go with the cams
          var v1 = new T.Vector3(eB.cen[0] - M[0], eB.cen[1] - M[1], eB.cen[2] - M[2]); v1.addScaledVector(d, -v1.dot(d)); if (v1.length() < 1) return; v1.normalize();
          var KD = 1, gd = nv3ConnModel('dowel');
          gd.position.set(s.o[0] + d.x * pp + eB[0], s.o[1] + d.y * pp + eB[1], s.o[2] + d.z * pp + eB[2]).addScaledVector(v1, -(15 * KD + 8)); gd.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v1); gd.scale.setScalar(KD); root.add(gd); });
        (q.sd.pos || []).forEach(function (pp) { var at = function (o3) { return new T.Vector3(s.o[0] + d.x * pp + o3[0], s.o[1] + d.y * pp + o3[1], s.o[2] + d.z * pp + o3[2]); }, P0 = at(offs[0]), P1 = at(offs[1]), arr = function (v) { return [v.x, v.y, v.z]; };
          root.add(nv3Rod(arr(P0), arr(P1), 1.1, NV3_JC[q.sd.type] || '#444', { roughness: 0.5, transparent: true, opacity: on ? 0.75 : 0.4 }));   // which place meets which
          if (!ax) return; var PF = at(fB), PE = at(eB);
          var KM = 1, upY = new T.Vector3(0, 1, 0);
          var part = function (kind, at0, shift) { var g = nv3ConnModel(kind); g.position.copy(at0).addScaledVector(ax, shift); g.quaternion.setFromUnitVectors(upY, ax); g.scale.setScalar(KM); root.add(g); };
          if (q.sd.type === 'cam') part('bolt', PF, 9 * KM + 4);            // the bolt, out of the face it is screwed into, pointing at the edge it enters
          else if (q.sd.type === 'dowel') part('dowel', PE, -(15 * KM + 8));   // the dowel, in the gap before the edge it sits in
        }); }
    }
    offs.forEach(function (off) {
    var a = new T.Vector3(s.o[0] + off[0], s.o[1] + off[1], s.o[2] + off[2]), b = a.clone().addScaledVector(d, s.w), so = [a.x, a.y, a.z];
    (NV3.jGeom[si] = NV3.jGeom[si] || []).push([a.x, a.y, a.z], [b.x, b.y, b.z]);
    var band = on ? '#1c4fd8' : (NV3_JC[q.sd.type] || '#7f93a8'), empty = !(q.sd.pos || []).length;   // a joint is a band you can see and hit: its connector's colour, red when it has none
    var hit = nv3Rod(so, [b.x, b.y, b.z], on ? 2.4 : 5, empty && !on ? '#c0392b' : band, { transparent: true, opacity: on ? 0.72 : sel ? 0.14 : 0.4, depthTest: false }); hit.renderOrder = 4; hit.userData = { seam: si, o: so }; root.add(hit); NV3.jpick.push(hit);
    (q.sd.pos || []).forEach(function (pp, k) {
      if (sel && !on) return;   // a joint is in work: the others keep only their faint band
      var m = new T.Mesh(NV3.gDot = NV3.gDot || new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial({ color: new T.Color(NV3_JC[q.sd.type] || '#444'), depthTest: false }));
      var dr = expOff ? 0.8 : 1; m.scale.setScalar(on && expOff ? (sel.idx === k && sel.seam === si ? 6.5 : 4.6) : (on ? (sel.idx === k && (sel.seam === si) ? 12 : 9.5) : 7.5) * dr); /* the joint in work is seen close up: small points, beside life-size connectors */ m.position.copy(a).addScaledVector(d, pp); m.renderOrder = 6; m.userData = { seam: si, dot: k, o: so }; root.add(m); NV3.jpick.push(m);
      var ring = new T.Mesh(NV3.gDot, new T.MeshBasicMaterial({ color: 0xffffff, depthTest: false })); ring.scale.setScalar(on && expOff ? (sel.idx === k && sel.seam === si ? 7.7 : 5.6) : (on ? 9.5 : 7.5) * dr + (expOff ? 1.4 : 2.2)); ring.position.copy(m.position); ring.renderOrder = 5.5; root.add(ring);
    });
    });
    if (st && (!sel || on)) {   // its name, at the middle of the joint: a big thing to click, or to drop a connector on
      var g0 = NV3.jGeom[si], mid = new T.Vector3((g0[0][0] + g0[1][0]) / 2, (g0[0][1] + g0[1][1]) / 2, (g0[0][2] + g0[1][2]) / 2), np = (q.sd.pos || []).length;
      var el = document.createElement('button'); el.type = 'button'; el.className = 'nv3-jlab' + (on ? ' on' : '') + (np ? '' : ' empty'); el.setAttribute('data-seam', si);
      el.innerHTML = '<i style="background:' + (np ? NV3_JC[q.sd.type] || '#888' : '#c0392b') + '"></i>' + esc(nv3JName(q.j)) + (q.j.single ? '' : ' · ' + (s.side === 'R' ? L('dešinė', 'right') : L('kairė', 'left'))) + ' <b>' + np + '</b>';
      st.appendChild(el); NV3.labels.push({ el: el, p: mid });
    }
  });
}
/* the camera goes to the joint that is being worked on, and back to the whole cabinet when none is */
function nv3JFocus() {
  var T = NV3.T, sel = NV3.jSel, g = sel && sel.seam != null && NV3.jGeom && NV3.jGeom[sel.seam], id = g ? cur().id + '|' + sel.seam + '|' + (NV3.jExp !== false) : null;
  if (id === NV3.jFocus) return; var was = NV3.jFocus; NV3.jFocus = id;
  if (!g) { if (was) { nv3View(null, true); } return; }
  var bb = new T.Box3(); g.forEach(function (q) { bb.expandByPoint(new T.Vector3().fromArray(q)); });
  var cen = NV3.root.localToWorld(bb.getCenter(new T.Vector3())), rad = Math.max(170, bb.getSize(new T.Vector3()).length() / 2 + 90);
  var st = document.getElementById('nv3-stage'), asp = st && st.clientHeight ? st.clientWidth / st.clientHeight : 1;
  var dir = NV3.cam.position.clone().sub(NV3.ctl.target).normalize(), dist = rad / Math.tan(NV3.cam.fov * Math.PI / 360) / Math.min(1, asp);
  NV3.fly = { pos: cen.clone().addScaledVector(dir, dist), tg: cen };
}
function nv3JPick(si) {   // a joint chosen by its band or its name
  var r = S._info[S.sel].r, s = r.seams[si]; if (!s) return;
  NV3.jSel = { key: s.key, side: s.side || 'L', seam: si, idx: null }; render();
}
document.addEventListener('click', function (e) { var l = e.target && e.target.closest ? e.target.closest('.nv3-jlab') : null; if (l && NV3.joints) nv3JPick(+l.getAttribute('data-seam')); });
function nv3JHit(e) {
  var cv = NV3.R.domElement, rc = cv.getBoundingClientRect(), T = NV3.T;
  NV3.ray.setFromCamera(new T.Vector2((e.clientX - rc.left) / rc.width * 2 - 1, -((e.clientY - rc.top) / rc.height * 2 - 1)), NV3.cam);
  var hits = NV3.ray.intersectObjects(NV3.jpick, false); if (!hits.length) return null;
  return hits.filter(function (h) { return h.object.userData.dot != null; })[0] || hits[0];   // a point wins over its line
}
function nv3JAlong(e, s, o) {   // where along the seam the pointer is: the seam point nearest to the ray under the pointer, in mm from its start
  var T = NV3.T, cv = NV3.R.domElement, rc = cv.getBoundingClientRect();
  NV3.ray.setFromCamera(new T.Vector2((e.clientX - rc.left) / rc.width * 2 - 1, -((e.clientY - rc.top) / rc.height * 2 - 1)), NV3.cam);
  var P = NV3.root.localToWorld(new T.Vector3().fromArray(o || s.o)), D = new T.Vector3().fromArray(s.d).normalize().transformDirection(NV3.root.matrixWorld), O = NV3.ray.ray.origin, R = NV3.ray.ray.direction;
  var w0 = P.clone().sub(O), b = D.dot(R), dd = D.dot(w0), ee = R.dot(w0), den = 1 - b * b; if (Math.abs(den) < 1e-6) return null;
  return (b * ee - dd) / den;
}
/* how near a board's end a connector may be put, and how near another one. A cam's Ø15 housing 12 mm from the end (the engine's
   own floor) leaves 4.5 mm of board beside it; here it is kept 20 mm in — 12.5 mm of board. */
var NV3_CAM_END = 20;
function nv3JLimits(type) { return { edge: type === 'cam' ? NV3_CAM_END : 9, gap: type === 'cam' ? 24 : 16 }; }
function nv3JWidth(r, key, side, single) { var ws = (r.seams || []).filter(function (s) { return s.key === key && (single || NV3.jBoth || !side || s.side === side); }).map(function (s) { return s.w; }); return ws.length ? Math.min.apply(null, ws) : 0; }
/* write a joint: its type and places, for both sides or the selected one; refused (with the reason) when a place breaks the limits */
function nv3JCommit(key, side, type, pos, keepSel) {
  var c = cur(), r = S._info[S.sel].r, j = (r.joints || []).filter(function (x) { return x.key === key; })[0]; if (!j) return false;
  var sd = j.single || NV3.jBoth ? null : side;
  if (pos) { pos = pos.map(function (v) { return Math.round(v * 10) / 10; }).sort(function (a, b) { return a - b; });
    var lim = nv3JLimits(type), w = nv3JWidth(r, key, side, j.single), bad = pos.some(function (v, i) { return !isFinite(v) || v < lim.edge - 0.01 || v > w - lim.edge + 0.01 || (i && v - pos[i - 1] < lim.gap - 0.01); });
    if (bad) { toast(L('Netinkama vieta: nuo krašto ≥ ' + lim.edge + ' mm, tarp jungčių ≥ ' + lim.gap + ' mm. Nepakeista.', 'Not a valid place: ≥ ' + lim.edge + ' mm from the end, ≥ ' + lim.gap + ' mm apart. Not changed.'), true); nv3Build(); return false; } }
  pushUndo(); setJoint(c, key, { side: sd, type: type, pos: pos || null }); if (!keepSel && NV3.jSel) NV3.jSel.idx = null; save(); render(); return true;
}
function nv3JClick(e) {
  var h = nv3JHit(e), r = S._info[S.sel].r;
  if (!h) { if (NV3.jSel) { NV3.jSel = null; render(); } return; }
  var si = h.object.userData.seam, s = r.seams[si], q = nv3JSpec(r, s); if (!q) return;
  var was = NV3.jSel && NV3.jSel.key === s.key && NV3.jSel.seam === si;
  if (h.object.userData.dot != null || !was) { NV3.jSel = { key: s.key, side: s.side || 'L', seam: si, idx: h.object.userData.dot != null ? h.object.userData.dot : null }; render(); return; }
  var at = nv3JAlong(e, s, h.object.userData.o); if (at == null) return;   // a second click on the selected line: a connector there
  nv3JCommit(s.key, s.side || 'L', q.sd.type, (q.sd.pos || []).concat([Math.round(at)]));
}
function nv3JMove(e) {
  var jd = NV3.jdrag, r = S._info[S.sel].r, s = r.seams[jd.seam], q = nv3JSpec(r, s), at = nv3JAlong(e, s, jd.o); if (!q || at == null) return;
  var lim = nv3JLimits(q.sd.type); at = Math.max(lim.edge, Math.min(s.w - lim.edge, Math.round(at))); jd.at = at; jd.moved = true;
  var T = NV3.T; jd.obj.position.copy(new T.Vector3().fromArray(jd.o || s.o)).addScaledVector(new T.Vector3().fromArray(s.d).normalize(), at);
  var lab = document.getElementById('nv3-jtip'); if (!lab) { lab = document.createElement('span'); lab.id = 'nv3-jtip'; lab.className = 'nv3-dim nv3-jtip'; NV3.R.domElement.parentNode.appendChild(lab); }
  var rc = NV3.R.domElement.getBoundingClientRect(); lab.textContent = at + ' mm'; lab.style.transform = 'translate(-50%,-180%) translate(' + (e.clientX - rc.left) + 'px,' + (e.clientY - rc.top) + 'px)';
}
function nv3JDrop(jd) {
  var lab = document.getElementById('nv3-jtip'); if (lab) lab.remove();
  var r = S._info[S.sel].r, s = r.seams[jd.seam], q = nv3JSpec(r, s); if (!q || jd.at == null) return;
  var pos = (q.sd.pos || []).slice(); pos[jd.i] = jd.at; NV3.jSel = { key: s.key, side: s.side || 'L', seam: jd.seam, idx: null };
  nv3JCommit(s.key, s.side || 'L', q.sd.type, pos);
}
/* "Pakeisti ašį" — the connector turns to the other board of the corner: the board that ran through now ends at the other one,
   so a cam's housing (or a screw's head) moves to the other board. It is the construction's own choice, written where the
   live app keeps it: a bottom under / between the sides (c.cnc.bottom), a full top on / between them (c.cnc.topMount),
   a solid back on the rear edges / between the sides (c.cnc.backMount), a free construction's corner (c.box.cover). */
function nv3JAxis(c, r, j) {
  var o = c.cnc || {};
  if (c.kind === 'box') { if (!j.box || !E.boxPair) return null; var pk = E.boxPair(j.box.P, j.box.Q), cv = ((r.box || {}).covers || []).filter(function (k) { return k.key === pk; })[0]; if (!cv || cv.forced) return null;
    var nm = function (id) { var x = t('bx_' + id); return x === 'bx_' + id ? id : x; };
    return { cover: pk, to: cv.by === cv.a ? cv.b : cv.a, now: L('dabar sukama per: ', 'now driven through: ') + nm(cv.by) }; }
  if (c.kind) return null;
  if (j.key === 'bottom') return { bind: 'c.cnc.bottom', to: o.bottom === 'inside' ? 'under' : 'inside', now: o.bottom === 'inside' ? L('dabar: dugnas tarp šonų', 'now: the bottom between the sides') : L('dabar: dugnas po šonais', 'now: the bottom under the sides') };
  if (j.key === 'top' && o.top === 'full') return { bind: 'c.cnc.topMount', to: o.topMount === 'inside' ? 'over' : 'inside', now: o.topMount === 'inside' ? L('dabar: viršus tarp šonų', 'now: the top between the sides') : L('dabar: viršus ant šonų', 'now: the top on the sides') };
  if (j.key === 'back' && (o.backs || []).length && (o.backs || []).slice(0, colsOf(c)).every(function (b) { return b === 'solid'; })) return { bind: 'c.cnc.backMount', to: o.backMount === 'inside' ? 'top' : 'inside', now: o.backMount === 'inside' ? L('dabar: nugara tarp šonų', 'now: the back between the sides') : L('dabar: nugara ant galinių kraštų', 'now: the back on the rear edges') };
  return null;
}
function nv3JAxisBtn(c, r, j) {
  var ax = nv3JAxis(c, r, j), lab = '⤡ ' + L('Pakeisti ašį', 'Swap axis');
  if (!ax) return '<span class="nv3-jflip"><button type="button" class="nv-btn sm" disabled title="' + esc(L('Šios jungties plokščių sukeisti negalima', 'The boards of this joint cannot be swapped')) + '">' + lab + '</button></span>';
  return '<span class="nv3-jflip"><button type="button" class="nv-btn sm" data-nv="nv3" data-v="j:axis" title="' + esc(L('Jungtis pasukama į kitą kampo plokštę: lizdas (ar varžto galvutė) pereina į ją. Keičiasi ir plokščių ilgiai.', 'The connector turns to the other board of the corner: the housing (or the screw\'s head) moves to it. The boards\' lengths change too.')) + '">' + lab + '</button><small class="nv-muted">' + esc(ax.now) + '</small></span>';
}
/* "Pakeisti puses" — the chosen fasteners go to the other side:
   · eccentrics: the housing is drilled in the other face of its board (the one picked in the model, or — with none picked —
     all of this joint's); kept in c.nvFlip['<joint>|<L or R>'] = 'all' | [indexes], applied to the engine's holes in 49-flip.js;
   · where the live app keeps "cams on the outer face" itself (c.cnc.camOut) the whole joint uses that setting. */
function nv3JCamKey(c, j) {   // the live app keeps "cams on the outer face" itself for a bottom, a top and a back that sit between the sides (c.cnc.camOut)
  var o = c.cnc || {}; if (c.kind) return null;
  return j.key === 'bottom' && o.bottom === 'inside' ? 'bottom' : j.key === 'top' && o.top === 'full' && o.topMount === 'inside' ? 'top'
    : j.key === 'back' && (o.backs || []).length && (o.backs || []).slice(0, colsOf(c)).every(function (b) { return b === 'solid'; }) && o.backMount === 'inside' ? 'back' : null;
}
function nv3JFlipOwn(c, j, sel) {   // this app's own swap (c.nvFlip) for the choice: one fastener, or the whole joint
  var f = (c.nvFlip || {})[j.key + '|' + (j.single ? 'L' : sel.side)], n = ((j.sides ? j.sides[sel.side] || j.sides.L : j).pos || []).length;
  if (!f) return false; if (f === 'all') return true; return sel.idx != null ? f.indexOf(sel.idx) >= 0 : f.length >= n;
}
function nv3JFlipState(c, j, sel) {   // is the choice on the other side now? (the live setting and the own swap undo each other)
  var k = nv3JCamKey(c, j); return !!(k && (c.cnc.camOut || {})[k]) !== nv3JFlipOwn(c, j, sel);
}
function nv3JFlipBtn(c, r, j, sd, sel) {
  var lab = '⇄ ' + L('Pakeisti puses', 'Swap sides'), n = (sd.pos || []).length;
  if (sd.type === 'cam' && n) { var one = sel.idx != null, on = nv3JFlipState(c, j, sel), ck = !one && (j.single || NV3.jBoth) ? nv3JCamKey(c, j) : null;   // the whole joint, where the live app has the setting: the live command
    return '<span class="nv3-jflip"><button type="button" class="nv-btn sm' + (on ? ' on' : '') + '" ' + (ck ? 'data-act="camside" data-v="' + ck + '"' : 'data-nv="nv3" data-v="j:flip"') + ' aria-pressed=""' + on + '" title="' + esc(L('Ekscentriko lizdas gręžiamas kitoje plokštės pusėje', 'The cam housing is drilled in the other face of the board')) + '">' + lab + '</button>' +
      '<small class="nv-muted">' + (one ? L('pasirinktas ekscentrikas Nr. ' + (sel.idx + 1), 'the chosen cam, no. ' + (sel.idx + 1)) : L('visi šios jungties ekscentrikai — arba modelyje spustelėkite vieną', 'all cams of this joint — or click one in the model')) + '</small></span>'; }
  return '<span class="nv3-jflip"><button type="button" class="nv-btn sm" disabled title="' + esc(L('Pusę galima keisti ekscentrikams (lizdas kitoje plokštės pusėje)', 'The side can be changed for cams (the housing in the other face of the board)')) + '">' + lab + '</button></span>';
}
function nv3JAct(a, el) {
  var r = S._info[S.sel].r, sel = NV3.jSel, p = a.split(':');
  if (p[0] === 'pick') { var s0 = (r.seams || []).map(function (s, i) { return { s: s, i: i }; }).filter(function (x) { return x.s.key === p[1]; })[0]; NV3.jSel = { key: p[1], side: (s0 && s0.s.side) || 'L', seam: s0 ? s0.i : null, idx: null }; return; }
  if (p[0] === 'none') { NV3.jSel = null; return; }
  if (p[0] === 'exp') { NV3.jExp = NV3.jExp === false; return; }
  if (!sel) return;
  var j = (r.joints || []).filter(function (x) { return x.key === sel.key; })[0]; if (!j) return;
  var sd = j.sides ? j.sides[sel.side] || j.sides.L : j, pos = (sd.pos || []).slice(), w = nv3JWidth(r, j.key, sel.side, j.single);
  if (p[0] === 'both') { if (p[1] === '1') NV3.jBoth = true; else { NV3.jBoth = false; sel.side = p[1]; var s1 = (r.seams || []).map(function (s, i) { return { s: s, i: i }; }).filter(function (x) { return x.s.key === sel.key && x.s.side === p[1]; })[0]; if (s1) sel.seam = s1.i; } return; }
  var noFlip = function () { var c2 = cur(); if (c2.nvFlip) (j.single || NV3.jBoth ? ['L', 'R'] : [sel.side]).forEach(function (s2) { delete c2.nvFlip[j.key + '|' + s2]; }); };   // only the sides that are being changed
  if (p[0] === 'flip') { if (sd.type !== 'cam') return false; var c1 = cur(), F = c1.nvFlip = c1.nvFlip || {}, sides = j.single ? ['L'] : NV3.jBoth ? ['L', 'R'] : [sel.side];
    var was = nv3JFlipOwn(c1, j, sel); pushUndo();
    sides.forEach(function (s1) { var k1 = j.key + '|' + s1, n1 = ((j.sides ? j.sides[s1] || j.sides.L : j).pos || []).length, all = Array.from({ length: n1 }, function (_, i) { return i; }), cur0 = F[k1] === 'all' ? all.slice() : (F[k1] || []).slice();
      if (sel.idx != null) { cur0 = cur0.filter(function (i) { return i !== sel.idx; }); if (!was) cur0.push(sel.idx); } else cur0 = was ? [] : all;
      cur0.sort(function (a1, b1) { return a1 - b1; }); if (!cur0.length) delete F[k1]; else F[k1] = cur0.length >= n1 ? 'all' : cur0; });
    delete c1.jointsOk; save(); return; }   // a housing in another face is another drilling: to be confirmed again
  if (p[0] === 'axis') { var c3 = cur(), ax = nv3JAxis(c3, r, j); if (!ax) return false; pushUndo();
    if (c3.nvFlip) { delete c3.nvFlip[j.key + '|L']; delete c3.nvFlip[j.key + '|R']; }   // the housings go to another board: a swapped face does not follow them
    if (ax.cover) c3.box.cover[ax.cover] = ax.to; else assign(ax.bind, ax.to);
    delete c3.jointsOk; save(); return; }
  if (p[0] === 'type') { if (p[1] !== sd.type) noFlip(); nv3JCommit(j.key, sel.side, p[1], null, true); return false; }   // the type's own standard places
  if (p[0] === 'reset') { pushUndo(); noFlip(); var c = cur(); if (j.single || NV3.jBoth) { if (c.cnc.joints) delete c.cnc.joints[j.key]; } else setJoint(c, j.key, { side: sel.side, type: sd.type, pos: null }); save(); return; }
  if (p[0] === 'del') { pos.splice(+p[1], 1); nv3JCommit(j.key, sel.side, sd.type, pos); return false; }
  if (p[0] === 'n') { var n = Math.max(0, pos.length + (+p[1])), lim = nv3JLimits(sd.type), e0 = Math.max(lim.edge, Math.min(pos.length ? pos[0] : (j.defE || 50), w / 2 - 1));
    var np = n === 0 ? [] : n === 1 ? [Math.round(w / 2)] : Array.from({ length: n }, function (_, i) { return Math.round((e0 + (w - 2 * e0) * i / (n - 1)) * 10) / 10; });
    nv3JCommit(j.key, sel.side, sd.type, np); return false; }
}
app.addEventListener('change', function (e) { var k = e.target.getAttribute && e.target.getAttribute('data-nv3j'); if (k == null || !NV3.jSel) return;
  var r = S._info[S.sel].r, sel = NV3.jSel, j = (r.joints || []).filter(function (x) { return x.key === sel.key; })[0]; if (!j) return;
  var sd = j.sides ? j.sides[sel.side] || j.sides.L : j, pos = (sd.pos || []).slice(), v = num(e.target.value); if (!isFinite(v)) { e.target.value = fmt(pos[+k]); return; }
  pos[+k] = v; if (!nv3JCommit(j.key, sel.side, sd.type, pos)) e.target.value = fmt((sd.pos || [])[+k]); });

