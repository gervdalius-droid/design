/* =====================================================================
   60-make.js — stage "Gamyba" (NVSTAGE.res / .nest / .drw): parts and programs, cutting plan, drawings —
   and THE EXPORT GATE: nothing leaves for the machine while the check has an error or an open confirmation,
   and warnings have to be acknowledged first (remembered for exactly that set of warnings, per project, per session).

   The parts table, part view, cutting plan and drawings are the live views. Their own download / print / hand-over
   buttons stay where they are, but every one of them passes nvmGate(): a capturing click listener on #app stops the
   export commands (NVM_EXPORT) while the gate is closed — from any stage, mouse or keyboard.
   ===================================================================== */
NV.mAck = {};      // project id → signature of the acknowledged warnings (the copy used when sessionStorage is not available)
NV.mFiles = 0;     // number of CNC programs of the last build (for the panel while it is repainted live)

/* the live commands that take something out of the app: downloads, clipboard, print, the hand-over to Nesting */
var NVM_EXPORT = { dl: 1, dlall: 1, dlprog: 1, dlpart: 1, dlcab: 1, copy: 1, print: 1, nestopen: 1, drwpdf: 1, drwpdf1: 1 };

/* ----------------------------------------------------------------- the gate */
function nvmHash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + '.' + s.length; }
/* the set of warnings as one short string: any new, changed or moved warning gives another one */
function nvmSig(list) {
  var s = typeof nvcSig === 'function' ? String(nvcSig(list))
    : list.map(function (x) { return [x.id, x.cab, x.sec == null ? '' : x.sec, x.col == null ? '' : x.col, x.raw || x.msg].join('|'); }).sort().join('\n');
  return list.length + ':' + nvmHash(s);
}
function nvmAckKey() { return 'nv.ack.' + (S.proj && S.proj.id || ''); }
function nvmAckGet() { var v = null; try { v = sessionStorage.getItem(nvmAckKey()); } catch (e) {} return v != null ? v : (NV.mAck[S.proj && S.proj.id] || null); }
function nvmAckSet(sig) {
  var id = S.proj && S.proj.id; if (sig) NV.mAck[id] = sig; else delete NV.mAck[id];
  try { if (sig) sessionStorage.setItem(nvmAckKey(), sig); else sessionStorage.removeItem(nvmAckKey()); } catch (e) {}
}
/* state: 'blocked' (errors, open confirmations, or nothing to make) → 'ack' (warnings not acknowledged) → 'ready' */
function nvmGate() {
  var list = nvkAll(), cabs = S.proj ? S.proj.cabinets.length : 0;
  var blockers = nvkSort(list.filter(function (x) { return x.sev === 'error' || x.sev === 'todo'; })), warns = list.filter(function (x) { return x.sev === 'warn'; });
  var sig = nvmSig(warns), acked = !warns.length || nvmAckGet() === sig;
  var state = blockers.length || !cabs ? 'blocked' : acked ? 'ready' : 'ack';
  return { state: state, open: state === 'ready', blockers: blockers, warns: warns, sig: sig, acked: acked, cabs: cabs };
}
function nvmFresh() { NV.issues = null; return nvmGate(); }   // at the moment of an export: never from a cached list
function nvmStop(g) {   // an export was refused: say why and take the person to the place
  if (g.state === 'blocked') { toast(L('Pirmiausia sutvarkykite patikrą', 'Sort out the check first'), true); nvGo({ tab: 'chk' }); }
  else { toast(L('Pirmiausia peržiūrėkite įspėjimus', 'Review the warnings first'), true); nvGo({ tab: 'res', field: 'nvm-ackbox' }); }
}
function nvmPass() { var g = nvmFresh(); if (g.open) return true; nvmStop(g); return false; }
app.addEventListener('click', function (e) {   // capture: before the live command switch sees the click
  var el = e.target.closest ? e.target.closest('[data-act]') : null;
  if (!el || !NVM_EXPORT[el.getAttribute('data-act')] || S.home || !S.proj) return;
  var g = nvmFresh(); if (g.open) return;
  e.preventDefault(); e.stopImmediatePropagation();
  nvmStop(g);
}, true);

/* the two files the live app has no gate-safe command for */
NVA.mpdf = function () {   // all drawing sheets, freshly built: the same plain A4 set as in the ZIP (nvplWork) — never the part drawings
  if (!nvmPass()) return false;
  nvplWork().then(function (list) { if (!list.length) { toast(t('drwNone'), true); return; } savePdf(list, projName() + '_brezinai.pdf'); });
  return false;
};
NVA.mpdfp = function () {   // the part drawings: a file of their own, for checking — not for the assembly desk
  if (!nvmPass()) return false;
  var list = []; try { list = DR ? drwSheets('all', S.drwPaper, true) : []; } catch (e) { if (window.console) console.error(e); }
  if (!list.length) { toast(L('Apdirbamų detalių nėra.', 'No machined parts.'), true); return false; }
  savePdf(list, projName() + '_detaliu_brezinai.pdf'); return false;
};
/* the drawings page: two sets — the assembly drawings (printed for the desk) and the part drawings (for checking) */
S.drwSet = 'asm';
NVA.drwset = function (el, v) { S.drwSet = v === 'parts' || v === 'simple' ? v : 'asm'; S.drwOpen = null; S._drw = null; };
function drwSetSeg() {
  var b = function (v, lab) { var on = S.drwSet === v; return '<button type="button" class="btn' + (on ? ' on' : '') + '" data-nv="drwset" data-v="' + v + '" aria-pressed="' + on + '">' + lab + '</button>'; };
  return '<div class="drwset" role="group" aria-label="' + esc(L('Brėžinių rinkinys', 'Drawing set')) + '">' + b('asm', L('Surinkimo brėžiniai', 'Assembly drawings')) + b('simple', L('Paprasti surinkimui (nauji)', 'Plain, for assembly (new)')) + b('parts', L('Detalių brėžiniai', 'Part drawings')) + '</div>' +
    (S.drwSet === 'parts' ? '<p class="drwset-warn">' + L('Tik tikrinimui — šie lapai į surinkimo brėžinių PDF ir ZIP nepatenka, spausdinami tik iš čia.', 'For checking only — these sheets are never in the assembly PDF or the ZIP; they print only from here.') + '</p>' : '');
}
/* the plain assembly set (src/lib/asmdraw.js): one A4 sheet per cabinet in the order of the work. The materials' photos and colours
   (S.proj.look) are drawn on the boards with an arrow where the grain is clear; they are decoded once (NVPLAIN.wait), then the sheets are drawn again */
var NVPLAIN = { sig:null, ready:true, wait:null, key:null, list:null, miss:[], own:DR && DR.sheets };
function nvplLook() {
  var src = S.proj.look || {}, map = {}, sig = '';
  Object.keys(src).sort().forEach(function (k) { var l = src[k]; if (!l || !(l.tex || l.color)) return; map[k] = { tex:l.tex, color:l.color, mm:l.mm, rot:!!l.rot }; sig += k + '\u0001' + (l.color || '') + '\u0001' + (l.tex ? l.tex.length + l.tex.slice(-40) : '') + '\u0001' + (l.mm || '') + '\u0001' + (l.rot ? 1 : 0) + '\u0002'; });
  if (sig === NVPLAIN.sig) return;
  NVPLAIN.sig = sig; NVPLAIN.ready = false; NVPLAIN.key = null;
  NVPLAIN.wait = window.DBAsm.prepare(map).then(function () { if (NVPLAIN.sig !== sig) return NVPLAIN.wait; NVPLAIN.ready = true; NVPLAIN.key = null; if (S.tab === 'drw' && S.drwSet === 'simple') render(); });
}
function nvmSimple(only) {
  if (only === undefined) drwOnlyFix();
  var o = only === undefined ? S.drwOnly : only, oi = only === undefined ? drwOnlyIdx() : (o === 'all' || o === 'furn' ? null : +o);
  if (RM && RM.ensure(S.proj)) save();
  nvplLook();
  var day = new Date().toISOString().slice(0, 10), key = JSON.stringify([S.proj, S.settings, S.lang, o, oi, day, NVPLAIN.ready]);
  if (NVPLAIN.key === key) return NVPLAIN.list;
  var infos = S._info || [], W = window.WorkshopSheets, list = W.asm(S.proj, infos, { worktops: worktopPieces().pieces, lang: S.lang, project: S.proj.name || projName(), date: day, only: oi, RM: RM });
  NVPLAIN.miss = oi == null ? W.check(list, infos).missing : [];
  list.forEach(function (x) { x.raw = x.svg; x.svg = window.DBAsm.selfContained(x.raw); x.plain = true; });
  if (o === 'furn') list = list.filter(function (x) { return x.cab == null; });
  NVPLAIN.key = key; NVPLAIN.list = list;
  return list;
}
/* the drawings of the ZIP and of ShopFlow: the plain set — the A3 assembly drawings only when a sheet fails or a part would be on none.
   ai.ngineer's export puts its own sheets in place of DR.sheets: then they go the way they always did */
function nvplWork() {
  var a3 = function (why) { if (why && window.console) console.warn('plain drawings: ' + why + ' — the A3 set is used'); try { return DR ? drwSheets('all', 'A3', false) : []; } catch (e) { if (window.console) console.error(e); return []; } };
  if (!DR || !window.DBAsm || !window.WorkshopSheets || DR.sheets !== NVPLAIN.own) return Promise.resolve(a3());
  try { nvplLook(); } catch (e) { return Promise.resolve(a3(String(e))); }
  return (NVPLAIN.ready ? Promise.resolve() : NVPLAIN.wait).then(function () {
    var list = nvmSimple('all'), k = window.WorkshopSheets.check(list, S._info || []), er = list.filter(function (x) { return x.error; }).map(function (x) { return x.title; }), why = er.length ? 'failed: ' + er.join(', ') : k.missing.length ? 'on no sheet: ' + k.missing.join(', ') : '';
    return why || !list.length ? a3(why || 'no sheets') : list;
  }).catch(function (e) { return a3(String(e && e.message || e)); });
}
function drwSimpleLead() { return L('Vienas A4 lapas spintelei, darbo eilės tvarka: korpusas, lentynos ar stalčiai, fasadai. Tik tai, ko reikia surinkimui; pirmame lape — planas ir bendras vaizdas, toliau sienos su matmenimis, stalviršiu, cokoliais ir laisvomis plokštėmis.', 'One A4 sheet per cabinet in the order of the work: carcass, shelves or drawers, fronts. Only what assembly needs; the first sheet is the plan and the whole picture, then come the walls with sizes, the worktop, plinths and loose panels.') +
  (NVPLAIN.miss.length ? ' <b>' + L('Šių detalių lapuose nėra: ', 'Not on these sheets: ') + esc(NVPLAIN.miss.join(', ')) + '</b>' : ''); }
/* their PDF: A4 landscape, a page is one picture (JPEG, so photos of the materials do not make the file huge) */
function nvplPdf(list) {
  if (!NVPLAIN.ready && NVPLAIN.wait) { var ids = list.map(function (x) { return x.id + '|' + x.title; }); return NVPLAIN.wait.then(function () { return nvplPdf(nvmSimple().filter(function (x) { return ids.indexOf(x.id + '|' + x.title) >= 0; })); }); }
  var W = 3300, H = Math.round(W * 210 / 297), pages = [], i = 0;
  var next = function () {
    if (i >= list.length) return Promise.resolve(DR.pdfBytes(pages, 'A4', (S.proj.name || projName()) + ' drawings'));
    var sh = list[i++]; toast(t('drwBuilding').replace('{i}', i).replace('{n}', list.length));
    return new Promise(function (res, rej) {
      var im = new Image(); im.onerror = function () { rej(new Error('svg')); };
      im.onload = function () { var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(im, 0, 0, W, H); cv.toBlob(function (b) { b ? b.arrayBuffer().then(function (a) { pages.push({ w:W, h:H, filter:'DCTDecode', data:new Uint8Array(a) }); res(); }, rej) : rej(new Error('jpeg')); }, 'image/jpeg', 0.92); };
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sh.svg.replace(/width="420mm" height="297mm"/, 'width="' + W + '" height="' + H + '"'));
    }).then(next);
  };
  return next();
}
function drwPartsLead() { return L('Kiekviena apdirbama detalė atskirame lape: A pusės vaizdas nuo CNC nulio, visos skylės su raidėmis ir lentele, kraštų gręžimai, frezavimai ir visi matmenys.', 'Every machined part on a sheet of its own: face A from the CNC zero, every hole with a letter and a table, edge bores, routing and every dimension.'); }
NVA.mxxlzip = function () {   // only the CNC programs, every .XXL in one ZIP (in a folder <project>_XXL)
  if (!nvmPass()) return false;
  if (S.busy) { toast(t('building')); return false; }
  var pj = buildProjectAll(), base = pj.project;
  if (!pj.files.length) { toast(L('CNC programų nėra.', 'There are no CNC programs.'), true); return false; }
  S.busy = true; toast(t('building'));
  Promise.resolve(Z.zip(pj.files.map(function (f) { return { name: base + '_XXL/' + f.name, data: f.text }; }))).then(function (u) {
    S.busy = false; saveFile(base + '_XXL.zip', u); }, function (er) { S.busy = false; toast(String(er && er.message || er), true); });
  return false;
};
/* the finished project into ShopFlow: its report list (the same .xlsx as "Detalių sąrašas") goes through localStorage to
   /shopflow-app/?from=builder, where the SWOOD import opens with it (shopflow-app/builder-link.js).
   The drawing sheets go along too — the plain A4 set of "Brėžiniai" (SVG, the photos of the materials made light), each with the names of its cabinet's
   parts — through IndexedDB (they are too big for localStorage): ShopFlow attaches them to the project, and the
   assembly station opens the sheet of the cabinet whose part was scanned. */
function nvmDrwHandoff(pj, list) {   // list: from nvplWork()
  return list.filter(function (x) { return x && x.svg && !x.error && !x.part; }).map(function (x) {   // the part drawings stay in the builder's PDF
    var c = x.cab != null ? S.proj.cabinets[x.cab] : null;
    return { id: x.id, cab: x.cab == null ? null : x.cab, cont: !!x.cont, title: x.title, name: c ? (c.name || '') : '',
      parts: x.cab == null ? [] : pj.parts.filter(function (p) { return p.cab === x.cab + 1; }).map(function (p) { return p.name; }), svg: x.plain ? window.DBAsm.selfContained(x.raw, true) : x.svg };
  });
}
/* the project itself for the assembly station's 3-D view (builder/viewer.html in ShopFlow): the cabinets and the settings
   they are built with, so the picture there is this one — joints, hardware, looks. Prices stay here. */
/* the project's fittings for ShopFlow's pick list: every cabinet's hardware (hinges split into hinge + plate, as on the
   assembly sheets), summed by name, with the cabinets that use it ("1, 3×2") */
function nvmHwHandoff() {
  var info = S._info || [], by = {}, out = [];
  S.proj.cabinets.forEach(function (c, i) { var inf = info[i]; if (!inf || !inf.r) return;
    var hw = [];   // as the assembly sheets list it (drawHw): Blum hinges are a hinge and a plate
    (inf.r.hardware || []).forEach(function (h) {
      if (/^BLUM LANKSTAI$/i.test(String(h.item || '').trim())) { hw.push({ item: 'Lankstas Blum CLIP top', qty: h.qty, unit: h.unit }); hw.push({ item: 'Plokštelė Blum CLIP', qty: h.qty, unit: h.unit }); }
      else hw.push(h);
    });
    hw.forEach(function (h) {
      var item = String(h.item || '').trim(), q = +num(h.qty) || 0; if (!item || !(q > 0)) return;
      var k = item + '|' + (h.unit || ''), g = by[k];
      if (!g) { g = by[k] = { name: item, qty: 0, unit: h.unit || 'vnt', cabs: [] }; out.push(g); }
      g.qty += q; g.cabs.push((i + 1) + (q !== 1 ? '×' + q : ''));
    });
  });
  out.forEach(function (g) { g.qty = Math.round(g.qty * 1000) / 1000; g.cabs = g.cabs.join(', '); });
  return out;
}
function nvmProjHandoff() { var p = clone(S.proj); delete p.pricing; return { proj: p, settings: clone(S.settings) }; }
function nvmIdbPut(key, val) {
  return new Promise(function (res, rej) {
    if (!window.indexedDB) return rej(new Error('no IndexedDB'));
    var rq = indexedDB.open('db-handoff', 1);
    rq.onupgradeneeded = function () { rq.result.createObjectStore('kv'); };
    rq.onerror = function () { rej(rq.error); };
    rq.onsuccess = function () { var db = rq.result, tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(val, key);
      tx.oncomplete = function () { db.close(); res(); }; tx.onerror = function () { db.close(); rej(tx.error); }; };
  });
}
/* the 3-D assembly picture on the sheets needs three.js: wait for it a moment (else the sheets keep their line drawing) */
function nvmWait3d(ms) {
  return new Promise(function (res) {
    if (typeof nvdReady !== 'function' || nvdReady()) return res();
    if (typeof nv3Load === 'function') try { nv3Load(); } catch (e) {}
    var t0 = Date.now(), tick = function () { if (nvdReady() || (typeof NV3 !== 'undefined' && NV3.failed) || Date.now() - t0 > ms) return res(); setTimeout(tick, 150); };
    tick();
  });
}
NVA.mshop = function () {
  if (!nvmPass()) return false;
  if (S.busy) { toast(t('building')); return false; }
  var pj = buildProjectAll(), w = window.open('about:blank', '_blank'); S.busy = true; toast(t('building'));
  var drw = 0;
  Promise.all([xlsmBytes(pj), nvmWait3d(5000).then(nvplWork).then(function (work) {
    var sheets = nvmDrwHandoff(pj, work); if (!sheets.length) return 0;
    var whole = null; try { whole = nvmProjHandoff(); } catch (e) { whole = null; }
    return nvmIdbPut('drawings', { project: S.proj.id, at: Date.now(), sheets: sheets, whole: whole }).then(function () { return sheets.length; }, function () { return 0; });
  })]).then(function (r) {
    var bytes = r[0]; drw = r[1];
    S.busy = false;
    var hw = []; try { hw = nvmHwHandoff(); } catch (e) { hw = []; }
    var b = '', u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes); for (var i = 0; i < u8.length; i += 0x8000) b += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    try { localStorage.setItem('dbShopflowHandoff', JSON.stringify({ name: projName() + '_ReportLists_to_Excel.xlsx', b64: btoa(b), project: S.proj.name || projName(), builderId: S.proj.id, drawings: drw, hardware: hw, at: Date.now() })); }
    catch (e) { if (w) w.close(); toast(L('Nepavyko perduoti į ShopFlow — atsisiųskite detalių sąrašą ir importuokite jį ShopFlow.', 'Could not hand over to ShopFlow — download the part list and import it in ShopFlow.'), true); return; }
    var url = (location.pathname.indexOf('/builder') >= 0 ? location.pathname.replace(/\/builder\/?.*$/, '/shopflow-app/') : '/shopflow-app/') + '?from=builder';
    if (w) w.location.href = url; else location.href = url;
  }, function (er) { S.busy = false; if (w) w.close(); toast(String(er && er.message || er), true); });
  return false;
};
NVA.mjson = function () {   // the project itself, as the ZIP carries it: prices stay with the admin
  if (!nvmPass()) return false;
  var p = clone(S.proj); if (!S.admin) delete p.pricing;
  saveFile(projName() + '_projektas.json', JSON.stringify(p, null, 1)); return false;
};
NVC.mack = function (el) { var g = nvmFresh(); nvmAckSet(el.checked && g.state !== 'blocked' ? g.sig : null); };

/* ----------------------------------------------------------------- the export panel */
var NVM_LOCK = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9.5" rx="2" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';
/* every blocking line carries its own way to the fix — no detour through the check stage */
function nvmLine(x) {
  var act = x.sev === 'todo' ? nvkActBtn(x, 'sm') : '', go = !act && (x.cab >= 0 || x.tab || x.field) ? '<button type="button" class="nv-btn sm ghost nvm-fix"' + nvkGoAttrs(x) + '>' + (x.sev === 'todo' ? L('Atlikti', 'Do it') : L('Taisyti', 'Fix')) + ' →</button>' : '';
  return '<li class="nvm-li ' + x.sev + '">' + nvkMark(x.sev) + '<span>' + (x.cab >= 0 && S.proj.cabinets[x.cab] ? '<b>' + esc(nvkCabName(x.cab)) + '</b> — ' : '') + esc(x.msg) + '</span>' + act + go + '</li>';
}
function nvmLines(list, max) {
  var more = list.length - max;
  return '<ul class="nvm-list">' + list.slice(0, more > 1 ? max : list.length).map(nvmLine).join('') + '</ul>' +
    (more > 1 ? '<details class="nvm-more"><summary>' + L('Rodyti dar ', 'Show ') + more + L('', ' more') + '</summary><ul class="nvm-list">' + list.slice(max).map(nvmLine).join('') + '</ul></details>' : '');
}
function nvmFile(ext, title, line, btns) {
  return '<div class="nvm-file"><span class="nvm-ext">' + ext + '</span><div class="nvm-ft"><b>' + title + '</b><span>' + line + '</span></div><div class="nvm-fb">' + btns + '</div></div>';
}
function nvmFiles(open, nFiles) {
  var d = open ? '' : ' disabled', dl = '⤓ ' + L('Atsisiųsti', 'Download');
  var b = function (attrs, label, cls) { return '<button type="button" class="nv-btn sm' + (cls ? ' ' + cls : '') + '" ' + attrs + d + '>' + label + '</button>'; };
  return '<div class="nvm-files"><h3 class="nv-h3">' + L('Atskiri failai', 'Single files') + '</h3><div class="nvm-fgrid">' +
    nvmFile('.XXL', L('CNC programos', 'CNC programs') + ' <i>' + nFiles + '</i>', L('Į CNC stakles — po programą kiekvienai gręžiamai detalei.', 'To the CNC machine — one program for every drilled part.'), b('data-nv="mxxlzip" title="' + esc(L('Visos .XXL programos viename ZIP faile (aplanke ', 'Every .XXL program in one ZIP file (in the folder ') + projName() + '_XXL)') + '"', '⤓ ZIP') + b('data-act="dlall" title="' + esc(t('xxlAllT')) + '"', L('Po vieną', 'One by one'), 'ghost')) +
    nvmFile('.xlsx', L('Detalių sąrašas', 'Part list'), L('Į Nesting programą — pjovimui ir etiketėms.', 'To the Nesting app — for cutting and labels.'), b('data-act="dl" data-v="xlsm"', dl) + b('data-act="nestopen" title="' + esc(t('nestOpenT')) + '"', '↗ Nesting', 'ghost')) +
    nvmFile('PDF', L('Brėžiniai', 'Drawings') + ' <i>A4</i>', L('Spausdinti surinkimui ir montavimui.', 'Print them for assembly and fitting.'), b('data-nv="mpdf"', dl)) +
    nvmFile('PDF', L('Detalių brėžiniai', 'Part drawings') + ' <i>' + esc(S.drwPaper || 'A3') + '</i>', L('Tikrinimui: kiekviena detalė su skylėmis ir matmenimis. Atskiras failas — ne surinkimui.', 'For checking: every part with its holes and dimensions. A separate file — not for assembly.'), b('data-nv="mpdfp"', dl)) +
    nvmFile('.STEP', L('3D modelis', '3D model') + ' <i>STEP</i>', L('SolidCraft ir kitoms CAD programoms: visos detalės su skylėmis, be furnitūros.', 'For SolidCraft and other CAD programs: every board with its holes, no fittings.'), b('data-nv="mstep"', dl)) +
    nvmFile('.csv', L('Detalių lentelė', 'Part table'), L('Jei sąrašo reikia skaičiuoklėje ar kitoje programoje.', 'When the list is needed in a spreadsheet or another program.'), b('data-act="dl" data-v="csv"', dl)) +
    nvmFile('.json', L('Projekto kopija', 'Project copy'), L('Atsarginė kopija ar perkėlimui į kitą kompiuterį — ne staklėms.', 'A backup, or to move to another computer — not for the machine.'), b('data-nv="mjson"', dl)) +
    (IN_ARTIFACT ? '' : nvmFile('<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 9V4h10v5M7 17H5a1 1 0 0 1-1-1v-5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5a1 1 0 0 1-1 1h-2M7 14h10v6H7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>', L('Sąrašas popieriuje', 'The list on paper'), L('Detalių lentelė ir furnitūra — pasižymėti dirbtuvėje.', 'The part table and hardware — to tick off in the workshop.'), b('data-act="print"', L('Spausdinti', 'Print')))) +
    '</div></div>';
}
function nvmAckBox(g) {
  var n = g.warns.length;
  return '<label class="nvm-ack' + (g.acked ? ' on' : '') + '" id="nvm-ackbox"><input type="checkbox" id="nvm-ack" data-nv-change="mack"' + (g.acked ? ' checked' : '') + '><span>' +
    L('Peržiūrėjau ' + (n === 1 ? 'įspėjimą' : 'įspėjimus') + ' — gaminti galima', 'I have reviewed the ' + (n === 1 ? 'warning' : 'warnings') + ' — it can be made') + '</span></label>';
}
function nvmZip(open) {
  return '<div class="nvm-zip"><button type="button" class="nv-btn pri lg" id="nvm-zip" data-act="dl" data-v="zip"' + (open ? '' : ' disabled') + '>⤓ ' + L('Atsisiųsti viską (ZIP)', 'Download everything (ZIP)') + '</button>' +
    '<small>' + L('Viename faile: programos, sąrašai, brėžiniai ir projekto kopija.', 'In one file: programs, lists, drawings and the project copy.') + '</small>' +
    '<button type="button" class="nv-btn lg" id="nvm-shop" data-nv="mshop"' + (open ? '' : ' disabled') + '>↗ ' + L('Į ShopFlow gamybą', 'To ShopFlow production') + '</button>' +
    '<small>' + L('Sukuria gamybos projektą ShopFlow iš šio detalių sąrašo.', 'Makes the production project in ShopFlow from this part list.') + '</small></div>';
}
function nvmPanel(g, nFiles) {
  var chk = '<button type="button" class="nv-btn sm ghost" data-act="tab" data-v="chk">' + L('Atidaryti patikrą', 'Open the check') + ' →</button>', nb = g.blockers.length, nw = g.warns.length;
  var wrap = function (cls, ico, title, lead, side, body) {
    return '<section class="nv-card nvm-panel st-' + cls + ' noprint" id="nvm-panel" data-state="' + g.state + '"><div class="nvm-st"><span class="nvm-ico" aria-hidden="true">' + ico + '</span>' +
      '<div class="nvm-stt"><h2 class="nv-h2">' + title + '</h2><p class="nv-lead">' + lead + '</p></div>' + side + '</div>' + body + '</section>';
  };
  if (g.state === 'blocked') {
    var what = S.lang === 'en' ? nb + (nb === 1 ? ' thing stops' : ' things stop') + ' production' : nb + ' ' + nvkPl(nb, 'dalykas stabdo', 'dalykai stabdo', 'dalykų stabdo') + ' gamybą';
    return wrap('blocked', NVM_LOCK, nb ? L('Failai užrakinti', 'The files are locked') + ' — ' + what : L('Dar nėra ką gaminti', 'Nothing to make yet'),
      nb ? L('Kol tai nesutvarkyta, staklėms nieko atsisiųsti negalima. Sąrašą ir detales peržiūrėti galima.', 'Until this is sorted out nothing can be downloaded for the machine. The list and the parts can still be looked at.')
         : L('Projekte dar nėra spintelių — pridėkite pirmą.', 'No cabinets in this project yet — add the first one.'),
      '<button type="button" class="nv-btn pri lg" id="nvm-tochk" data-act="tab" data-v="' + (nb ? 'chk' : 'cab') + '">' + (nb ? L('Eiti į patikrą', 'Go to the check') : L('Į spinteles', 'To the cabinets')) + ' →</button>',
      nb ? nvmLines(g.blockers, 6) : '');   // 6 = two full rows of the three-column list
  }
  if (g.state === 'ack')
    return wrap('ack', '!', S.lang === 'en' ? 'Review ' + nw + (nw === 1 ? ' warning' : ' warnings') + ' before downloading' : 'Prieš atsisiunčiant peržiūrėkite ' + nw + ' ' + nvkPl(nw, 'įspėjimą', 'įspėjimus', 'įspėjimų'),
      L('Niekas nestabdo, bet šias vietas verta patikrinti prieš paleidžiant stakles. Pažymėkite, kai perskaitysite.', 'Nothing blocks, but these are worth checking before the machine runs. Tick the box once you have read them.'), chk,
      nvmLines(g.warns, 5) + '<div class="nvm-go">' + nvmAckBox(g) + nvmZip(false) + '</div>' + nvmFiles(false, nFiles));
  return wrap('ready', '✓', L('Paruošta gamybai', 'Ready for production'),
    nw ? L('Klaidų nėra, įspėjimai peržiūrėti. Failai — iš ką tik patikrinto projekto.', 'No errors, the warnings are reviewed. The files come from the project as just checked.')
       : L('Klaidų ir įspėjimų nėra. Failai — iš ką tik patikrinto projekto.', 'No errors and no warnings. The files come from the project as just checked.'),
    nvmZip(true),
    (nw ? '<div class="nvm-go"><span class="nvm-acked">' + nvmAckBox(g) + '<span class="nv-muted">' + nvkCnt('warn', nw) + '</span>' + chk + '</span></div>' : '') + nvmFiles(true, nFiles) + (typeof nvpStep === 'function' ? nvpStep(g) : ''));
}
NVLIVE.mgate = function () { return nvmPanel(nvmGate(), NV.mFiles); };   // follows the project name while it is typed in the top bar

/* ----------------------------------------------------------------- the three pages */
function nvmSub() {
  var tabs = [['res', L('Detalės ir programos', 'Parts and programs')], ['nest', L('Plokštės', 'Boards')], ['drw', L('Brėžiniai', 'Drawings')]];
  return '<nav class="nvm-sub noprint" aria-label="' + esc(L('Gamybos puslapiai', 'Production pages')) + '">' + tabs.map(function (x) {
    return '<button type="button" data-act="tab" data-v="' + x[0] + '" class="' + (S.tab === x[0] ? 'on' : '') + '"' + (S.tab === x[0] ? ' aria-current="page"' : '') + '>' + x[1] + '</button>'; }).join('') + '</nav>';
}
/* on the cutting-plan and drawings pages the gate is one line above the live view */
function nvmBar(g) {
  if (g.open) return '';
  var nb = g.blockers.length, nw = g.warns.length;
  if (!g.cabs && !nb) return '';   // an empty project: the live views say so themselves
  if (g.state === 'blocked')
    return '<div class="nvm-bar st-blocked noprint" id="nvm-bar" data-state="blocked"><span class="nvm-bico" aria-hidden="true">' + NVM_LOCK + '</span><span class="nvm-btx"><b>' + L('Failai užrakinti', 'The files are locked') + '</b>' +
      (nb ? ' — ' + (S.lang === 'en' ? nb + (nb === 1 ? ' thing stops' : ' things stop') + ' production' : nb + ' ' + nvkPl(nb, 'dalykas stabdo', 'dalykai stabdo', 'dalykų stabdo') + ' gamybą') : '') + '. ' +
      L('Peržiūrėti galima, atsisiųsti ar perduoti — dar ne.', 'You can look, but not download or hand over yet.') + '</span><button type="button" class="nv-btn sm pri" data-act="tab" data-v="chk">' + L('Eiti į patikrą', 'Go to the check') + ' →</button></div>';
  return '<div class="nvm-bar st-ack noprint" id="nvm-bar" data-state="ack"><span class="nvm-bico" aria-hidden="true">!</span><span class="nvm-btx"><b>' +
    (S.lang === 'en' ? 'Review ' + nw + (nw === 1 ? ' warning' : ' warnings') + ' before downloading' : 'Prieš atsisiunčiant peržiūrėkite ' + nw + ' ' + nvkPl(nw, 'įspėjimą', 'įspėjimus', 'įspėjimų')) +
    '</b></span><button type="button" class="nv-btn sm pri" data-nv="go" data-tab="res" data-field="nvm-ackbox">' + L('Peržiūrėti', 'Review') + ' →</button></div>';
}
function nvmStat(v, l) { return '<span class="nvm-stat"><b class="nv-num">' + v + '</b> ' + l + '</span>'; }
function nvmStats(pj) {
  var ps = pj.parts, eb = ps.reduce(function (a, p) { return a + (p.ebLen || 0); }, 0) / 1000, area = ps.reduce(function (a, p) { return a + p.L * p.W * p.qty / 1e6; }, 0), nc = S.proj.cabinets.length;
  return '<div class="nvm-stats" id="nvm-stats">' +
    nvmStat(nc, S.lang === 'en' ? (nc === 1 ? 'cabinet' : 'cabinets') : nvkPl(nc, 'spintelė', 'spintelės', 'spintelių')) +
    nvmStat(ps.length, S.lang === 'en' ? (ps.length === 1 ? 'part' : 'parts') : nvkPl(ps.length, 'detalė', 'detalės', 'detalių')) +
    nvmStat(pj.files.length, S.lang === 'en' ? (pj.files.length === 1 ? 'program' : 'programs') : nvkPl(pj.files.length, 'programa', 'programos', 'programų')) +
    nvmStat(fmt(area) + ' m²', L('plokštės', 'board')) + nvmStat(fmt(eb) + ' m', L('kraštų', 'edging')) + '</div>';
}
/* the live results view without its own title, download row and readiness card: from its two-column part on */
function nvmLiveRes(pj) {
  var h = viewRes(pj), k = h.indexOf('<div class="split">');
  if (k < 0) return '';   // no parts: the live view is one "nothing here" card
  return h.slice(k, h.lastIndexOf('</div>'));
}
function nvmPage(g, body) { return '<div class="nvm nvm-' + S.tab + (g.open ? '' : ' nvm-closed') + '" data-gate="' + g.state + '">' + body + '</div>'; }
NVSTAGE.res = function () {
  var pj = buildProjectAll(), g = nvmGate(), live = nvmLiveRes(pj);
  NV.mFiles = pj.files.length;
  var head = '<div class="printhead">' + esc((S.proj.name || projName()) + ' · ' + new Date().toISOString().slice(0, 10) + ' · ' + t('rTitle')) + '</div>' +
    '<div class="nvm-top">' + nvmSub() + (pj.parts.length ? nvmStats(pj) : '') + '</div>';
  var body = live
    ? '<p class="nvm-printlock">' + L('Projektas dar nepraėjo patikros — sąrašas nespausdinamas.', 'The project has not passed the check yet — the list is not printed.') + '</p><div class="res nvm-live">' + live + '</div>'
    : S.proj.cabinets.length ? '<div class="nv-empty">' + L('Detalių nėra — spintelės turi klaidų, todėl nieko nepagaminama.', 'No parts — the cabinets have errors, so nothing is made.') + '</div>' : '';
  return nvmPage(g, head + '<div data-live="mgate" class="nvm-gate">' + nvmPanel(g, NV.mFiles) + '</div>' + (live ? priceProjectCard() : '') + body);
};
NVSTAGE.nest = function () { var g = nvmGate(); return nvmPage(g, '<div class="nvm-top">' + nvmSub() + '</div>' + nvmBar(g) + '<div class="nvm-live">' + viewNest() + '</div>'); };
NVSTAGE.drw = function () { var g = nvmGate(); return nvmPage(g, '<div class="nvm-top">' + nvmSub() + '</div>' + nvmBar(g) + '<div class="nvm-live">' + viewDrw() + '</div>'); };

/* while the gate is closed the live views' own export buttons look and read as switched off (the click is stopped above) */
NVAFTER.push(function () {
  if (S.home || !S.proj || !/^(res|nest|drw)$/.test(S.tab)) return;
  var g = nvmGate(); if (g.open) return;
  var why = g.state === 'blocked' ? L('Užrakinta — pirmiausia sutvarkykite patikrą', 'Locked — sort out the check first') : L('Pirmiausia peržiūrėkite įspėjimus', 'Review the warnings first');
  [].forEach.call(document.querySelectorAll('#nv-main [data-act]'), function (b) {
    if (!NVM_EXPORT[b.getAttribute('data-act')] || b.disabled) return;
    b.setAttribute('aria-disabled', 'true'); b.title = why;
  });
});
