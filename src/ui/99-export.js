/* 99-export.js — what the tests and the browser console may reach of the new interface (window.__nv).
   The live app's own window.__dbk is set right after this, at the end of the closure. */
window.__nv = {
  NV: NV, NV3: NV3, A: NVA, stages: NVSTAGE, live: NVLIVE,
  issues: function () { NV.issues = null; return nvIssues(); },
  counts: function (list) { if (!list) NV.issues = null; return nvCounts(list); },
  go: nvGo, undo: nvUndo, redo: nvRedo, render: function () { render(); },
  S: S, cur: cur, info: function () { return S._info; },
  build: function () { return buildProjectAll(); },
  gate: nvmFresh, ack: nvmAckSet, step: function () { return nvStepText(); },
  simpleSheets: function (only) { return nvmSimple(only == null ? 'all' : only); }, simplePdf: function () { return nvplPdf(nvmSimple()); },
  handoffSheets: function () { var pj = buildProjectAll(); return nvplWork().then(function (l) { return nvmDrwHandoff(pj, l); }); },   // what ShopFlow gets
   // the plain assembly drawings (src/lib/asmdraw.js)
  drwHandoff: function () { return nvmDrwHandoff(buildProjectAll()); }, projHandoff: function () { return nvmProjHandoff(); },
  hwHandoff: function () { return nvmHwHandoff(); },   // the fittings that go to ShopFlow's pick list with the project (60-make.js)   // the drawing sheets that go to ShopFlow with the project (60-make.js)
  topics: function () { return typeof NVTOPICS !== 'undefined' ? NVTOPICS : []; },
  optional: function () { return typeof NVE_OPTIONAL !== 'undefined' ? NVE_OPTIONAL : {}; },   // the topics the guided road (Toliau) passes by unless something is open there
  file: { F: NVF, dirty: function () { return nvfDirty(); }, list: function () { return nvfList(); }, keep: function () { nvfWcKeep(); },   // saving (15-file.js): locks.js uses keep and
    follow: function () { nvfFollowSoon(); }, same: function (a, b) { return nvfBody(a) === nvfBody(b); },                       // follow; cloud.js same and snap (a version
    snap: function (d, label, why) { return VER.snap(nvfNorm(d), label, why); } },                                                 // kept when two saves met)
  /* the drawing on a part: a program point → where it is on the screen (tests click there) */
  skScreen: function (x, y) { var X = skCtx(), sv = document.querySelector('.sk-svg'); if (!X || !sv) return null; var d = X.F.to(x, y), pt = sv.createSVGPoint(); pt.x = d[0]; pt.y = -d[1]; var q = pt.matrixTransform(sv.getScreenCTM()); return [q.x, q.y]; },
  /* the free model (74-model.js): a cabinet point → where it is on the screen; its boards' faces; a board */
  mdScreen: function (x, y, z) { var T = NV3.T, v = new T.Vector3(x, y, z); NV3.root.updateMatrixWorld(true); NV3.root.localToWorld(v); v.project(NV3.cam); var r = NV3.R.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
  mdExt: function (id) { return mdExtOf(id); }, mdItem: function (id) { return mdItem(cur(), id); }, save: function () { save(); },
  spScreen: function (x, z) { return typeof nspScreen === 'function' ? nspScreen(x, z) : null; },   // the drawing of a construction in spaces (72-spaces.js)
  skShapes: function () { var X = skCtx(); return X ? X.list : null; },
  routeNotes: function (p, n) { return nvqNotes(p, n); },
  snap: function (c, r, box) { return nvdSnap(c, r, box); },   // the sheet's 3-D assembly picture (66-drwsnap.js)
  skSnap: function (P, prev, mm, o) { o = o || {}; return nvsSnap(P, skCtx(), prev || null, { altKey: !!o.alt, shiftKey: !!o.shift }, o.excl == null ? null : o.excl, o.drag || null, mm || 2, o.grid || 5); }
};
