/* 95-viewer.js — the builder's own 3-D cabinet view, alone on a page, for ShopFlow's assembly station.
   builder/viewer.html is this same build with window.NV_VIEWER set and none of the sign-in / cloud / lock scripts
   (build.py --viewer). Nothing it does is kept: the page cannot write localStorage, so the project it is shown is
   never saved here, and edits made by tapping around (a joint point dragged) are gone with the page.
   The parent page (same site only) talks to it with postMessage:
     → { type:'load', project, settings, cab, sel }   the project as the builder handed it over, the cabinet (index), a panel
     → { type:'select', name }                         the panel to mark (its builder name = ShopFlow's part.solid)
     → { type:'cab', cab, sel }                        another cabinet of the same project
     → { type:'hide', hide }                           what to leave out of the picture (see HIDE below)
     ← { type:'hidden', hide }                         the same, whenever it is changed here (the page around keeps it)
     ← { type:'ready' } once, { type:'loaded', ok, error }, { type:'pick', name } when a board is tapped
   The picture, its buttons (Surinkta, Be fasadų, Jungtys, views, opening, hardware, dimensions) are the builder's own;
   the ones that edit (Kraštai, part operations, boards) are hidden, and a tapped board is marked instead of opened. */
if (window.NV_VIEWER) (function () {
  var up = function (s) { return String(s || '').toUpperCase(); };
  var post = function (m) { try { if (window.parent && window.parent !== window) window.parent.postMessage(m, location.origin); } catch (e) {} };
  var panelBy = function (test) { var inf = S._info && S._info[S.sel], ps = (inf && inf.r && inf.r.panels) || []; for (var i = 0; i < ps.length; i++) if (test(ps[i])) return ps[i]; return null; };
  var want = null;   // the panel to mark, by name
  /* one board marked, never more: nv3Mark takes the previous mark off (nv3Remark would not — it is for a model
     that was just rebuilt, whose old mark went with it) */
  function mark() {
    var p = want ? panelBy(function (q) { return up(q.name) === up(want); }) : null;
    if (!p) { nv3Mark(null); return; }
    var r0 = up(p.role), front = r0 === 'FASADAS' || r0 === 'DURYS', drawerPart = !!p.drawerOf || r0.indexOf('STALC') === 0;
    /* a scanned front, or a part of a drawer, must be in the picture: bring the fronts back, show what hides it */
    if (typeof HIDE !== 'undefined' && (front || drawerPart)) {
      var ch = false;
      if (HIDE.names.indexOf(up(p.name)) >= 0) { HIDE.names = HIDE.names.filter(function (n) { return n !== up(p.name); }); ch = true; }
      if (drawerPart && HIDE.drawers) { HIDE.drawers = false; ch = true; }
      if (front && r0 === 'DURYS' && HIDE.doors) { HIDE.doors = false; ch = true; }
      if (front && r0 === 'FASADAS' && HIDE.drawers) { HIDE.drawers = false; ch = true; }
      if ((front || drawerPart) && NV3.mode !== 'assembly') { NV3.mode = 'assembly'; ch = true; }
      if (ch) { post({ type: 'hidden', hide: { drawers: HIDE.drawers, shelves: HIDE.shelves, dividers: HIDE.dividers, back: HIDE.back, doors: HIDE.doors, names: HIDE.names.slice() } }); NV3.markKey = null; render(); return; }   // rebuilt: NVAFTER marks it again
    }
    var m = (NV3.pick || []).filter(function (o) { return o.userData.key === p.key; })[0];
    if (m) { if (NV3.markKey !== p.key || !NV3.mark || !NV3.mark.parent || NV3.mark.parent !== m) nv3Mark(m); }
    else if (drawerPart && markDrawer(p)) { /* the drawer box drawn from Blum's models has no board of its own: the box is marked */ }
    else { nv3Mark(null); NV3.markKey = p.key; NV3.markPart = null; }   // not in the picture now: marked when it is back
    if (typeof bar === 'function') bar();
  }
  /* a drawer's bottom or back that is part of a Blum model (no board mesh): mark the box of that drawer — the drawer
     its front belongs to — inside its slide, so it moves with the opening */
  function markDrawer(p) {
    var T = NV3.T; if (!T || !p.drawerOf) return false;
    var fp = panelBy(function (q) { return up(q.name) === up(p.drawerOf); });
    var fm = fp && (NV3.pick || []).filter(function (o) { return o.userData.key === fp.key; })[0];
    var inner = fm && fm.parent; if (!inner || !inner.parent) return false;
    inner.updateMatrixWorld(true);
    var inv = inner.matrixWorld.clone().invert(), box = new T.Box3(), any = false;
    inner.children.forEach(function (ch) {
      if (ch === fm) return;
      ch.traverse(function (o) { if (!o.geometry || o.type === 'LineSegments') return; o.geometry.computeBoundingBox(); var b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).applyMatrix4(inv); box.union(b); any = true; });
    });
    if (!any || box.isEmpty()) return false;
    nv3Mark(null);
    var sz = new T.Vector3(), cen = new T.Vector3(); box.getSize(sz); box.getCenter(cen);
    var geo = new T.BoxGeometry(Math.max(sz.x, 4), Math.max(sz.y, 4), Math.max(sz.z, 4)), g = new T.Group();
    var eg = new T.EdgesGeometry(geo), ln = new T.LineSegments(eg, new T.LineBasicMaterial({ color: 0x1c4fd8, depthTest: false, transparent: true }));
    ln.renderOrder = 9; ln.userData.own = true; g.add(ln);
    var fill = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0x1c4fd8, transparent: true, opacity: 0.18, depthTest: false })); fill.renderOrder = 8; fill.userData.own = true; g.add(fill);
    g.position.copy(cen); inner.add(g);
    NV3.mark = g; NV3.markKey = p.key; NV3.markPart = null;
    return true;
  }
  function show(cab, sel) {
    S.picking = false; S.home = false; S.tab = 'cab';
    S.sel = Math.max(0, Math.min((S.proj.cabinets || []).length - 1, +cab || 0));
    NV.view = '3d'; NV.r3off = null; NV3.edges = false; NV3.focus = null; NV.kOn = false;
    if (NV.topic !== 'joints') NV.topic = NV.topic || 'body';
    want = sel || null; NV3.markKey = null; NV3.markPart = null;
    if (HIDE.names.length && show._cab !== S.sel) HIDE.names = [];   // one board hidden is about that cabinet only
    show._cab = S.sel;
    render(); mark();
    setTimeout(mark, 60);   // the model is built after the page: mark it once it is there
  }
  function load(d) {
    try {
      if (!d.project || !Array.isArray(d.project.cabinets)) throw new Error('no project');
      if (d.settings && typeof d.settings === 'object') { S.settings = Object.assign(defSettings(), d.settings); applyRules(); }
      var p = clone(d.project); delete p.pricing;
      openProject(p);
      if (d.hide) setHide(d.hide, false);
      show(d.cab, d.sel);
      document.documentElement.classList.add('nvv-on');
      post({ type: 'loaded', ok: true, cabs: S.proj.cabinets.length });
    } catch (e) { post({ type: 'loaded', ok: false, error: String(e && e.message || e) }); }
  }
  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin || !e.data || typeof e.data !== 'object') return;
    var d = e.data;
    if (d.type === 'load') load(d);
    else if (d.type === 'select' && S.proj) { want = d.name || null; mark(); }
    else if (d.type === 'cab' && S.proj) show(d.cab, d.sel);
    else if (d.type === 'hide') setHide(d.hide, false);
  });
  /* a tapped board is marked and told to the page around, never opened for editing */
  nv3Click = function (e) {
    var h = nv3Hit(e); if (!h) return;
    var k = h.object.userData.key, p = k ? panelBy(function (q) { return q.key === k; }) : null;
    if (!p) return;
    want = p.name; nv3Mark(h.object);   // (the page around answers with 'select' for the same board: mark() leaves it)
    bar();
    post({ type: 'pick', name: p.name });
  };
  /* ---- leaving things out, to see inside a cabinet at the bench: drawers, shelves, dividers, the back, doors,
     or one board (the one marked). A bar under the builder's own buttons; what is hidden cannot be tapped. ---- */
  var HIDE = { drawers: false, shelves: false, dividers: false, back: false, doors: false, names: [] };
  var GROUPS = [['drawers', 'Stalčiai', 'Drawers'], ['shelves', 'Lentynos', 'Shelves'], ['dividers', 'Pertvaros', 'Dividers'], ['back', 'Nugara', 'Back'], ['doors', 'Durys', 'Doors']];
  var hidden = function (p) {
    var r = up(p.role);
    if (HIDE.names.indexOf(up(p.name)) >= 0) return true;
    if (HIDE.drawers && (p.drawerOf || r.indexOf('STALC') === 0)) return true;
    if (HIDE.shelves && r === 'LENTYNA') return true;
    if (HIDE.dividers && r === 'PERTVARA') return true;
    if (HIDE.back && (r === 'NUGARA' || r === 'PLAUSAS')) return true;
    if (HIDE.doors && r === 'DURYS') return true;
    return false;
  };
  var anyHidden = function () { return GROUPS.some(function (g) { return HIDE[g[0]]; }) || HIDE.names.length > 0; };
  var seen = function (o) { while (o) { if (o.visible === false) return false; o = o.parent; } return true; };
  function applyHide() {
    if (!NV3.root) return;
    var inf = S._info && S._info[S.sel], ps = (inf && inf.r && inf.r.panels) || [], by = {};
    ps.forEach(function (p) { if (p.key) by[p.key] = p; });
    NV3.root.traverse(function (o) { var k = o.userData && o.userData.key; if (k && by[k]) o.visible = !hidden(by[k]); });
    (NV3.moving || []).forEach(function (mv) { if (mv.g) mv.g.visible = !(mv.door ? HIDE.doors : HIDE.drawers); });
    NV3.pick = (NV3.pick || []).filter(seen);
    bar();
  }
  var build0 = nv3Build;
  nv3Build = function () { var r = build0.apply(this, arguments); try { applyHide(); } catch (e) { if (window.console) console.warn('[viewer] hide', e); } return r; };
  function setHide(h, tell) {
    if (h && typeof h === 'object') { GROUPS.forEach(function (g) { HIDE[g[0]] = !!h[g[0]]; }); HIDE.names = Array.isArray(h.names) ? h.names.map(up) : []; }
    applyHide();
    if (tell) post({ type: 'hidden', hide: { drawers: HIDE.drawers, shelves: HIDE.shelves, dividers: HIDE.dividers, back: HIDE.back, doors: HIDE.doors, names: HIDE.names.slice() } });
  }
  /* only the groups this cabinet has */
  function has(g) {
    var inf = S._info && S._info[S.sel], ps = (inf && inf.r && inf.r.panels) || [];
    if (g === 'drawers') return ps.some(function (p) { return p.drawerOf || up(p.role).indexOf('STALC') === 0; }) || (NV3.moving || []).some(function (m) { return !m.door; });
    if (g === 'doors') return ps.some(function (p) { return up(p.role) === 'DURYS'; });
    return ps.some(function (p) { var r = up(p.role); return g === 'shelves' ? r === 'LENTYNA' : g === 'dividers' ? r === 'PERTVARA' : (r === 'NUGARA' || r === 'PLAUSAS'); });
  }
  function bar() {
    var host = document.getElementById('nv3'); if (!host) return;
    var el = host.querySelector('.nvv-hide');
    if (!el) { el = document.createElement('div'); el.className = 'nvv-hide'; var tools = host.querySelector('.nv3-tools'); host.insertBefore(el, tools ? tools.nextSibling : host.firstChild); }
    var lt = S.lang !== 'en', b = function (k, label, on) { return '<button type="button" class="nvv-h' + (on ? ' on' : '') + '" data-h="' + k + '" aria-pressed="' + !!on + '">' + label + '</button>'; };
    var html = '<span class="nvv-hl">' + (lt ? 'Slėpti:' : 'Hide:') + '</span>' +
      GROUPS.filter(function (g) { return has(g[0]) || HIDE[g[0]]; }).map(function (g) { return b(g[0], lt ? g[1] : g[2], HIDE[g[0]]); }).join('') +
      (want && HIDE.names.indexOf(up(want)) < 0 ? b('mark', lt ? 'Pažymėtą detalę' : 'The marked board', false) : '') +
      (HIDE.names.length ? '<span class="nvv-hn">' + (lt ? 'paslėpta detalių: ' : 'boards hidden: ') + HIDE.names.length + '</span>' : '') +
      (anyHidden() ? b('all', lt ? 'Rodyti viską' : 'Show all', false) : '');
    if (el.innerHTML !== html) el.innerHTML = html;
  }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest && e.target.closest('.nvv-hide [data-h]'); if (!t) return;
    e.preventDefault(); e.stopPropagation();
    var k = t.getAttribute('data-h');
    if (k === 'all') { GROUPS.forEach(function (g) { HIDE[g[0]] = false; }); HIDE.names = []; }
    else if (k === 'mark') { if (want) { HIDE.names.push(up(want)); want = null; nv3Mark(null); } }
    else HIDE[k] = !HIDE[k];
    setHide(null, true);
  }, true);
  nv3JHit = function () { return null; };                 // Jungtys: shown, not edited (no point to drag, no joint to add)
  nv3JClick = function (e) { nv3Click(e); };
  nv3JDrop = function () { nv3Build(); };
  if (typeof nvpOpen === 'function') nvpOpen = function () {};
  NVAFTER.push(function () { if (want && !NV3.markKey) mark(); });
  post({ type: 'ready' });
})();
