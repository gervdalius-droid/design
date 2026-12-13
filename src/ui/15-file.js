/* =====================================================================
   15-file.js — projects and saving as in a standard program, the same as the offer app (/offer/, "Failas"):

     the bar   ⌂ · Failas · 💾 · ↶ · ↷ · the project's name, a dot after it while there are unsaved changes
     Failas    Naujas projektas · Atidaryti… (Ctrl+O, with search) · Naujausi · Išsaugoti (Ctrl+S) ·
               Išsaugoti kaip… (Ctrl+Shift+S) · import / export .json · Atkurti ankstesnę būseną… · the cloud

   Two copies of the open project:
     • the working copy — what is on the screen; kept in this browser after every change (dbKurejas.current, as before,
       and while it differs from the saved one also under its own name, dbKurejas.wc.<id>), so a reload, a crash, a closed
       tab or a second tab with another project loses nothing: opened again — anywhere — it comes back with its dot;
     • the saved project — the project list (dbKurejas.lib) and, signed in, the cloud (cloud.js follows the list), which
       other computers and Nesting read. It changes only on Save / Save as (and on the commands that make a project:
       create, the example, import, copy, marking as produced and its new version).
   Putting another project in place of the open one (open, create, the example, import, Back) while it has unsaved
   changes asks first: Išsaugoti / Neišsaugoti / Atšaukti. "Neišsaugoti" keeps the changes as a version (Atkurti ankstesnę
   būseną) and goes back to the saved project. The start screen keeps the working copy as it is: its card shows it, says
   "neišsaugota" and opens it again. The live app's own writes to the list on leaving a project are taken out by build.py
   (file_patches.py); save() in 00-core.js no longer writes the list. docs/SAVING.md.
   ===================================================================== */
var NVF = { gen: 0, saved: null, cur: null, menu: false, ask: null, as: null, open: null, pass: false, dupOk: null, pt: null, fail: false, back: null, wcAt: null,
  base: null, ft: null, snapAt: null,
  tab: (function () { try { var k = sessionStorage.getItem('dbKurejas.tabId');   // a duplicated tab has the other one's sessionStorage: that tab still open → a name of its own
    if (!k || nvfAlive(k)) { k = Math.random().toString(36).slice(2, 10); sessionStorage.setItem('dbKurejas.tabId', k); } return k; } catch (e) { return 'tab'; } })() };
/* which tabs are open: each marks itself (dbKurejas.alive.<tab>, renewed every half minute) and takes the mark away when its
   page goes (a reload too). A mark not renewed for 3 minutes is of a tab gone without saying so */
function nvfAlive(t) { try { var a = +localStorage.getItem('dbKurejas.alive.' + t); return a > 0 && Date.now() - a < 180000; } catch (e) { return false; } }
function nvfBeat() { try { var t = String(Date.now()), d = sessionStorage.getItem('hub.lockdev.v1'); localStorage.setItem('dbKurejas.alive.' + NVF.tab, t); if (d) localStorage.setItem('dbKurejas.alive.dev.' + d, t); } catch (e) {} }
function nvfUnbeat() { try { var d = sessionStorage.getItem('hub.lockdev.v1'); localStorage.removeItem('dbKurejas.alive.' + NVF.tab); if (d) localStorage.removeItem('dbKurejas.alive.dev.' + d); } catch (e) {} }
/* the edit lock's device (project-lock.js, sessionStorage 'hub.lockdev.v1', read after this file) is the tab's: a duplicated tab has
   the other one's — while that one is open, this one takes a new one, so the two are not one editor */
(function () { try { var d = sessionStorage.getItem('hub.lockdev.v1'); if (d && nvfAlive('dev.' + d)) sessionStorage.removeItem('hub.lockdev.v1'); } catch (e) {} })();
nvfBeat(); setInterval(nvfBeat, 30000);
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', nvfBeat); else setTimeout(nvfBeat, 0);
window.addEventListener('pagehide', nvfUnbeat); document.addEventListener('freeze', nvfUnbeat);
window.addEventListener('pageshow', function (e) { if (e.persisted) nvfBeat(); }); document.addEventListener('resume', nvfBeat);
(function () { try { for (var i = localStorage.length - 1; i >= 0; i--) { var k = localStorage.key(i); if (k && k.indexOf('dbKurejas.alive.') === 0 && Date.now() - (+localStorage.getItem(k) || 0) > 864e5) localStorage.removeItem(k); } } catch (e) {} })();
/* Back or Forward: the browser's step numbers (back.js keeps one in each step) — the step held while the question is open goes
   back the way it came when the answer is Atšaukti */
NVF.hi = (function () { try { var s = history.state; return s && typeof s.i === 'number' ? s.i : null; } catch (e) { return null; } })();
NVF.popDir = -1;
['pushState', 'replaceState'].forEach(function (m) {
  var f = history[m]; if (typeof f !== 'function') return;
  history[m] = function (st) { var r = f.apply(this, arguments); try { if (st && typeof st.i === 'number') NVF.hi = st.i; } catch (e) {} return r; };
});

/* ----------------------------------------------------------------- what is saved, and is the working copy different */
/* every write of the list (here, the live commands, the cloud's pull, another tab) makes the saved copy be read again */
(function () {
  var inner = window.__dbkOnStore;   // cloud.js sets its own after this; it is kept and called
  try {
    Object.defineProperty(window, '__dbkOnStore', { configurable: true,
      get: function () { return function (k) { if (k === 'dbKurejas.lib') { NVF.gen++; nvfFollowSoon(); } if (inner) return inner(k); }; },
      set: function (f) { inner = f; } });
  } catch (e) { if (window.console) console.error(e); }
})();
window.addEventListener('storage', function (e) {
  if (e.key === 'dbKurejas.lib') { NVF.gen++; nvfFollowSoon(); }
  else if (S.proj && e.key === NVF_WC + S.proj.id && e.newValue == null) { NVF.wcAt = null; nvfPaintSoon(); }   // another tab saved this project: this tab's own unsaved changes are kept again
});
/* a project as text, without the time of its last change. Both copies are compared as the app fills them in by itself:
   the cabinets as openProject() reads them (normCab), the layout the Layout stage makes the first time it is shown (room.js ensure) —
   looking at a project is not a change to it. */
function nvfNorm(d) {
  var p = clone(d); if (typeof nvCutsConv === 'function') nvCutsConv(p); p.cabinets = (p.cabinets || []).map(normCab);
  if (p.look && typeof p.look === 'object') { var lk = {}; Object.keys(p.look).forEach(function (k) { var l = p.look[k], o = {}; if (!l || typeof l !== 'object') return;   // as openProject() keeps it
      if (typeof l.tex === 'string' && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+\/=]+$/.test(l.tex)) o.tex = l.tex; if (/^#[0-9a-f]{6}$/i.test(l.color || '')) o.color = l.color; if (num(l.mm) > 0) o.mm = num(l.mm); if (l.rot) o.rot = true;
      if (o.tex || o.color) lk[k] = o; }); p.look = lk; } else delete p.look;
  return p;
}
function nvfBody(p) {   // both copies the same way (a cabinet just added from a preset is not normalised yet; one read back from the list is)
  var q = nvfNorm(p);
  try { if (typeof RM !== 'undefined' && RM && RM.ensure) RM.ensure(q); } catch (e) {}
  var str = JSON.stringify(q, function (k, v) { return k === 'updated' ? undefined : typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v) && String(+v) === v ? +v : v; });   // "650" typed = 650
  (q.cabinets || []).forEach(function (c, i) { var id = c && c.id; if (id && typeof id === 'string') str = str.split('"' + id + '"').join('"#c' + i + '"'); });   // a cabinet by its place: one saved without an id gets a new one each time it is read
  return str;
}
function nvfSaved() {   // the saved record of the open project (the list is read again only after it was written)
  if (!S.proj) return null;
  var id = S.proj.id, s = NVF.saved;
  if (!s || s.id !== id || s.gen !== NVF.gen) {
    var rec = lib().filter(function (r) { return r.id === id; })[0] || null, body = null;
    if (rec) { try { body = nvfBody(rec.data); } catch (e) { body = ''; } }
    s = NVF.saved = { id: id, gen: NVF.gen, rec: rec, body: body };
  }
  return s;
}
function nvfHasWork(p) { return !!(p && ((p.cabinets || []).length || String(p.name || '').trim())); }
function nvfNeverSaved() { var s = nvfSaved(); return !s || !s.rec; }
/* each project with unsaved changes keeps them under its own name, so two tabs (or a tab closed with unsaved changes and the
   project opened later) never take each other's place; the tab remembers its own project for a reload (sessionStorage) */
var NVF_WC = 'dbKurejas.wc.';
/* a kept copy is the project plus the tab that kept it (__tab) and the saved version it was changed from (__base: that record's time) */
function nvfWcRaw(id) { try { var v = id && localStorage.getItem(NVF_WC + id); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
function nvfStrip(o) { if (!o) return null; var p = Object.assign({}, o); delete p.__tab; delete p.__base; return p; }
function nvfWcGet(id) { return nvfStrip(nvfWcRaw(id)); }
function nvfWcMine(o) { return !o || !o.__tab || o.__tab === NVF.tab; }   // kept by this tab (or by an older version of the app)
function nvfWcDrop(id) { try { if (id) localStorage.removeItem(NVF_WC + id); } catch (e) {} }
function nvfWcIds() { var out = []; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(NVF_WC) === 0) out.push(k.slice(NVF_WC.length)); } } catch (e) {} return out; }
function nvfWcKeep(force) {   // the open project's unsaved changes under its name (or none when it is the saved one); force: the page is going away
  if (!S.proj || S.ro) return;
  try { sessionStorage.setItem('dbKurejas.tab', S.proj.id); } catch (e) {}
  var id = S.proj.id;
  if (nvfDirty()) {
    if (!force && NVF.wcAt === id + '|' + S.proj.updated) return;
    var o = nvfWcRaw(id);
    if (!nvfWcMine(o) && NVF.snapAt !== o.__tab + '|' + o.updated) {   // another tab's unsaved changes of this project: kept as a version before this tab's take the place
      var same = false; try { same = nvfBody(nvfStrip(o)) === nvfBody(S.proj); } catch (e) {}
      if (!same) { NVF.snapAt = o.__tab + '|' + o.updated; try { VER.snap(nvfStrip(o), '', L('neišsaugoti pakeitimai kitame lange', 'unsaved changes in another window')); } catch (e) {} }
    }
    try { localStorage.setItem(NVF_WC + id, JSON.stringify(Object.assign({}, S.proj, { __tab: NVF.tab, __base: nvfBase().upd || '' }))); NVF.wcAt = id + '|' + S.proj.updated; if (NVF.wcFail === id) { NVF.wcFail = null; nvfPaintSoon(); } }
    catch (e) { nvfKeepFailed(id); }
  } else if (NVF.wcAt !== id + '|saved') { if (nvfWcMine(nvfWcRaw(id))) nvfWcDrop(id); NVF.wcAt = id + '|saved'; if (NVF.wcFail === id) NVF.wcFail = null; }
}
/* the unsaved changes did not fit in the browser's storage: they are only on this screen. The dot says so (red), once a message,
   and closing the page asks, as the browser does */
function nvfKeepFailed(id) {
  var was = NVF.wcFail === id; NVF.wcFail = id; NVF.wcAt = null; if (was) return;
  nvfPaintSoon();
  toast(L('Naršyklės atmintis pilna — neišsaugoti pakeitimai laikomi tik šiame lange. Išsaugokite (' + nvfK('S') + ') arba eksportuokite į failą.', 'Browser storage is full — the unsaved changes are only in this window. Save (' + nvfK('S') + ') or export to a file.'), true);
}
function nvfFailed() { return !!S.proj && (NVF.fail === S.proj.id || NVF.wcFail === S.proj.id); }
window.addEventListener('pagehide', function () { try { nvfWcKeep(true); } catch (e) {} try { sessionStorage.setItem('dbKurejas.home', S.home ? '1' : ''); } catch (e) {} });
/* the versions' database is opened (made, the first time) as the page starts. Leaving the page keeps a version (VER, app.js);
   if the database were still to be opened then, a page the browser keeps for Back (its back/forward cache) would be frozen in
   the middle of it, and every other page of the app would wait for it: no history, no versions kept */
setTimeout(function () { try { if (typeof VER !== 'undefined' && VER.get) VER.get(''); } catch (e) {} }, 0);
/* view only (someone else edits it, locks.js): save() keeps nothing, so leaving the page with changes asks, as the browser does */
window.addEventListener('beforeunload', function (e) { try { if (S.proj && (S.ro || NVF.wcFail === S.proj.id) && nvfDirty()) { e.preventDefault(); e.returnValue = ''; } } catch (er) {} });   // and when they did not fit (nvfKeepFailed)
/* a reload: this tab's own project and its own unsaved changes (another tab may have written dbKurejas.current since, even of
   the same project) */
(function () {
  var tid = null, home = false; try { tid = sessionStorage.getItem('dbKurejas.tab'); home = sessionStorage.getItem('dbKurejas.home') === '1'; } catch (e) {}
  if (!tid) {   // a new tab: the live start-up opened dbKurejas.current — maybe another open tab's working copy
    if (!S.proj) return;
    var o0 = nvfWcRaw(S.proj.id), r0 = lib().filter(function (r) { return r.id === S.proj.id; })[0];
    try {
      if (o0 && o0.__tab && o0.__tab !== NVF.tab && nvfAlive(o0.__tab)) { if (r0) S.proj = nvfNorm(r0.data); else { S.proj = null; S.home = true; } }   // that tab's changes stay its own
      else if (o0) { S.proj = nvfNorm(nvfStrip(o0)); o0.__tab = NVF.tab; try { localStorage.setItem(NVF_WC + S.proj.id, JSON.stringify(o0)); } catch (e) {} }   // kept by a tab now closed: taken up as this tab's, as its card opens them
      else if (r0) S.proj = nvfNorm(r0.data);
    } catch (e) { if (window.console) console.error(e); }
    return;
  }
  var o = nvfWcRaw(tid), mine = !!o && o.__tab === NVF.tab, rec = lib().filter(function (r) { return r.id === tid; })[0];
  var p = mine ? nvfStrip(o) : rec ? rec.data : S.proj && S.proj.id === tid ? null : nvfStrip(o);   // dbKurejas.current may be another tab's
  if (!p || !Array.isArray(p.cabinets)) return;
  try { S.proj = nvfNorm(p); S.home = home; } catch (e) { if (window.console) console.error(e); }   // on the start screen it stays there
})();
/* the saved version the screen comes from (its text and the saved record's time). A newer save from elsewhere — another tab,
   the cloud — is not an unsaved change of this screen: an untouched screen follows it (nvfFollow), a changed one keeps the
   other save as a version when it is saved (nvfWrite). */
function nvfBase() {
  if (!S.proj) return null;
  var b = NVF.base; if (b && b.id === S.proj.id) return b;
  var s = nvfSaved(), m = nvfWcRaw(S.proj.id), mb = m && m.__base;
  if (s.rec && (!mb || mb === s.rec.updated)) b = { id: S.proj.id, body: s.body, upd: s.rec.updated, t: false };
  else b = { id: S.proj.id, body: null, upd: mb || null, t: true };   // kept changes of a version since replaced: compared with the newest save
  return (NVF.base = b);
}
function nvfTouch(b, body) { if (b && !b.t && b.body != null && body !== b.body) b.t = true; }   // the screen was changed since its base (t: touched)
/* unsaved changes: the screen differs from the saved project, and was changed since the version it was opened as (an untouched
   screen of an older save is not changed — it takes the newer one, nvfFollow; once changed, even back to that version, it is
   compared with the newest save). One never saved: as soon as it has anything; one deleted elsewhere while untouched: not
   changed. View only the same (save() keeps the changes nowhere but here, locks.js) */
function nvfDirty() {
  if (!S.proj) return false;
  var s = nvfSaved(), b = nvfBase(), c = NVF.cur;
  if (!c || c.obj !== S.proj || c.at !== S.proj.updated || c.gen !== s.gen || c.b !== b) {
    var d, body = nvfBody(S.proj); nvfTouch(b, body);
    if (!s.rec) d = nvfHasWork(S.proj) && !(b.body != null && !b.t);
    else d = body !== s.body && (b.body == null || b.t);
    c = NVF.cur = { obj: S.proj, at: S.proj.updated, gen: s.gen, b: b, dirty: d };
  }
  return c.dirty;
}
/* the list was written (here, another tab, the cloud): a screen that is the saved project starts from that save; an untouched
   screen of an older version takes the newer one, as a program reloads a file changed elsewhere */
function nvfFollow() {   // view only too (locks.js): the screen follows the editor's saves
  var cl = !!S.proj && NVF.cloudGot === S.proj.id && !S.ro; NVF.cloudGot = null;
  if (!S.proj) return;
  var s = nvfSaved();
  if (!s.rec) {   // gone from the list (deleted in another tab or on another computer): an untouched screen of it is not kept — the
    var b0 = NVF.base;   // start-up's "last project" forgets it too, so a reload or a new tab does not bring it back as unsaved
    if (b0 && b0.id === S.proj.id && b0.body != null) { nvfTouch(b0, nvfBody(S.proj)); if (!b0.t) nvfForgetCurrent(S.proj.id); }
    return;
  }
  var b = nvfBase(), body = nvfBody(S.proj); nvfTouch(b, body);
  if (body === s.body) { if (b.body !== s.body || b.upd !== s.rec.updated || b.t) NVF.base = { id: S.proj.id, body: s.body, upd: s.rec.updated, t: false }; return; }
  if (b.body == null || b.t || s.rec.updated === b.upd) return;   // changed here, or no newer save
  if (b.upd && Date.parse(s.rec.updated) < Date.parse(b.upd)) { b.t = true; NVF.cur = null; return; }   // the list went back to an older save than the screen's: the screen's is never lost — it is a change (Save)
  if (cl) { try { VER.snap(S.proj, '', L('prieš atnaujinant iš debesies', 'before the update from the cloud')); } catch (e) {} }   // a save from another computer: what was shown stays a version
  S.proj = nvfNorm(s.rec.data); if (!S.ro) store('dbKurejas.current', S.proj);
  NVF.base = { id: S.proj.id, body: s.body, upd: s.rec.updated, t: false }; NVF.cur = null;
  S.sel = Math.max(0, Math.min(S.sel, S.proj.cabinets.length - 1)); S.confirm = null; NV.secSel = null;
  if (typeof roomSelSync === 'function') roomSelSync();
  NV.hist.id = null; nvHistBase();   // the other save is not a step to undo
  render();
  if (cl && !S.home) toast(L('Atnaujinta: rodomas naujausias išsaugojimas iš kito kompiuterio.', 'Updated: the latest save from another computer is shown.'), false, null, null, { auto: true });   // on the start screen nothing is shown to update
}
function nvfForgetCurrent(id) { try { var c = JSON.parse(localStorage.getItem('dbKurejas.current') || 'null'); if (c && c.id === id) localStorage.removeItem('dbKurejas.current'); } catch (e) {} }
window.nvfCloudGot = function (id) { NVF.cloudGot = id; };   // cloud.js: a newer save of the open project came from the cloud
function nvfFollowSoon() { clearTimeout(NVF.ft); NVF.ft = setTimeout(function () { try { nvfFollow(); } catch (e) { if (window.console) console.error(e); } nvfPaint(); }, 0); }
/* the dot, its words and the page's title follow — after every save (typing redraws only parts of the page) and render */
function nvfPaint() {
  var d = nvfDirty(), b = document.body, home = S.home || !S.proj;
  nvfWcKeep();
  if (b) b.classList.toggle('nvf-dirty', d && !home);
  var dot = document.getElementById('nvf-dot');
  if (dot) { dot.title = nvfFailed() ? L('Neišsaugota — naršyklės atmintis pilna', 'Not saved — the browser storage is full') : d ? L('Yra neišsaugotų pakeitimų — Išsaugoti (', 'Unsaved changes — Save (') + nvfK('S') + ')' : nvSavedWhere(); dot.className = 'nvf-dot' + (d ? ' on' : '') + (nvfFailed() ? ' fail' : ''); }
  var sr = document.querySelector('.nvf-doc .nvf-sr'), srt = d ? L('neišsaugota', 'not saved') : ''; if (sr && sr.textContent !== srt) sr.textContent = srt;   // said by a screen reader
  var nm = home ? '' : String(S.proj.name || '').trim() || L('Be pavadinimo', 'Untitled');
  document.title = (nm ? (d ? '• ' : '') + nm + ' — ' : '') + t('app');
}
function nvfPaintSoon() { clearTimeout(NVF.pt); NVF.pt = setTimeout(nvfPaint, 120); }
NVAFTER.push(nvfPaint);

/* a key as this computer writes it: ⌘S on a Mac, Ctrl+S elsewhere */
var NVF_MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
function nvfK(k, shift) { return NVF_MAC ? (shift ? '⇧' : '') + '⌘' + k : 'Ctrl+' + (shift ? 'Shift+' : '') + k; }

/* ----------------------------------------------------------------- messages
   One at a time, as the live toast() shows them — but one about something the person must know that happened by itself (two saves
   met, a project came back, the editing was handed over: o.hold) stays long enough to be read, and the automatic ones that come
   right after it (the cloud has the save, the screen was updated: o.auto) wait their turn instead of replacing it within a moment.
   A message about what the person just did shows at once; a held one it replaced before it could be read comes again after it. */
var NVT = { q: [], until: 0, holdUntil: 0, t: null, cur: null };
function toast(msg, err, actLabel, actFn, o) {
  o = o && typeof o === 'object' ? o : {};
  var now = Date.now();
  if ((o.auto && now < NVT.until) || (o.hold && now < NVT.holdUntil)) {
    if (!NVT.q.some(function (x) { return x[0] === msg; }) && !(NVT.cur && NVT.cur[0] === msg)) NVT.q.push([msg, err, actLabel, actFn, o]);
    nvtNext(); return;
  }
  var c = NVT.cur;
  if (c && c[4].hold && now < NVT.holdUntil && !o.hold && now - c.at < 3000) NVT.q.unshift(c);
  nvtShow([msg, err, actLabel, actFn, o]);
}
function nvtShow(m) {
  var d = document.getElementById('toast'); if (!d) { d = document.createElement('div'); d.id = 'toast'; d.setAttribute('role', 'status'); document.body.appendChild(d); }
  d.className = 'toast' + (m[1] ? ' err' : ''); d.textContent = m[0];
  if (m[2] && m[3]) { var bt = document.createElement('button'); bt.type = 'button'; bt.className = 'toast-act'; bt.textContent = '↶ ' + m[2];
    bt.addEventListener('click', function () { d.hidden = true; clearTimeout(tTimer); NVT.cur = null; NVT.until = NVT.holdUntil = 0; m[3](); nvtNext(); }); d.appendChild(bt); }
  var dur = m[4].hold ? Math.max(6000, Math.min(12000, 1500 + String(m[0]).length * 40)) : m[3] ? 6000 : 2600;   // about the time it takes to read it
  m.at = Date.now(); NVT.cur = m; NVT.until = m.at + dur; NVT.holdUntil = m[4].hold ? NVT.until : 0;
  d.hidden = false; clearTimeout(tTimer); tTimer = setTimeout(function () { d.hidden = true; NVT.cur = null; nvtNext(); }, dur);
  nvtNext();
}
function nvtNext() {
  clearTimeout(NVT.t); if (!NVT.q.length) return;
  var w = NVT.until - Date.now(); if (w > 0) { NVT.t = setTimeout(nvtNext, w); return; }
  nvtShow(NVT.q.shift());
}

/* ----------------------------------------------------------------- save, save as */
function nvfSignedIn() { var W = window.WorkshopAuth; try { return !!(W && W.signedIn && W.signedIn()); } catch (e) { return false; } }
function nvfCloudSt0() { var C = window.BuilderCloud; try { return C && C.state ? C.state() : ''; } catch (e) { return ''; } }
function nvfCloudIn() { return nvfSignedIn() && nvfCloudSt0() !== 'off'; }   // signed in, and the cloud has not refused the session
function nvfCloudOn() { return nvfCloudIn() && navigator.onLine !== false && nvfCloudSt0() !== 'err'; }   // and reachable as far as is known
function nvfCloudHas(id, upd) { var C = window.BuilderCloud; try { return !!(C && C.has && C.has(id, upd)); } catch (e) { return false; } }   // the cloud has this save
function nvfCloudKnown(id) { var C = window.BuilderCloud; try { return C && C.known ? C.known(id) || 0 : 0; } catch (e) { return 0; } }
function nvfCloudOk() { if (!nvfCloudIn() || NVF.cw || !S.proj) return false; var s = nvfSaved(); return !!(s && s.rec) && nvfCloudHas(s.rec.id, s.rec.updated); }   // it has the saved project (another sync step failing does not change that)
var NVF_CL_LATE = ['Į debesį dar nenusiųsta — projektas išsaugotas šiame kompiuteryje; bus bandoma vėl (☁ apačioje kairėje).', 'Not sent to the cloud yet — the project is saved on this computer; it will be tried again (☁ at the bottom left).'];
/* a Save, signed in: the cloud follows the list a moment later (cloud.js). "In the cloud" is said only once the cloud has that save
   (BuilderCloud.has); a failure only of a sync that started after the Save (an earlier one did not carry it); a later save from
   another computer that took its place is said by cloud.js */
window.nvfCloudSt = function (st, t0) {
  var w = NVF.cw;
  if (w) {
    var rec = lib().filter(function (r) { return r.id === w.id; })[0], fin = null;
    if ((st === 'ok' || st === 'err') && nvfCloudHas(w.id, w.upd)) fin = 'ok';   // it is there, even if a later step of that sync failed
    else if (st === 'ok' && (!rec || (rec.updated !== w.upd && !nvfCloudHas(w.id, w.upd)) && nvfCloudHas(w.id, rec.updated))) fin = 'gone';
    else if (st === 'err' && t0 >= w.at) fin = 'err';
    else if (st === 'off') fin = 'off';
    if (fin) {
      NVF.cw = null; clearTimeout(w.t);
      var A = { auto: true };   // after a message about the two saves that met, not over it (toast)
      if (fin === 'ok') toast(L('Išsaugota ir debesyje', 'Saved in the cloud too') + (w.nm ? ': ' + w.nm : ''), false, null, null, A);
      else if (fin === 'err') toast(L('Į debesį nusiųsti nepavyko — projektas išsaugotas šiame kompiuteryje; bus bandoma vėl (☁ apačioje kairėje).', 'Could not send it to the cloud — the project is saved on this computer; it will be tried again (☁ at the bottom left).'), true, null, null, A);
      else if (fin === 'off') toast(L('Į debesį nenusiųsta — reikia prisijungti iš naujo (☁ apačioje kairėje). Projektas išsaugotas šiame kompiuteryje.', 'Not sent to the cloud — sign in again (☁ at the bottom left). The project is saved on this computer.'), true, null, null, A);
    }
  }
  nvfPaintSoon();   // the dot's words follow the cloud's state
};
/* the working copy → the project list (and, signed in, the cloud after it). It is read back: only a project really in the list
   is "saved" (its kept copy dropped, the offer app told). → false: not written · 'other': saved, and a newer save from elsewhere
   that this one replaced is kept as a version · true: saved */
function nvfWrite() {
  if (!S.proj || S.ro) return false;
  var s = nvfSaved(), b = nvfBase(), body = nvfBody(S.proj), other = false;
  if (s.rec && b.upd && s.rec.updated !== b.upd && s.body !== b.body && s.body !== body) {
    other = true;   // with a label: an automatic version of the same text (the other tab's own) is folded away by the next one; a named version stays
    try { VER.snap(nvfNorm(s.rec.data), L('Išsaugota kitur', 'Saved elsewhere'), L('išsaugota kitur — pakeista vėlesniu išsaugojimu', 'saved elsewhere — replaced by a later save')); } catch (e) {}
  }
  var prev = Math.max(Date.parse(s.rec && s.rec.updated || '') || 0, Date.parse(b.upd || '') || 0, nvfCloudKnown(S.proj.id));
  S.proj.updated = new Date(Math.max(Date.now(), prev + 1)).toISOString();   // the save's own time, after the save it replaces even with this clock behind
  NVF.wroteAt = Date.now(); try { VER.touched(); } catch (e) {}   // its version (changes made while only viewing were not counted)
  NVF.fail = null; saveFailShown = false; clearTimeout(libTimer); libSave(); NVF.cur = null;   // each Save says it again if it fails
  var id = S.proj.id, r = lib().filter(function (x) { return x.id === id; })[0], ok = false;
  try { ok = !NVF.fail && !!r && nvfBody(r.data) === body; } catch (e) {}
  if (!ok) { if (!NVF.fail) toast(L('Nepavyko išsaugoti — pakeitimai liko šiame lange. Bandykite dar kartą arba eksportuokite į failą.', 'Could not save — the changes are still here. Try again or export to a file.'), true); nvfPaint(); return false; }
  if (nvfWcMine(nvfWcRaw(id))) nvfWcDrop(id);   // another tab's unsaved changes of it stay
  NVF.wcAt = id + '|saved'; NVF.base = { id: id, body: body, upd: r.updated, t: false }; if (NVF.wcFail === id) NVF.wcFail = null;
  if (typeof VER !== 'undefined' && VER.flush) VER.flush();
  if (typeof nvoPublishSaved === 'function') nvoPublishSaved();   // the offer app prices the saved project (67-offerfeed.js)
  return other ? 'other' : true;
}
/* the live saveFailed() marked the "✓ išsaugota" label, which is gone: the dot says it now, and Save does not say "saved" */
function saveFailed() {
  NVF.fail = S.proj ? S.proj.id : null; nvfPaint();
  if (saveFailShown) return; saveFailShown = true;
  toast(L('Naršyklės atmintis pilna — projektas neišsaugotas. Eksportuokite jį (Failas → Eksportuoti į failą) ir ištrinkite senus projektus.', 'Browser storage is full — the project was not saved. Export it (File → Export to a file) and delete old projects.'), true);
}
function nvfSaved1(nm, other, wrote) {   // wrote: the list was written now (else nothing had changed)
  if (NVF.fail) return;
  var reach = nvfCloudIn() && navigator.onLine !== false;   // signed in and online: a Save is tried (after a failed sync too) and its outcome said
  var wait = reach && wrote, sv = nvfSaved(), rec = sv && sv.rec, has = reach && !wrote && !NVF.cw && !!rec && nvfCloudHas(rec.id, rec.updated);
  if (wait && rec) {
    if (NVF.cw) clearTimeout(NVF.cw.t);
    var w = NVF.cw = { id: rec.id, upd: rec.updated, at: NVF.wroteAt || Date.now(), nm: nm };
    w.t = setTimeout(function () { if (NVF.cw !== w) return; NVF.cw = null; nvfPaint(); toast(L(NVF_CL_LATE[0], NVF_CL_LATE[1]), true, null, null, { auto: true }); }, 70000);   // no answer yet (a request hanging): said
  }
  var where = wait ? L(' — siunčiama į debesį…', ' — sending it to the cloud…')
    : nvfSignedIn() && nvfCloudSt0() === 'off' ? L(' (į debesį — prisijungus iš naujo, ☁ apačioje kairėje)', ' (to the cloud once signed in again, ☁ at the bottom left)')
    : nvfSignedIn() && (!reach || (!has && nvfCloudSt0() === 'err')) ? L(' (debesis dabar nepasiekiamas)', ' (the cloud cannot be reached now)') : '';
  toast((has ? L('Išsaugota — ir debesyje', 'Saved — and in the cloud') : L('Išsaugota šiame kompiuteryje', 'Saved on this computer')) + (nm ? ': ' + nm : '') + where +
    (other ? (wait ? ' ' : '. ') + L('Projektą buvo išsaugojęs ir kitas langas ar kompiuteris — ta versija rasite: Failas → Atkurti ankstesnę būseną.', 'Another window or computer had saved it too — that version is under File → Restore an earlier state.') : ''));
}
var NVF_WAIT = ['Dar tikrinama, ar projekto neredaguoja kitas žmogus — po akimirkos.', 'Still checking that nobody else is editing it — a moment.'];
function nvfSave(then) {   // the keys and the menu offer it only in a project; the question before leaving may come on the start screen
  if (!S.proj) return false;
  if (S.ro && S.ro.checking) { toast(L(NVF_WAIT[0], NVF_WAIT[1])); return false; }   // locks.js
  if (S.ro) { toast(L('Šį projektą dabar redaguoja kitas žmogus — išsaugokite jį kitu pavadinimu.', 'Someone else is editing this project — save it under another name.'), true); nvfSaveAs(then); return false; }
  if (nvfNeverSaved() || !String(S.proj.name || '').trim()) { nvfSaveAs(then); return false; }
  var k = nvhKey(S.proj.name), sv = nvfSaved(), dk = S.proj.id + '|' + k, note = false;   // renamed (in the bar) to the name another project has: said, as Save as says it
  if (k !== nvhKey(sv.rec.name) && nvfNameTaken(S.proj.name) && NVF.dupS !== dk) {
    if (typeof then === 'function') note = true;   // Išsaugoti in the question saves and goes on; the name is said after
    else { NVF.dupS = dk; toast(L('Projektas „' + S.proj.name + '“ jau yra — jų failai vadintųsi vienodai. Išsaugokite dar kartą (' + nvfK('S') + '), kad išsaugotumėte vis tiek, arba pakeiskite pavadinimą.', 'A project “' + S.proj.name + '” already exists — their files would be named the same. Save again (' + nvfK('S') + ') to save anyway, or change the name.'), true);
    return false; }
  }
  var w = true, wrote = false; if (nvfDirty()) { w = nvfWrite(); wrote = !!w; }   // nothing changed: nothing to write (the list's time and order stay)
  nvfPaint(); if (!w) return false;
  nvfSaved1('', w === 'other', wrote);
  if (note) toast(L('Išsaugota. Projektas „' + S.proj.name + '“ jau yra — jų failai vadintųsi vienodai; galite pakeisti pavadinimą.', 'Saved. A project “' + S.proj.name + '” already exists — their files would be named the same; you can rename it.'), true);
  if (typeof then === 'function') then();
  return false;
}
function nvfSaveAs(then) {
  if (!S.proj) return false;
  if (S.ro && S.ro.checking) { toast(L(NVF_WAIT[0], NVF_WAIT[1])); return false; }
  NVF.menu = false; NVF.open = null; NVF.as = { then: typeof then === 'function' ? then : null }; NVF.dupOk = null; nvfDlg();
  return false;
}
/* a name another saved project has (the start screen's rule: the names its CNC files get, 20-home.js) */
function nvfNameTaken(nm, all) { var k = nvhKey(nm), me = S.proj && S.proj.id; return !!k && lib().some(function (r) { return (all || r.id !== me) && nvhKey(r.name) === k; }); }   // all: a new project is made (the open one's saved name counts too)
function nvfDoSaveAs() {
  var f = document.getElementById('nvf-as-name'), nm = String(f && f.value || '').trim(), as = NVF.as;
  if (!as || !S.proj) return;
  if (S.ro && S.ro.checking) { nvfAsErr(L(NVF_WAIT[0], NVF_WAIT[1])); return; }
  if (!nm) { nvfAsErr(L('Įrašykite pavadinimą — juo vadinamos CNC programos ir failai.', 'Type a name — the CNC programs and files are named after it.')); return; }
  var s = nvfSaved(), first = !s || !s.rec, prod = typeof nvpIs === 'function' && nvpIs(S.proj);
  var copy = !!S.ro || (!first && (prod || (!!nvhKey(s.rec.name) && nvhKey(nm) !== nvhKey(s.rec.name))));   // view only, produced, or another name: a new project; else this one, (re)named (one saved without a name gets it)
  if (nvfNameTaken(nm, copy) && NVF.dupOk !== nvhKey(nm)) { NVF.dupOk = nvhKey(nm); nvfAsErr(L('Projektas tokiu pavadinimu jau yra — jų failai vadintųsi vienodai. Paspauskite „Išsaugoti“ dar kartą, kad išsaugotumėte vis tiek.', 'A project with this name already exists — their files would be named the same. Press “Save” again to save anyway.')); return; }
  var back = null;   // what to put back if the list cannot be written
  if (!copy) { back = { name: S.proj.name }; S.proj.name = nm; save(); }
  else {   // the open project becomes the new one; the saved one stays as it was
    var H = NV.hist, past = H.past.slice(), fut = H.future.slice(), cp = clone(S.proj), tab = S.tab, sel = S.sel, pk = S.picking, home0 = !!S.home;
    back = { p: clone(S.proj), wc: nvfWcRaw(S.proj.id), hid: H.id, past: past, fut: fut, last: H.last, ro: S.ro, roDirty: S.roDirty, base: NVF.base, tab: tab, sel: sel, pk: pk, home: S.home };
    if (nvfWcMine(nvfWcRaw(S.proj.id))) nvfWcDrop(S.proj.id);   // its unsaved changes went into the new one
    cp.id = uid(); cp.name = nm; cp.updated = new Date().toISOString(); delete cp.prod;
    S.ro = null; S.roDirty = false;
    openProject(cp); S.tab = tab === 'set' ? 'cab' : tab; S.sel = Math.min(sel, Math.max(0, cp.cabinets.length - 1)); S.picking = pk;
    if (home0) S.home = true;   // asked on the start screen (create, open another): it stays, the command held back goes on from it
    var re = function (x) { try { var q = JSON.parse(x); q.id = cp.id; q.name = nm; delete q.prod; return JSON.stringify(q); } catch (e) { return x; } };
    H.id = cp.id; H.past = past.map(re); H.future = fut.map(re); H.last = nvSnap(); H.at = 0;   // the undo steps go on in the new one, as in any program
  }
  var w = nvfWrite();
  if (!w) {   // not written (the browser's storage full): the project before stays open as it was, the dialog stays — retry or Atšaukti
    if (back && back.p) {
      var nid = S.proj.id; nvfWcDrop(nid);
      S.ro = back.ro; S.roDirty = back.roDirty; openProject(back.p); S.tab = back.tab; S.sel = back.sel; S.picking = back.pk; S.home = back.home;
      NV.hist.id = back.hid; NV.hist.past = back.past; NV.hist.future = back.fut; NV.hist.last = back.last; NV.hist.at = 0;
      if (back.wc) { try { localStorage.setItem(NVF_WC + back.p.id, JSON.stringify(back.wc)); } catch (e) {} }
      NVF.base = back.base; NVF.cur = null; NVF.wcAt = null; NVF.fail = S.proj.id;
    } else if (back) { S.proj.name = back.name; save(); }
    render(); nvfDlg(); var f2 = document.getElementById('nvf-as-name'); if (f2) f2.value = nm;   // the name typed stays
    nvfAsErr(L('Neišsaugota — naršyklės atmintis pilna. Atlaisvinkite vietos (ištrinkite nereikalingus projektus) arba eksportuokite į failą.', 'Not saved — the browser storage is full. Free some space (delete projects you do not need) or export to a file.'));
    return;
  }
  NVF.as = null; nvfDlg(); render();
  nvfSaved1(nm, w === 'other', true);
  if (as.then) as.then();
}
function nvfAsErr(msg) {
  var e = document.getElementById('nvf-as-err'); if (e) { e.textContent = msg; e.hidden = false; }
  var f = document.getElementById('nvf-as-name'); if (f) { f.setAttribute('aria-invalid', 'true'); f.focus(); }
}

/* ----------------------------------------------------------------- leaving a project that has unsaved changes */
/* go(): what puts something else in place of the working copy. Unsaved changes ask first. */
function nvfLeave(go, cancel) {   // cancel: when the question (or the Save as it led to) is cancelled, or the save fails
  if (!S.proj || !nvfDirty()) { go(); return; }
  NVF.menu = false; NVF.open = null; NVF.ask = { go: go, cancel: cancel || null }; nvfDlg();
}
/* Back to another project held back by the question (index.html's HubBack view, file_patches.py). The browser is already on
   the step Back went to; until the question is answered the view tells back.js that screen is shown, so it neither re-labels
   that step nor adds one. Išsaugoti / Neišsaugoti: that screen opens, and the step is what it says. Atšaukti: Forward takes the
   browser back to the step of the screen that stays, as if Back had not been pressed (held until it gets there). Another Back
   or Forward meanwhile: the question goes, and the browser goes where it was sent. */
function nvfBackView() {
  var h = NVF.bk; if (!h) return null;
  if (h.until ? Date.now() > h.until : !NVF.ask && !NVF.as) { NVF.bk = null; return null; }   // no longer held (a fallback)
  return h.v;
}
function nvfBackCancel() {
  var h = NVF.bk; NVF.bk = null; if (!h) return;
  var same = false; try { same = JSON.stringify(history.state) === JSON.stringify(h.hs); } catch (e) {}
  if (!same) return;
  NVF.bk = { v: h.v, until: Date.now() + 800 };   // Forward gets there within a moment; a page with nowhere to go Forward lets go soon
  try { if (h.d > 0) history.back(); else history.forward(); } catch (e) { NVF.bk = null; }   // back the way it came: after Forward, Back
}
function nvfBackDrop() {
  if (!NVF.bk) return; NVF.bk = null;
  if (NVF.ask && NVF.ask.cancel === nvfBackCancel) { NVF.ask = null; nvfDlg(); }
  if (NVF.as && NVF.as.cancel === nvfBackCancel) { NVF.as = null; nvfDlg(); }
}
window.addEventListener('popstate', function (e) {   // capture: before back.js
  var ni = e.state && typeof e.state.i === 'number' ? e.state.i : null;
  NVF.popDir = ni != null && NVF.hi != null && ni > NVF.hi ? 1 : -1; if (ni != null) NVF.hi = ni;   // Forward or Back
  if (NVF.menu) { NVF.menu = false; nvfDlg(); }   // the File menu closes when the screen changes (it is not a window Back closes)
  var h = NVF.bk; if (!h) return;
  if (!h.until) { var same = false; try { same = JSON.stringify(e.state) === JSON.stringify(h.hs); } catch (er) {} if (!same) nvfBackDrop(); return; }   // Back / Forward again with the question open
  // after Atšaukti (h.until): back.js finds the held screen differs from the step's and shows the step's — the view's set lets the
  // hold go (nvfBackDrop). Let go here, at a window's empty step on the way, back.js took the next press for the screen before
}, true);
function nvfDiscard() {   // "Neišsaugoti": the changes become a version; the working copy goes back to the saved project (one never saved goes)
  var s = nvfSaved();
  try { var nc = (S.proj.cabinets || []).length, why = L('neišsaugoti pakeitimai', 'changes not saved'); VER.snap(S.proj, nc ? '' : why, why); VER.flush(); } catch (e) {}   // without cabinets only a named version is kept   // flush: the version kept on leaving is this one, not the saved project once more
  if (nvfWcMine(nvfWcRaw(S.proj.id))) nvfWcDrop(S.proj.id);
  S.roDirty = false;
  if (s && s.rec) { S.proj = nvfNorm(s.rec.data); store('dbKurejas.current', S.proj); NVF.base = { id: S.proj.id, body: s.body, upd: s.rec.updated }; }
  else { S.proj = null; try { localStorage.removeItem('dbKurejas.current'); } catch (e) {} }
  NVF.cur = null; NVF.wcAt = null;
  NV.hist.id = null; if (S.proj) nvHistBase();   // the changes thrown away are no steps to undo into (they are a version)
}
function nvfAnswer(a) {
  var q = NVF.ask; if (!q) return; NVF.ask = null; nvfDlg();
  if (a === 'save') {
    var done = false; nvfSave(function () { done = true; q.go(); });
    if (!done && q.cancel) { if (NVF.as) NVF.as.cancel = q.cancel; else q.cancel(); }   // Save as first: its cancel is the question's
  }
  else if (a === 'drop') { nvfDiscard(); q.go(); render(); }
}
/* the live commands that put another project in place of the open one ask first (capture phase: before 20-home.js and the
   live handler). The open project's own card shows the working copy: it opens it again, its copy and backup are of it. */
app.addEventListener('click', function (e) {
  if (NVF.pass) return;
  var el = e.target && e.target.closest ? e.target.closest('[data-act]') : null; if (!el) return;
  var a = el.getAttribute('data-act'), v = el.getAttribute('data-v');
  if (a === 'pdel' && S.confirm === 'pdel' + v) nvfWcDrop(v);   // the second click deletes it: its unsaved changes go too
  if (a === 'pimport') { e.stopPropagation(); e.preventDefault(); nvfImport(); return; }   // the file first, the question after (15-file.js nvfImport)
  if (a === 'popen' && v && (!S.proj || v !== S.proj.id) && nvfWcGet(v)) {   // unsaved changes of it (another tab, an earlier visit): those open
    e.stopPropagation(); e.preventDefault();
    nvfLeave(function () { var w = nvfWcGet(v); if (!w) return; if (S.proj) { try { VER.flush(); } catch (er) {} } openProject(w); NVF.cur = null; NVF.base = null; render(); window.scrollTo(0, 0); });
    return;
  }
  if ((a === 'pdup' || a === 'pjson') && v && (!S.proj || v !== S.proj.id)) {   // a card that says "neišsaugota": its copy and backup are of what it shows
    var wk = nvfWcGet(v); if (wk) { e.stopPropagation(); e.preventDefault(); NV.hMenu = null; nvfCopyOut(a, wk); render(); return; }
  }
  if (!S.proj) return;
  var mine = v === S.proj.id;
  if (a === 'popen' && mine) { e.stopPropagation(); e.preventDefault(); S.home = false; S.confirm = null; NV.hMenu = null; render(); window.scrollTo(0, 0); return; }
  if ((a === 'pdup' || a === 'pjson') && mine && nvfDirty()) {
    e.stopPropagation(); e.preventDefault(); NV.hMenu = null;
    nvfCopyOut(a, S.proj); render(); return;
  }
  if (!/^(popen|pcreate|psample|pimport)$/.test(a) || !nvfDirty()) return;
  if (a === 'pcreate') { var st = nvhNameState((document.getElementById('np-name') || {}).value || ''); if (st.k === 'need' || (st.k === 'dup' && NV.hDupOk !== st.key)) return; }   // the name is not right yet: 20-home.js says so first, nothing is replaced
  e.stopPropagation(); e.preventDefault();
  if (a === 'pcreate') NV.pendMats = null;   // the click again takes the materials (70-firstrun.js) — not a create that is cancelled
  nvfLeave(function () { nvfReplay(el, a, v); });
}, true);
/* the command the question held back, once answered: on the same button if it is still on the page (the start screen may have
   been drawn again meanwhile), else on one like it, else on a stand-in the live handler reads the same way */
function nvfReplay(el, a, v) {
  var b = el && el.isConnected ? el : null, tmp = null;
  if (!b) { var q = '[data-act="' + a + '"]' + (v != null ? '[data-v="' + (window.CSS && CSS.escape ? CSS.escape(v) : v) + '"]' : ''); try { b = app.querySelector(q); } catch (e) { b = null; } }
  if (!b) { tmp = b = document.createElement('button'); b.type = 'button'; b.hidden = true; b.setAttribute('data-act', a); if (v != null) b.setAttribute('data-v', v); app.appendChild(b); }
  NVF.pass = true; try { b.click(); } finally { NVF.pass = false; if (tmp) tmp.remove(); }
}

/* ----------------------------------------------------------------- the start screen's list: the open project as it is now */
function nvfList() {   // the saved projects; any with unsaved changes as they are now (this tab's open one, others' kept copies), newest first
  var all = nvhSorted(), byId = {}, cur = S.proj && !S.ro ? S.proj.id : null, out;
  all.forEach(function (r) { byId[r.id] = r; });
  nvfWcIds().forEach(function (id) {
    if (id === cur) return;
    var w = nvfWcGet(id), r = byId[id];
    if (!w || !Array.isArray(w.cabinets)) { nvfWcDrop(id); return; }
    if (r) { var same = false; try { same = nvfBody(w) === nvfBody(r.data); } catch (e) {} if (same) { nvfWcDrop(id); return; } }   // nothing unsaved in it after all
    byId[id] = Object.assign(libRec(w), { unsaved: true });
  });
  if (cur) {
    var s = nvfSaved(), d = nvfDirty();
    if (d && (s.rec || nvfHasWork(S.proj))) byId[cur] = Object.assign(libRec(S.proj), { unsaved: true });
  }
  out = Object.keys(byId).map(function (k) { return byId[k]; });
  return out.sort(function (a, b) { return String(b.updated || '').localeCompare(String(a.updated || '')); });
}

/* ----------------------------------------------------------------- new, open, import, export */
function nvfNew() {   // the start screen's "new project" (a name first: the CNC files are named after it)
  if (S.proj) { try { VER.flush(); } catch (e) {} }
  S.home = true; S.focusNew = true; S.confirm = null; NV.hMenu = null; render(); window.scrollTo(0, 0);
}
function nvfOpenRec(id) {
  NVF.open = null; nvfDlg();
  if (S.proj && S.proj.id === id) { S.home = false; S.confirm = null; render(); window.scrollTo(0, 0); return; }
  var rec = lib().filter(function (r) { return r.id === id; })[0], w = nvfWcGet(id); if (!rec && !w) return;
  nvfLeave(function () { if (S.proj) { try { VER.flush(); } catch (e) {} } openProject(nvfWcGet(id) || rec.data); NVF.cur = null; NVF.base = null; render(); window.scrollTo(0, 0); });
}
function nvfImport() {   // the file first: the question about unsaved changes comes only once a file is chosen (cancelling the chooser changes nothing)
  var fi = document.getElementById('nvf-imp');
  if (!fi) { fi = document.createElement('input'); fi.type = 'file'; fi.id = 'nvf-imp'; fi.accept = '.json,application/json'; fi.hidden = true; document.body.appendChild(fi);
    fi.addEventListener('change', function () {
      var f = fi.files && fi.files[0]; fi.value = ''; if (!f) return;
      var rd = new FileReader();   // read first: a file that is not a project says so, and nothing is asked or changed
      rd.onload = function () {
        var ok = false; try { var d = JSON.parse(rd.result); ok = !!d && Array.isArray(d.cabinets) && (d.app === 'db-kurejas' || !!fromOffer(clone(d))); } catch (e) {}
        if (!ok) { importFile(f); return; }   // the live import says "not a project file"
        nvfLeave(function () { if (S.proj) { try { VER.flush(); } catch (e) {} } importFile(f); });
      };
      rd.onerror = function () { importFile(f); };
      rd.readAsText(f);
    }); }
  fi.click();
}
function nvfCopyOut(a, p) {   // a card's ⋯ → Atsarginė kopija (pjson) / Kopijuoti (pdup) of what the card shows
  if (a === 'pjson') { saveFile(E.safeName(p.name || 'PROJEKTAS') + '_projektas.json', JSON.stringify(p, null, 1)); return; }
  var cp = clone(p); cp.id = uid(); cp.name = (cp.name || '') + ' ' + t('copySfx'); cp.updated = new Date().toISOString(); delete cp.prod; libSet([libRec(cp)].concat(lib())); toast(t('prDupDone'));
}
function nvfExport() {   // what is on the screen
  if (!S.proj) return;
  saveFile(E.safeName(S.proj.name || 'PROJEKTAS') + '_projektas.json', JSON.stringify(S.proj, null, 1));
}

/* ----------------------------------------------------------------- the bar */
var NVF_IC = {
  home: '<path d="M3.2 9.6 10 3.6l6.8 6M5.2 8.4V16.4h3.6v-4.2h2.4v4.2h3.6V8.4"/>',
  save: '<path d="M4 3.5h9.6l2.9 2.9v10.1H4z"/><path d="M7 3.5v4.2h5.6V3.5M6.6 16.5v-5h6.8v5"/>',
  undo: '<path d="M7.5 4.5 4 8l3.5 3.5"/><path d="M4 8h7.5a4.5 4.5 0 0 1 0 9H9"/>',
  redo: '<path d="M12.5 4.5 16 8l-3.5 3.5"/><path d="M16 8H8.5a4.5 4.5 0 0 0 0 9H11"/>'
};
function nvfIc(k) { return '<svg viewBox="0 0 20 20" aria-hidden="true">' + NVF_IC[k] + '</svg>'; }
/* in a project: ⌂ (the start screen) · Failas · 💾 · ↶ · ↷ — on the start screen: ⌂ (all the workshop's apps, as the offer
   app's ⌂) · Failas */
var NVF_HUB = 'https://app.dedesbaldai.lt/hub/shopfloor/';
function nvfBar(home) {
  var H = NV.hist, b = function (attrs, k, lt, en, key) { return '<button type="button" class="nvf-ib" ' + attrs + ' title="' + esc(L(lt, en) + (key ? ' (' + key + ')' : '')) + '" aria-label="' + esc(L(lt, en)) + '">' + nvfIc(k) + '</button>'; };
  return '<div class="nvf-bar">' +
    (home ? '<a class="nvf-ib" id="nvf-hub" href="' + NVF_HUB + '" title="' + esc(L('Visos programos', 'All apps')) + '" aria-label="' + esc(L('Visos programos', 'All apps')) + '">' + nvfIc('home') + '</a>'
      : b('data-act="home"', 'home', 'Pradžia — visi projektai', 'Start — all projects')) + '<span class="nvf-sep" aria-hidden="true"></span>' +
    '<button type="button" class="nvf-menu-b" id="nvf-file" data-nv="nvfMenu" aria-haspopup="menu" aria-expanded="' + (NVF.menu ? 'true' : 'false') + '">' + L('Failas', 'File') + '</button>' +
    (home ? '' : b('data-nv="nvfSave" id="nvf-save"', 'save', 'Išsaugoti', 'Save', nvfK('S')) +
      b('data-nv="undo"' + (H.past.length ? '' : ' disabled'), 'undo', 'Atšaukti', 'Undo', nvfK('Z')) +
      b('data-nv="redo"' + (H.future.length ? '' : ' disabled'), 'redo', 'Grąžinti', 'Redo', nvfK('Z', true)) +
      '<span class="nvf-sep" aria-hidden="true"></span>') +
    '</div>';
}
/* the project's name; the dot after it while there are unsaved changes */
function nvfDoc() {
  var d = nvfDirty();
  return '<label class="nv-proj nvf-doc" title="' + esc(L('Projekto pavadinimas — juo vadinamos CNC programos ir failai', 'Project name — the CNC programs and files are named after it')) + '">' +
    '<input id="projname" type="text" data-bind="p.name" value="' + esc(S.proj.name) + '" placeholder="' + esc(t('projPh')) + '" autocomplete="off" spellcheck="false"' + (S.proj.name ? '' : ' aria-invalid="true"') + '>' +
    '<i id="nvf-dot" class="nvf-dot' + (d ? ' on' : '') + (nvfFailed() ? ' fail' : '') + '" title="' + esc(nvfFailed() ? L('Neišsaugota — naršyklės atmintis pilna', 'Not saved — the browser storage is full') : d ? L('Yra neišsaugotų pakeitimų — Išsaugoti (', 'Unsaved changes — Save (') + nvfK('S') + ')' : nvSavedWhere()) + '"></i>' +
    '<span class="nvf-sr" aria-live="polite">' + (d ? L('neišsaugota', 'not saved') : '') + '</span></label>';
}

/* ----------------------------------------------------------------- the File menu and the dialogs (one layer outside the page) */
function nvfMenuHtml() {
  var open = !!S.proj && !S.home, rec = nvfList().slice(0, 6), cur = S.proj && S.proj.id, k = function (s) { return '<kbd>' + s + '</kbd>'; };
  var it = function (a, lbl, key, dis) { return '<button type="button" role="menuitem" data-nvf="' + a + '"' + (dis ? ' disabled' : '') + '><span>' + lbl + '</span>' + (key || '') + '</button>'; };
  var cloud = window.BuilderCloud && window.WorkshopAuth ? (nvfCloudIn() ? L('Debesis: prisijungta — atsijungti…', 'Cloud: signed in — sign out…') : nvfSignedIn() ? L('Debesis: prisijungti iš naujo…', 'Cloud: sign in again…') : L('Debesis: prisijungti…', 'Cloud: sign in…')) : '';
  return it('new', L('Naujas projektas', 'New project'), '') + it('open', L('Atidaryti…', 'Open…'), k(nvfK('O'))) +
    (rec.length ? '<div class="nvf-mh" role="presentation">' + L('Naujausi', 'Recent') + '</div>' + rec.map(function (r) {
      return '<button type="button" role="menuitem" data-nvf="rec" data-v="' + esc(r.id) + '"><span>' + esc(r.name || t('noName')) + (r.id === cur ? ' ✓' : '') + '</span><small>' + (r.unsaved ? L('neišsaugota', 'not saved') : esc(nvhAgo(r.updated))) + '</small></button>'; }).join('') : '') +
    '<hr>' + it('save', L('Išsaugoti', 'Save'), k(nvfK('S')), !open) + it('saveas', L('Išsaugoti kaip…', 'Save as…'), k(nvfK('S', true)), !open) +
    '<hr>' + it('import', L('Importuoti iš failo (.json)…', 'Import from a file (.json)…'), '') + it('export', L('Eksportuoti į failą (.json)', 'Export to a file (.json)'), '', !open) +
    '<hr>' + it('ver', L('Atkurti ankstesnę būseną…', 'Restore an earlier state…'), '', !open) + (cloud ? it('cloud', cloud, '') : '');
}
function nvfOpenHtml() {
  var q = String(NVF.open.q || '').trim().toLowerCase(), words = q.split(/\s+/).filter(Boolean), cur = S.proj && S.proj.id, all = nvfList();
  var rows = all.filter(function (r) { var h = String(r.name || '').toLowerCase(); return words.every(function (w) { return h.indexOf(w) >= 0; }); });
  return '<div class="nvf-dlg nvf-opendlg" role="dialog" aria-modal="true" aria-labelledby="nvf-open-h"><div class="nvf-dh"><h2 id="nvf-open-h">' + L('Atidaryti projektą', 'Open project') + '</h2><span class="nv-grow"></span>' +
    '<button type="button" class="btn" data-nvf="import">' + L('Iš failo…', 'From a file…') + '</button><button type="button" class="nvf-x" data-nvf="close" aria-label="' + esc(L('Uždaryti', 'Close')) + '">✕</button></div>' +
    '<div class="nvf-db"><input type="search" id="nvf-q" class="nvf-q" value="' + esc(NVF.open.q || '') + '" placeholder="' + esc(L('Ieškoti projekto…', 'Search projects…')) + '" autocomplete="off" aria-label="' + esc(L('Ieškoti projekto', 'Search projects')) + '">' +
    (rows.length ? '<div class="nvf-list">' + rows.map(function (r) {
      var me = r.id === cur;
      return '<button type="button" class="nvf-row' + (me ? ' cur' : '') + '" data-nvf="rec" data-v="' + esc(r.id) + '"><b>' + esc(r.name || t('noName')) + '</b>' +
        '<small>' + nvhCabs(r.n || 0) + ' · ' + esc(nvhAgo(r.updated)) + (me ? ' · ' + (r.unsaved ? L('atidarytas, neišsaugota', 'open, not saved') : L('atidarytas', 'open')) : '') + '</small></button>'; }).join('') + '</div>'
      : '<p class="nvf-none">' + (all.length ? L('Projekto tokiu pavadinimu nėra.', 'No project with such a name.') : L('Išsaugotų projektų dar nėra.', 'No saved projects yet.')) + '</p>') + '</div></div>';
}
function nvfAsHtml() {
  var s = nvfSaved(), nm = S.proj ? String(S.proj.name || '') : '', other = s && s.rec && !S.ro && !!nvhKey(s.rec.name);   // saved without a name: Save as names it
  return '<div class="nvf-dlg nvf-asdlg" role="dialog" aria-modal="true" aria-labelledby="nvf-as-h"><div class="nvf-dh"><h2 id="nvf-as-h">' + L('Išsaugoti kaip', 'Save as') + '</h2><span class="nv-grow"></span><button type="button" class="nvf-x" data-nvf="close" aria-label="' + esc(L('Uždaryti', 'Close')) + '">✕</button></div>' +
    '<div class="nvf-db"><label class="nvf-f"><span>' + L('Projekto pavadinimas', 'Project name') + '</span><input id="nvf-as-name" type="text" value="' + esc(nm) + '" autocomplete="off" spellcheck="false" aria-describedby="nvf-as-err"></label>' +
    '<p class="nvf-err" id="nvf-as-err" role="alert" hidden></p>' +
    (other ? '<p class="nvf-note">' + L('Kitu pavadinimu išsaugomas naujas projektas ir lieka atidarytas; „' + esc(s.rec.name || t('noName')) + '“ lieka toks, koks buvo išsaugotas.', 'Under another name a new project is saved and stays open; “' + esc(s.rec.name || t('noName')) + '” stays as it was saved.') + '</p>' : '') +
    '<div class="nvf-acts"><button type="button" class="btn" data-nvf="close">' + L('Atšaukti', 'Cancel') + '</button><button type="button" class="btn pri" data-nvf="asok">' + L('Išsaugoti', 'Save') + '</button></div></div></div>';
}
function nvfAskHtml() {
  var s = S.proj ? nvfSaved() : null, rec = s && s.rec, nm = S.proj && (String(S.proj.name || '').trim() || (rec && String(rec.name || '').trim())), q = nm ? '„' + esc(nm) + '“' : '', qe = nm ? '“' + esc(nm) + '”' : '';
  var txt = S.ro ? L((nm ? 'Projektą ' + q : 'Šį projektą') + ' dabar redaguoja kitas žmogus — jūsų pakeitimus galima išsaugoti tik kitu pavadinimu. Jei neišsaugosite, juos rasite: Failas → Atkurti ankstesnę būseną.', 'Someone else is editing ' + (qe || 'this project') + ' — your changes can only be saved under another name. If you do not save them, they are under File → Restore an earlier state.')
    : !rec ? L((nm ? 'Projektas ' + q : 'Šis projektas') + ' neišsaugotas — projektų sąraše jo nėra. Jei neišsaugosite, jis bus išmestas.', (qe || 'This project') + ' is not saved — it is not in the project list. If you do not save it, it is thrown away.')
    : L((nm ? 'Projekte ' + q : 'Šiame projekte') + ' yra neišsaugotų pakeitimų. Jei neišsaugosite, jie nedings — juos rasite: Failas → Atkurti ankstesnę būseną.', (qe || 'This project') + ' has unsaved changes. If you do not save them they are not lost — they are under File → Restore an earlier state.');
  return '<div class="nvf-dlg nvf-askdlg" role="alertdialog" aria-modal="true" aria-labelledby="nvf-ask-h" aria-describedby="nvf-ask-d"><div class="nvf-dh"><h2 id="nvf-ask-h">' + L('Išsaugoti pakeitimus?', 'Save the changes?') + '</h2></div>' +
    '<div class="nvf-db"><p id="nvf-ask-d">' + txt + '</p>' +
    '<div class="nvf-acts"><button type="button" class="btn" data-nvf="cancel">' + L('Atšaukti', 'Cancel') + '</button><span class="nv-grow"></span><button type="button" class="btn" data-nvf="drop">' + L('Neišsaugoti', 'Don’t save') + '</button><button type="button" class="btn pri" data-nvf="keep">' + L('Išsaugoti', 'Save') + '</button></div></div></div>';
}
function nvfLayer() {
  var box = document.getElementById('nvf-layer');
  if (!box) { box = document.createElement('div'); box.id = 'nvf-layer'; document.body.appendChild(box); box.addEventListener('click', nvfClick); box.addEventListener('input', nvfInput); }   // its keys: the window listener below
  if (NVF.bk && !NVF.bk.until) box.setAttribute('data-back-ignore', ''); else box.removeAttribute('data-back-ignore');   // held for a Back: back.js adds no step for the question or the Save as it leads to
  return box;
}
function nvfDlg() {
  var box = nvfLayer(), h = '', focus = null, k = NVF.ask ? 'ask' : NVF.as ? 'as' : NVF.open ? 'open' : NVF.menu ? 'menu' : '';
  if (k === 'ask') { h = nvfAskHtml(); focus = '[data-nvf=keep]'; }
  else if (k === 'as') { h = nvfAsHtml(); focus = '#nvf-as-name'; }
  else if (k === 'open') { h = nvfOpenHtml(); focus = '#nvf-q'; }
  if (h) h = '<div class="nvf-scrim" data-nvf="scrim"></div>' + h;
  else if (k === 'menu') h = '<div class="nvf-fmenu" role="menu" aria-labelledby="nvf-file">' + nvfMenuHtml() + '</div>';
  var was = box.getAttribute('data-k') || '';
  if (!was && k) NVF.back = document.activeElement;   // where the focus goes back to
  box.innerHTML = h; box.setAttribute('data-k', k);
  var fb = document.getElementById('nvf-file'); if (fb) fb.setAttribute('aria-expanded', k === 'menu' ? 'true' : 'false');
  if (k === 'menu' && fb) { var m = box.querySelector('.nvf-fmenu'), r = fb.getBoundingClientRect(); m.style.left = Math.max(8, Math.min(r.left, innerWidth - m.offsetWidth - 8)) + 'px'; m.style.top = (r.bottom + 4) + 'px'; }
  if (focus && was !== k) { var f = box.querySelector(focus); if (f) { f.focus(); if (k === 'as' && f.select) f.select(); } }
  if (!k && was) { var bk = NVF.back; NVF.back = null; if (bk && bk.isConnected && bk.focus && !box.contains(bk)) bk.focus(); }
}
function nvfClose() { var q = NVF.ask, as = NVF.as, c = (q && q.cancel) || (as && as.cancel); if (q) NV.pendMats = null; NVF.menu = false; NVF.open = null; NVF.as = null; NVF.ask = null; nvfDlg(); if (c) c(); }   // a question cancelled: the new project it held back is not made (70-firstrun.js materials)
function nvfClick(e) {
  var b = e.target.closest ? e.target.closest('[data-nvf]') : null; if (!b || b.disabled) return;
  var a = b.getAttribute('data-nvf'), v = b.getAttribute('data-v');
  if (a === 'scrim') { if (!NVF.ask) nvfClose(); return; }   // the question is answered with its buttons
  if (a === 'close' || a === 'cancel') { nvfClose(); return; }
  if (a === 'keep') { nvfAnswer('save'); return; }
  if (a === 'drop') { nvfAnswer('drop'); return; }
  if (a === 'asok') { nvfDoSaveAs(); return; }
  NVF.menu = false;
  if (a === 'open') { NVF.open = { q: '' }; nvfDlg(); return; }
  if (a === 'saveas') { nvfSaveAs(); return; }
  NVF.open = null; nvfDlg();
  if (a === 'new') nvfNew();
  else if (a === 'rec') nvfOpenRec(v);
  else if (a === 'save') nvfSave();
  else if (a === 'import') nvfImport();
  else if (a === 'export') nvfExport();
  else if (a === 'ver') { if (S.proj) verOpen(S.proj.id); }
  else if (a === 'cloud') {
    var W = window.WorkshopAuth;
    if (nvfCloudIn()) { if (confirm(L('Atsijungti nuo debesies? Projektai liks šioje naršyklėje.', 'Sign out of the cloud? Projects stay in this browser.'))) { W.logout(); render(); } }
    else if (window.BuilderCloud && window.BuilderCloud.signIn) window.BuilderCloud.signIn();
  }
}
function nvfInput(e) {
  if (e.target.id === 'nvf-q' && NVF.open) {
    NVF.open.q = e.target.value; var list = document.querySelector('#nvf-layer .nvf-db'), tmp = document.createElement('div'); tmp.innerHTML = nvfOpenHtml();
    var nl = tmp.querySelector('.nvf-db'); if (list && nl) { [].slice.call(list.children).forEach(function (c) { if (c.id !== 'nvf-q') c.remove(); }); [].slice.call(nl.children).forEach(function (c) { if (c.id !== 'nvf-q') list.appendChild(c); }); }
  }
  if (e.target.id === 'nvf-as-name') { NVF.dupOk = null; var er = document.getElementById('nvf-as-err'); if (er) er.hidden = true; e.target.removeAttribute('aria-invalid'); }
}
function nvfKeys(e) {
  e.stopPropagation();   // the page's own keys (Esc, arrows, Enter) do not act behind a dialog or the menu
  if (e.key === 'Escape') { e.preventDefault(); var wasMenu = NVF.menu && !NVF.open && !NVF.as && !NVF.ask; nvfClose(); if (wasMenu) { var fb = document.getElementById('nvf-file'); if (fb) fb.focus(); } return; }
  if (e.key === 'Enter' && e.target.id === 'nvf-as-name') { e.preventDefault(); nvfDoSaveAs(); return; }
  if (e.key === 'Enter' && e.target.id === 'nvf-q') { var first = document.querySelector('#nvf-layer .nvf-row'); if (first) { e.preventDefault(); first.click(); } return; }
  if (NVF.open && !NVF.ask && !NVF.as && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {   // the projects list: up and down, from the search field too
    var rs = [].slice.call(document.querySelectorAll('#nvf-layer .nvf-row')), j = rs.indexOf(document.activeElement), qf = document.getElementById('nvf-q');
    if (!rs.length) return; e.preventDefault();
    if (e.key === 'ArrowDown') (j < 0 ? rs[0] : rs[Math.min(j + 1, rs.length - 1)]).focus(); else if (j > 0) rs[j - 1].focus(); else if (qf) qf.focus();
    return;
  }
  if (e.key === 'Tab' && (NVF.ask || NVF.as || NVF.open)) {   // the focus stays in the dialog
    var fs = [].slice.call(document.querySelectorAll('#nvf-layer .nvf-dlg button:not(:disabled), #nvf-layer .nvf-dlg input')), i0 = fs.indexOf(document.activeElement);
    if (fs.length) { e.preventDefault(); fs[(i0 + (e.shiftKey ? -1 : 1) + fs.length) % fs.length].focus(); } return;
  }
  if (NVF.menu && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End' || e.key === 'Tab')) {
    var items = [].slice.call(document.querySelectorAll('#nvf-layer .nvf-fmenu button:not(:disabled)')), i = items.indexOf(document.activeElement);
    if (e.key === 'Tab') { NVF.menu = false; nvfDlg(); return; }
    e.preventDefault(); var n = e.key === 'Home' ? items[0] : e.key === 'End' ? items[items.length - 1] : items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]; if (n) n.focus();
  }
}
document.addEventListener('pointerdown', function (e) {   // a click anywhere else closes the menu
  if (!NVF.menu) return; var l = document.getElementById('nvf-layer');
  if (l && l.contains(e.target)) return; if (e.target.closest && e.target.closest('#nvf-file')) return;
  NVF.menu = false; nvfDlg();
}, true);
NVA.nvfMenu = function () { NVF.menu = !NVF.menu; nvfDlg(); if (NVF.menu) { var f = document.querySelector('#nvf-layer .nvf-fmenu button:not(:disabled)'); if (f) f.focus(); } return false; };
NVA.nvfSave = function () { return nvfSave(); };

/* ----------------------------------------------------------------- the keys every program has */
function nvfCmdKey(e) {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return false;
  var k = nvKeyL(e); if (k !== 's' && k !== 'o') return false;   // any keyboard layout (00-core.js)
  e.preventDefault();   // not the browser's "save page" / "open file"
  if (NVF.ask) return true;
  if (k === 'o') { NVF.menu = false; NVF.as = null; NVF.open = { q: '' }; nvfDlg(); return true; }
  if (NVF.as) { if (!e.shiftKey) nvfDoSaveAs(); return true; }
  if (!S.proj || S.home) return true;
  if (e.shiftKey) nvfSaveAs(); else { NVF.open = null; NVF.menu = false; nvfDlg(); nvfSave(); }
  return true;
}
document.addEventListener('keydown', nvfCmdKey, true);
/* the versions window (the live verOpen / verPaint, file_patches.py): the focus goes into it and back when it closes; keys act on
   it only — Esc closes it, Tab stays in it, nothing behind it (undo, Save, Open) sees them */
var NVF_VERB = null;
function nvfVerFocus(el, sel) {
  if (el.contains(document.activeElement)) return;
  var f = (sel && el.querySelector(sel)) || el.querySelector('#ver-label') || el.querySelector('[data-vact=close]'); if (f) { try { f.focus(); } catch (e) {} }
}
function nvfVerBack() {
  var b = NVF_VERB; NVF_VERB = null; if (!(b && b.isConnected && b !== document.body)) b = document.getElementById('nvf-file');
  if (b && b.focus) { try { b.focus(); } catch (e) {} }
}
window.addEventListener('keydown', function (e) {
  var el = document.getElementById('verdlg'); if (!el || NVF.ask || NVF.as || NVF.open || NVF.menu) return;
  e.stopImmediatePropagation();
  var vk = nvKeyL(e); if ((e.ctrlKey || e.metaKey) && /^[sozy]$/.test(vk) && !(e.target && e.target.id === 'ver-label' && /^[zy]$/.test(vk))) e.preventDefault();
  if (e.key === 'Escape') { e.preventDefault(); verClose(); return; }
  if (e.key === 'Enter' && e.target && e.target.id === 'ver-label') { e.preventDefault(); verClick({ target: el.querySelector('[data-vact=save]') }); return; }
  if (e.key === 'Tab') { var fs = [].slice.call(el.querySelectorAll('button:not(:disabled), input')), i0 = fs.indexOf(document.activeElement); if (fs.length) { e.preventDefault(); fs[(i0 + (e.shiftKey ? -1 : 1) + fs.length) % fs.length].focus(); } }
}, true);
/* while a dialog or the File menu is open, keys act on it only: nothing behind it (undo, the page's own keys) sees them —
   typing in its fields still types */
window.addEventListener('keydown', function (e) {
  if (!(NVF.ask || NVF.as || NVF.open || NVF.menu)) return;
  e.stopImmediatePropagation();
  if (nvfCmdKey(e)) return;
  nvfKeys(e);
}, true);
