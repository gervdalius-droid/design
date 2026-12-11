/* 68-kainynas.js — the shared price list (/hub/shared/kainynas.js) and its search (/hub/shared/matpick.js) in the cabinet builder.
   The price list is thousands of rows: it is kept once in this browser and every material, edge and worktop field searches it —
   type "egger h1180 18" or "termopalas 3028" and pick. What is picked joins this builder's lists with its price:
     PR.mat     board €/m² (a sheet price over the sheet's area), worktop €/m² (a running-metre price over its depth)
     PR.edgeMat edge banding €/m
     settings.materials / settings.edges / settings.worktops (the lists), settings.boards[name] = sheet size + grain (nesting)
   "⤓ Importuoti kainyną" (admin pricing card) refreshes the prices of what the lists already have, and PR.hw (hardware, net).
   A name typed that is in neither the price list nor the prices is marked: its price would be the default one. */
function knKeyIn(obj, name) {   // the key this name already has in obj / list, else the name
  var k = window.Kainynas ? Kainynas.key(name) : String(name).toLowerCase(), list = Array.isArray(obj) ? obj : Object.keys(obj || {});
  for (var i = 0; i < list.length; i++) if ((window.Kainynas ? Kainynas.key(list[i]) : String(list[i]).toLowerCase()) === k) return list[i];
  return name;
}
function knExists(it) {
  var K = window.Kainynas; if (!K) return null;
  var has = function (list) { return list.some(function (x) { return K.key(x) === K.key(it.name); }); };
  if (it.kind === 'hw') return has(Object.keys(PR.hw || {}));
  if (it.type === 'edge') return has(Object.keys(PR.edgeMat || {}).concat(S.settings.edges || []));
  if (it.type === 'top') return has(Object.keys(PR.mat || {}).concat(S.settings.worktops || []));
  return has(Object.keys(PR.mat || {}).concat(S.settings.materials || []));
}
function knPrice(it) {   // a price-list row → which price table, and the net price there (null: no price for it here)
  var M = window.MatPick; if (!M || !it) return null;
  if (it.kind === 'hw') return { t:'hw', p:it.net };
  if (it.type === 'edge') return it.unit === 'm' ? { t:'edgeMat', p:M.perM(it), list:'edges' } : null;
  var a = M.m2(it); if (a == null) return null;
  return { t:'mat', p:Math.round(a * 100) / 100, list:it.type === 'top' ? 'worktops' : 'materials' };
}
function knTake(it, name) {   // a picked (or imported) row into the lists and prices; the name kept as this builder spells it
  var pr = knPrice(it); if (!pr) return false;
  if (pr.t === 'hw') { PR.hw[knKeyIn(PR.hw, name)] = pr.p; return true; }
  var l = S.settings[pr.list] = S.settings[pr.list] || [], have = knKeyIn(l, name);
  if (l.indexOf(have) < 0) l.push(name);
  if (pr.p != null && isFinite(pr.p)) PR[pr.t][knKeyIn(PR[pr.t], have)] = pr.p;
  if (pr.list === 'materials' && (it.L > 0 && it.W > 0 || it.grain != null)) {
    var bs = S.settings.boards = S.settings.boards || {}, bk = knKeyIn(bs, have), bo = bs[bk] = bs[bk] || {};
    if (it.L > 0 && it.W > 0) { bo.W = Math.max(it.L, it.W); bo.H = Math.min(it.L, it.W); }
    if (it.grain != null) bo.grain = !!it.grain;
  }
  return true;
}
function knApply(cat) {   // the import: what this builder already knows takes the new prices; the rest is found by searching
  var updated = 0, skipped = 0, added = 0, K = window.Kainynas;
  var known = {}; [Object.keys(PR.mat || {}), Object.keys(PR.edgeMat || {}), S.settings.materials || [], S.settings.edges || [], S.settings.worktops || []].forEach(function (l) { l.forEach(function (n) { known[K.key(n)] = n; }); });
  cat.materials.forEach(function (it) {
    var n = known[K.key(it.name)]; if (n == null) return;
    var pr = knPrice(it);
    if (!pr || pr.p == null) { skipped++; return; }
    var key = pr.t === 'edgeMat' ? PR.edgeMat : PR.mat; key[knKeyIn(key, n)] = pr.p; updated++;
    if (pr.list === 'materials') knTake(it, n);
  });
  cat.hardware.forEach(function (it) {
    var k = knKeyIn(PR.hw, it.name), was = PR.hw[k] != null;
    PR.hw[k] = it.net; if (was) updated++; else added++;
  });
  prSave(); store('dbKurejas.settings', S.settings);
  render();
  var rest = cat.materials.length - updated - skipped;
  return { added:added, updated:updated, skipped:skipped,
    note:(S.lang === 'lt' ? 'Žinomų medžiagų kainos atnaujintos. Kitos ' + rest + ' į sąrašus nekeliamos — rašykite medžiagos, briaunos ar stalviršio lauke ir pasirinkite.' : 'Prices of the known materials updated. The other ' + rest + ' are not added to the lists — type in a material, edge or worktop field and pick.') +
      (skipped ? (S.lang === 'lt' ? ' ' + skipped + ' eil. praleista (vnt kaina medžiagai ar briauna ne už m).' : ' ' + skipped + ' rows skipped (a per-piece material, or an edge not per metre).') : '') };
}
function knOpen() {
  if (!window.Kainynas) { toast(S.lang === 'lt' ? 'Kainyno forma neįkelta — patikrinkite internetą' : 'The price-list form did not load — check the connection', true); return; }
  if (!S.admin) { toast(S.lang === 'lt' ? 'Atrakinkite administratoriaus režimą' : 'Unlock admin mode first', true); return; }
  Kainynas.open({ app:'builder', lang:S.lang === 'en' ? 'en' : 'lt', uses:{ mat:true, hw:true },
    where:S.lang === 'lt' ? 'Spintelių kūrėjas — medžiagų, briaunų, stalviršių ir furnitūros kainos, sąrašai ir lakštų dydžiai' : 'Cabinet builder — material, edge, worktop and hardware prices, the lists and sheet sizes',
    exists:knExists, apply:knApply });
}
document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-kn]'); if (b) { e.preventDefault(); knOpen(); } });

/* ---------------------------------------------------------------- the search under every material / edge / worktop field */
var KN_KIND = { 'dl-mat':'mat', 'dl-edge':'edge', 'dl-wt':'wt' };
function knKindOf(el) { return KN_KIND[el.getAttribute('list') || el.getAttribute('data-mp-list') || ''] || null; }
function knFits(kind, it) {
  if (it.kind !== 'mat') return false;
  if (kind === 'edge') return it.type === 'edge';
  if (kind === 'wt') return it.type === 'top' || it.unit === 'm' && it.W >= 100 && it.type !== 'edge';
  return (it.type === 'board' || it.type === 'other') && (it.unit === 'm2' || it.unit === 'sheet');
}
function knKnown(kind, name) {   // a price for this name: the price list or the builder's own prices
  if (!name) return true;
  var M = window.MatPick, it = M && M.find({ name:name });
  if (it && knFits(kind, it)) return true;
  var tbl = kind === 'edge' ? PR.edgeMat : PR.mat;
  return Object.keys(tbl || {}).some(function (k) { return Kainynas.key(k) === Kainynas.key(name); });
}
function knMark() {   // a name with no price anywhere gets an orange edge and says why
  if (!window.MatPick || !window.Kainynas || !MatPick.info().count) return;
  Array.prototype.forEach.call(document.querySelectorAll('input[list^="dl-"],input[data-mp-list]'), function (el) {
    var k = knKindOf(el); if (!k) return;
    var bad = !knKnown(k, el.value.trim());
    el.classList.toggle('kn-unk', bad);
    if (bad) el.title = S.lang === 'lt' ? 'Šios medžiagos nėra kainyne — kaina bus numatytoji' : 'Not in the price list — the default price is used'; else if (el.title) el.removeAttribute('title');
  });
}
function knSetup() {   // matpick.js loads after this page's own script
  if (!window.MatPick || knSetup.done) return; knSetup.done = true;
  MatPick.bind(function (el) { return !!knKindOf(el); }, function (el) {
    var kind = knKindOf(el), lt = S.lang !== 'en';
    var own = ((kind === 'mat' ? S.settings.materials : kind === 'wt' ? S.settings.worktops : S.settings.edges) || []).concat(Object.keys((typeof nvxUsed === 'function' && nvxUsed()[kind]) || {}));   // + what was used in the projects of this browser (70-firstrun.js)
    var tbl = kind === 'edge' ? PR.edgeMat : PR.mat, cat = {};
    MatPick.items().forEach(function (it) { if (knFits(kind, it)) cat[Kainynas.key(it.name)] = 1; });
    var mine = {}; own.forEach(function (n) { if (n && !cat[Kainynas.key(n)]) mine[n] = 1; });   // the builder's own names that the price list does not have
    return { lang:S.lang, price:!!S.admin, free:true,
      freeNote:lt ? 'Kainos nėra — bus skaičiuojama numatytoji (Kainos › numatytosios)' : 'No price — the default price is used (Prices › defaults)',
      filter:function (it) { return knFits(kind, it); },
      local:function () { return Object.keys(mine).sort().map(function (n) { var p = tbl && tbl[n]; return { label:n, sub:lt ? 'savo sąraše' : 'own list', badge:lt ? 'savo' : 'own', price:S.admin && p != null ? eur(p) + ' €<small> /' + (kind === 'edge' ? 'm' : 'm²') + '</small>' : '' }; }); },
      onPick:function (sel, input) {
        var name = sel.item ? sel.item.name : sel.local ? sel.local.label : sel.text;
        if (sel.item) { knTake(sel.item, sel.item.name); prSave(); store('dbKurejas.settings', S.settings); }
        if (name == null) return;
        input.value = name;
        input.dispatchEvent(new Event('input', { bubbles:true }));
        input.dispatchEvent(new Event('change', { bubbles:true }));
        setTimeout(knMark, 0);
      } };
  });
  MatPick.onChange(function () { setTimeout(knMark, 0); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', knSetup); else setTimeout(knSetup, 0);
/* a material written and committed (Enter, a pick): its list of names closes — it stayed open over the fields under it until the
   field lost its focus, and a click meant for the field below picked a name instead */
var knShutAt = 0;   // the page draws itself again after the change and gives the field its focus back, which opens the list again: shut once more after that
app.addEventListener('change', function (e) { var el = e.target; if (window.MatPick && el && el.tagName === 'INPUT' && knKindOf(el)) { knShutAt = Date.now(); try { MatPick.close(); } catch (er) {} } });
(function () {   // after every drawing of the page: mark the unknown names
  if (typeof render !== 'function') return;
  var r0 = render;
  render = function () { var x = r0.apply(this, arguments); try { knMark(); } catch (e) {}
    if (Date.now() - knShutAt < 800) setTimeout(function () { try { if (window.MatPick) MatPick.close(); } catch (e) {} }, 0);
    return x; };
})();
