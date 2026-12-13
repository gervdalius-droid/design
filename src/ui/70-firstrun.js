/* =====================================================================
   70-firstrun.js — the first ten minutes (docs/UX-AUDIT.md): what a person new to the builder meets before they know
   where anything is.

     listOpts(kind)   REPLACES the live one: the suggestions of the material / edge / worktop fields also hold what was
                      typed in every project kept in this browser, not only the settings list and this project — in a
                      fresh browser the settings list is empty, and the four required fields offered nothing to pick
     texts            the live texts still name the layout stage by the old builder's tab ("Baldų skirtuke") and a step
                      that no longer exists ("spintelės 1 žingsnis"): the same sentences with today's names

   Own state: NVX.
   ===================================================================== */
var NVX = { opts: null };

/* every name used in the projects of this browser, by kind — read at most every few seconds (lib() parses them all) */
function nvxUsed() {
  var now = Date.now(); if (NVX.opts && now - NVX.opts.at < 4000) return NVX.opts;
  var o = { at: now, mat: {}, edge: {}, wt: {} }, add = function (k, v) { v = String(v || '').trim(); if (v) o[k][v] = 1; };
  try {
    lib().forEach(function (r) {
      ((r && r.data && r.data.cabinets) || []).forEach(function (c) {
        var m = c.mat || {}, e = c.edge || {}, w = c.worktop || {};
        add('mat', m.carc); add('mat', m.facade); add('mat', m.back); add('mat', m.drawer);
        add('edge', e.carc); add('edge', e.facade); add('edge', w.edge); add('wt', w.mat);
        (c.extras || []).forEach(function (x) { add('mat', x && x.mat); add('edge', x && x.edgeMat); });
      });
    });
  } catch (er) {}
  NVX.opts = o; return o;
}
function listOpts(kind) {
  var set = {}, add = function (v) { v = String(v || '').trim(); if (v) set[v] = 1; };
  (kind === 'mat' ? S.settings.materials : kind === 'wt' ? S.settings.worktops || [] : S.settings.edges).forEach(add);   // the workshop's own list first
  (S.proj ? S.proj.cabinets : []).forEach(function (c) {
    if (kind === 'wt') { add(c.worktop && c.worktop.mat); return; }
    if (kind === 'edge') { add(c.worktop && c.worktop.edge); add(c.edge && c.edge.carc); add(c.edge && c.edge.facade); }
    else { add(c.mat && c.mat.carc); add(c.mat && c.mat.facade); add(c.mat && c.mat.back); add(c.mat && c.mat.drawer); }
    (c.extras || []).forEach(function (x) { add(x && (kind === 'edge' ? x.edgeMat : kind === 'mat' ? x.mat : '')); });
  });
  Object.keys(nvxUsed()[kind] || {}).forEach(add);
  return Object.keys(set).map(function (v) { return '<option value="' + esc(v) + '">'; }).join('');
}

/* the live texts that still speak of the old builder */
(function nvxTexts() {
  var fix = {
    lt: [[/Baldų skirtuke/g, 'Išdėstyme'], [/Baldai skirtuke/g, 'Išdėstyme'], [/Baldai skirtukas/g, 'Išdėstymas']],
    en: [[/the Furniture tab/g, 'the Layout'], [/Furniture tab/g, 'Layout']]
  };
  ['lt', 'en'].forEach(function (lg) {
    var d = T[lg]; if (!d) return;
    Object.keys(d).forEach(function (k) { if (typeof d[k] !== 'string') return; fix[lg].forEach(function (f) { d[k] = d[k].replace(f[0], f[1]); }); });
  });
  if (T.lt.rmWtHint) T.lt.rmWtHint = 'Stalviršis rodomas spintelėms, kurioms jis įjungtas (spintelės tema „Priedai“).';
  if (T.en.rmWtHint) T.en.rmWtHint = 'A worktop shows on cabinets that have one turned on (the cabinet\'s "Add-ons" topic).';
})();

/* ================================================================= Peržiūra: joints and edges looked at, then confirmed, in one place
   "Rodyti modelyje" shows them on the 3-D model without leaving the step (49-joints.js / 49-ktopic.js follow NV.rvLook);
   "Peržiūrėjau ir tvirtinu" opens only after that — the same signatures the live confirmations write (jcSig / ecSig). */
NV.rvSeen = NV.rvSeen || {};
function nvxRvKey(c, k) { return (c.id || S.sel) + ':' + k; }
function nvxRv(c, key, need, was, n) {
  var jc = key === 'joints', on = NV.topic === 'review' && NV.rvLook === key, seen = !!NV.rvSeen[nvxRvKey(c, key)] || on;
  var title = jc ? L('Sujungimai', 'Joints') : L('Kraštai', 'Edge banding');
  var what = jc ? nvtPl(n, 'jungtis', 'jungtys', 'jungčių', 'joint', 'joints') + L(' — kur ir kuo sutvirtinta', ' — where and with what') : nvtPl(n, 'detalė', 'detalės', 'detalių', 'part', 'parts') + L(' — kurie kraštai laminuojami', ' — which edges are banded');
  var why = jc ? L('Ar visos detalės sujungtos? Ar jungtys ne per arti krašto? Ar matomoje pusėje nesimato konfirmato galvutės?', 'Is every board joined? Are the connectors far enough from the edge? Does no screw head show on a visible side?')
    : L('Ar laminuoti visi matomi kraštai? Galiniai ir vidiniai kraštai paprastai nelaminuojami. Mėlyna — korpuso kraštas, oranžinė — pagal fasadą.', 'Are all visible edges banded? Back and inner edges usually are not. Blue is the carcass edge, orange is as the fronts.');
  var st = !need ? L('Patvirtinta', 'Confirmed') : was ? L('Pakeista po patvirtinimo — pažiūrėkite dar kartą', 'Changed since it was confirmed — look again') : seen ? L('Peržiūrėta — galite patvirtinti', 'Looked at — you can confirm') : L('Dar neperžiūrėta', 'Not looked at yet');
  return '<div class="nvx-rv ' + (need ? 'todo' : 'ok') + (on ? ' on' : '') + '" id="nvt-cf-' + (jc ? 'jc' : 'ec') + '">' +
    '<div class="nvx-rv-h"><span class="nvt-cf-ic" aria-hidden="true">' + (need ? '?' : '✓') + '</span><div class="nvt-cf-tx"><b>' + title + '</b><small>' + what + '</small><span class="nvt-cf-st">' + st + '</span></div>' +
    '<button type="button" class="nv-btn sm' + (on ? ' on' : '') + '" data-nv="rvLook" data-v="' + key + '" aria-pressed="' + on + '">' + (on ? L('Rodoma modelyje ✓', 'Shown in the model ✓') : L('Rodyti modelyje', 'Show in the model')) + '</button></div>' +
    '<details class="nvx-why"><summary>' + L('Ką tikrinti?', 'What to check?') + '</summary><p>' + why + '</p></details>' +
    (need ? '<div class="nvx-rv-ok"><button type="button" class="nv-btn' + (seen ? ' pri' : '') + '" data-nv="rvOk" data-v="' + key + '"' + (seen ? '' : ' disabled') + '>✓ ' + L('Peržiūrėjau ir tvirtinu', 'I looked and confirm') + '</button>' +
      (seen ? '' : '<small>' + L('Pirmiausia pažiūrėkite modelyje.', 'Look in the model first.') + '</small>') + '</div>' : '') +
    '<button type="button" class="nvx-rv-edit" data-nv="topic" data-v="' + key + '">' + (jc ? L('Keisti jungtis', 'Change the joints') : L('Keisti kraštus', 'Change the edges')) + ' →</button></div>';
}
NVA.rvGo = function (el, v) {   // from a list (the picture's notes, Patikra, Gamyba): to that cabinet's Peržiūra, showing it
  var k = el ? el.getAttribute('data-nvk-cab') || el.getAttribute('data-i') : null; k = k == null ? S.sel : +k; if (!(k >= 0)) k = S.sel;
  nvGo({ tab: 'cab', sel: k, topic: 'review' }); var c = S.proj.cabinets[k]; if (!c) return;
  NV.rvLook = v; NV.rvSeen[nvxRvKey(c, v)] = 1; NV.view = '3d';
};
NVA.rvLook = function (el, v) {
  var c = cur(); if (!c) return false;
  NV.rvLook = NV.rvLook === v ? null : v;
  if (NV.rvLook) { NV.rvSeen[nvxRvKey(c, v)] = 1; NV.view = '3d'; }
};
NVA.rvOk = function (el, v) {
  var c = cur(), inf = S._info && S._info[S.sel]; if (!c || !inf || !inf.r) return false;
  if (v === 'joints') c.jointsOk = jcSig(inf.r); else c.edgesOk = ecSig(inf.r);
  if (NV.rvLook === v) NV.rvLook = null;
  save(); toast(v === 'joints' ? L('Sujungimai patvirtinti ✓', 'Joints confirmed ✓') : L('Kraštai patvirtinti ✓', 'Edges confirmed ✓'));
};
var nvxCab0 = NVSTAGE.cab;
NVSTAGE.cab = function (info) { if (NV.topic !== 'review') NV.rvLook = null; return nvxCab0(info); };   // the model shows them only while Peržiūra is open

/* ================================================================= the first cabinet: a checklist of the road, gone after the first one */
NV.tSeen = NV.tSeen || {};
var NVX_ROAD = ['size', 'inside', 'body', 'mats', 'review'];
function nvxFirst(c) {
  var done = false; try { done = localStorage.getItem('nvx.firstDone') === '1'; } catch (e) {}
  if (!S.proj || S.proj.cabinets.length !== 1 || c.kind || NV.firstOff || (done && NV.firstNow !== c.id)) return '';
  var ts = nvTopicsFor(c).map(function (x) { return x.key; }), road = NVX_ROAD.filter(function (k) { return ts.indexOf(k) >= 0; });
  var seen = NV.tSeen[c.id] = NV.tSeen[c.id] || {}; seen[NV.topic] = 1;
  var n = road.filter(function (k) { return seen[k]; }).length;   // the step open now counts: the first step reads "1 iš 5"
  var open = nvIssuesFor(S.sel).some(function (x) { return x.sev === 'error' || x.sev === 'todo'; });
  var ready = seen.review && !open;
  if (ready && NV.topic === 'review') { if (!done) { NV.firstNow = c.id; try { localStorage.setItem('nvx.firstDone', '1'); } catch (e) {} } return ''; }   // Peržiūra says it itself
  if (ready && !done) { NV.firstNow = c.id; try { localStorage.setItem('nvx.firstDone', '1'); } catch (e) {} }
  var lab = function (k) { var x = nvTopicsFor(c).filter(function (y) { return y.key === k; })[0]; return x ? x.label() : k; };
  return '<div class="nvx-first' + (ready ? ' done' : '') + '" role="status"><button type="button" class="nvx-first-x" data-nv="nvxFirstOff" aria-label="' + esc(L('Slėpti', 'Hide')) + '">✕</button>' +
    '<b>' + (ready ? L('Pirmoji spintelė paruošta ✓', 'The first cabinet is ready ✓') : L('Pirmoji spintelė', 'The first cabinet') + ' · ' + Math.min(Math.max(n, 1), road.length) + ' ' + L('iš', 'of') + ' ' + road.length) + '</b>' +
    (ready ? '<small>' + L('Kitas spinteles pridėkite kairėje, arba eikite į Patikrą.', 'Add more cabinets on the left, or go to the Check.') + '</small>' :
      '<ol class="nvx-first-s">' + road.map(function (k) { return '<li class="' + (k === NV.topic ? 'on' : seen[k] ? 'ok' : '') + '"><button type="button" data-nv="topic" data-v="' + k + '">' + (seen[k] && k !== NV.topic ? '✓ ' : '') + esc(lab(k)) + '</button></li>'; }).join('') + '</ol>') +
    '<span class="nvx-first-bar"><i style="width:' + Math.round((ready ? 1 : n / road.length) * 100) + '%"></i></span></div>';
}
NVA.nvxFirstOff = function () { NV.firstOff = true; try { localStorage.setItem('nvx.firstDone', '1'); } catch (e) {} };

/* ================================================================= materials chosen with the project
   The new-project card asks for the carcass and front boards and both edge bands, filled in from the project edited last
   in this browser. They are kept with the project (S.proj.nvMats); the first cabinet takes them (20-home.js nvhCarryMats),
   later cabinets take the previous cabinet's (live newCabinet). "Taikyti visoms" in Medžiagos changes them in one place. */
var NVX_PM = [['carc', 'mat', ['Korpusas', 'Carcass']], ['facade', 'mat', ['Fasadai', 'Fronts']], ['eC', 'edge', ['Korpuso kraštas', 'Carcass edge']], ['eF', 'edge', ['Fasado kraštas', 'Front edge']]];
function nvxPmGuess() {
  var c = { mat: {}, edge: {} }, keep = S.proj; S.proj = S.proj || { id: null, cabinets: [] };
  try { var pm = S.proj.nvMats; S.proj.nvMats = null; nvhCarryMats(c); S.proj.nvMats = pm; } catch (e) {} S.proj = keep;
  return { carc: c.mat.carc || '', facade: c.mat.facade || '', eC: c.edge.carc || '', eF: c.edge.facade || '' };
}
function nvxPmHtml() {
  if (!S.npMats) S.npMats = nvxPmGuess();
  var m = S.npMats, any = m.carc || m.facade;
  return '<fieldset class="nvx-pm"><legend>' + L('Medžiagos šiam projektui', 'Materials for this project') + '</legend>' +
    '<p class="nvh-sub">' + (any ? L('Užpildyta pagal paskutinį projektą. Visos spintelės paveldės; bet kuriai galėsite pakeisti.', 'Filled in from the last project. Every cabinet takes them; any one can be changed.')
      : L('Neprivaloma — galėsite įrašyti ir vėliau, skiltyje Medžiagos.', 'Optional — you can also fill them in later, under Materials.')) + '</p>' +
    '<div class="nvx-pm-g">' + NVX_PM.map(function (f) {
      return '<label class="nvh-field" for="np-m-' + f[0] + '"><span>' + L(f[2][0], f[2][1]) + '</span><input id="np-m-' + f[0] + '" data-npm="' + f[0] + '" type="text" autocomplete="off" spellcheck="false" list="nvx-dl-' + f[1] + '" value="' + esc(m[f[0]] || '') + '" placeholder="' + esc(f[1] === 'mat' ? L('pvz. Egger W1000 ST9 18', 'e.g. Egger W1000 ST9 18') : L('pvz. ABS 0.8 W1000', 'e.g. ABS 0.8 W1000')) + '"></label>';
    }).join('') + '</div><datalist id="nvx-dl-mat">' + listOpts('mat') + '</datalist><datalist id="nvx-dl-edge">' + listOpts('edge') + '</datalist></fieldset>';
}
var nvxNewHtml0 = nvhNewHtml;
nvhNewHtml = function (all) {
  var h = nvxNewHtml0(all), at = h.indexOf('<button type="button" class="nv-btn pri lg nvh-create"');
  return at < 0 ? h : h.slice(0, at) + nvxPmHtml() + h.slice(at);
};
app.addEventListener('input', function (e) { var k = e.target && e.target.getAttribute && e.target.getAttribute('data-npm'); if (k) { S.npMats = S.npMats || {}; S.npMats[k] = e.target.value.trim(); } });
document.addEventListener('click', function (e) {   // before the live 'pcreate': the materials go with the new project
  var b = e.target && e.target.closest ? e.target.closest('[data-act="pcreate"]') : null; if (!b || !S.home) return;
  var nm = ((document.getElementById('np-name') || {}).value || '').trim(); if (!nm) return;
  NV.pendMats = S.npMats ? { m: clone(S.npMats), ids: lib().map(function (r) { return r.id; }).concat(S.proj ? [S.proj.id] : []) } : null;
}, true);
NVAFTER.push(function () {   // only the project that click made: not one there before it (the question about unsaved changes may hold the click back; cancelled, it clears them — 15-file.js)
  var pm = NV.pendMats; if (!pm || S.home || !S.proj || pm.ids.indexOf(S.proj.id) >= 0) return;
  NV.pendMats = null; S.npMats = null;
  if (!S.proj.cabinets.length && !S.proj.nvMats) { S.proj.nvMats = pm.m; save(); clearTimeout(libTimer); libSave(); NV.hist.id = null; nvHistBase(); }   // part of creating it: into the list too (15-file.js — no dot on a project just made), and no step to undo
});

/* Medžiagos: this cabinet's boards made the project's, for every cabinet at once */
var nvxMats0 = nvtMats;
nvtMats = function (c) {
  var h = nvxMats0(c), n = S.proj.cabinets.length, m = c.mat || {}, e = c.edge || {}, pm = S.proj.nvMats || {};
  if (c.kind === 'panel' || c.dishwasher) return h;
  var mine = { carc: m.carc || '', facade: m.facade || '', eC: e.carc || '', eF: e.facade || '' };
  var isProj = NVX_PM.every(function (f) { return (pm[f[0]] || '') === mine[f[0]]; });
  var others = S.proj.cabinets.filter(function (k) { return k !== c && !k.dishwasher && k.kind !== 'panel'; });
  var diff = others.filter(function (k) { var km = k.mat || {}, ke = k.edge || {}; return (km.carc || '') !== mine.carc || (km.facade || '') !== mine.facade || (ke.carc || '') !== mine.eC || (ke.facade || '') !== mine.eF; }).length;
  var txt = isProj && !diff ? (n > 1 ? L('✓ Visos spintelės — projekto medžiagos.', '✓ Every cabinet uses the project materials.') : L('✓ Tai projekto medžiagos — kitos spintelės jas paveldės.', '✓ These are the project materials — the next cabinets take them.'))
    : isProj ? L('Tai projekto medžiagos. ' + diff + ' ' + nvkPl(diff, 'spintelė turi', 'spintelės turi', 'spintelių turi') + ' kitas.', 'These are the project materials. ' + diff + ' other cabinet(s) differ.')
    : L('Ši spintelė turi savo medžiagas, kitokias nei projekto.', 'This cabinet has its own materials, not the project\'s.');
  var btn = (!isProj || diff) ? '<button type="button" class="nv-btn sm" data-nv="nvxPmAll">' + (others.length ? L('Taikyti visoms spintelėms', 'Use for every cabinet') : L('Padaryti projekto medžiagomis', 'Make them the project materials')) + '</button>' : '';
  var grp = '<section class="nv-grp nvx-pmt"><h4>' + L('Visam projektui', 'For the whole project') + '</h4><p class="nv-hint">' + txt + '</p>' + btn + '</section>';
  var at = h.indexOf('<section class="nv-grp">'); return at < 0 ? h : h.slice(0, at) + grp + h.slice(at);
};
NVA.nvxPmAll = function () {
  var c = cur(); if (!c) return false; var m = c.mat || {}, e = c.edge || {}, n = 0;
  S.proj.nvMats = { carc: m.carc || '', facade: m.facade || '', eC: e.carc || '', eF: e.facade || '' };
  S.proj.cabinets.forEach(function (k) {
    if (k === c || k.dishwasher || k.kind === 'panel') return;
    k.mat = k.mat || {}; k.edge = k.edge || {}; k.mat.carc = m.carc || ''; k.mat.facade = m.facade || ''; k.edge.carc = e.carc || ''; k.edge.facade = e.facade || ''; n++;
  });
  save(); toast(n ? L('Medžiagos pritaikytos ' + n + ' ' + nvkPl(n, 'spintelei', 'spintelėms', 'spintelių'), 'Materials used on ' + n + ' more cabinet(s)') : L('Įsiminta kaip projekto medžiagos', 'Kept as the project materials'));
};

/* ================================================================= the picker: "the same as last time" first */
NVA.nvxLast = function (el, v, i) { return NVA.nvhPreset(el, v, +el.getAttribute('data-i')); };
var nvxPicker0 = nvPicker;
nvPicker = function () {
  var h = nvxPicker0(), k = null, i = -1; try { k = localStorage.getItem('nvx.lastPre'); } catch (e) {}
  if (k) PRESETS.some(function (p, j) { if (p.k === k) { i = j; return true; } return false; });
  if (i < 0) return h;
  var btn = '<div class="nvx-last"><button type="button" class="nv-btn" data-nv="nvxLast" data-i="' + i + '">↺ ' + L('Kaip praeitą kartą', 'Same as last time') + ': <b>' + esc(t(k)) + '</b></button></div>';
  var at = h.indexOf('<div class="nvh-groups">'); return at < 0 ? h : h.slice(0, at) + btn + h.slice(at);
};
