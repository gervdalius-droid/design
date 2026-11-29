/* 68-kainynas.js — the shared price-list form (/hub/shared/kainynas.js) in the cabinet builder.
   "⤓ Importuoti kainyną" sits in the admin pricing card (prices are admin-only here) and fills:
     PR.mat     board €/m² (a sheet price over the sheet's area), worktop €/m² (a running-metre price over its depth)
     PR.edgeMat edge banding €/m
     PR.hw      hardware €/unit — always net (less the discount)
   and the lists the cabinets choose from: settings.materials (boards), settings.edges, settings.worktops, with
   settings.boards[name] = sheet size + grain for the nesting preview. Names already here keep their spelling
   (matched without case or Lithuanian letters); new ones are added. Nothing is removed. */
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
function knApply(cat) {
  var added = 0, updated = 0, skipped = 0, lists = false;
  var addTo = function (k, name) { var l = S.settings[k] = S.settings[k] || []; var have = knKeyIn(l, name); if (l.indexOf(have) < 0) { l.push(name); lists = true; } return have; };
  cat.materials.forEach(function (it) {
    var was = knExists(it);
    if (it.type === 'edge') {
      if (it.unit !== 'm') { skipped++; return; }
      var en = addTo('edges', it.name); PR.edgeMat[knKeyIn(PR.edgeMat, en)] = it.net;
    } else if (it.type === 'top') {
      var tn = addTo('worktops', it.name), m2 = it.unit === 'm2' ? it.net : it.unit === 'm' && it.W > 0 ? it.net / (it.W / 1000) : it.unit === 'sheet' ? it.netM2 : null;
      if (m2 == null) { skipped++; return; }
      PR.mat[knKeyIn(PR.mat, tn)] = Math.round(m2 * 100) / 100;
    } else if (it.type === 'board' || it.unit === 'm2' || it.unit === 'sheet') {
      if (it.netM2 == null) { skipped++; return; }
      var bn = addTo('materials', it.name); PR.mat[knKeyIn(PR.mat, bn)] = Math.round(it.netM2 * 100) / 100;
      if (it.L > 0 && it.W > 0 || it.grain != null) {
        var bs = S.settings.boards = S.settings.boards || {}, bk = knKeyIn(bs, bn), bo = bs[bk] = bs[bk] || {};
        if (it.L > 0 && it.W > 0) { bo.W = Math.max(it.L, it.W); bo.H = Math.min(it.L, it.W); }
        if (it.grain != null) bo.grain = !!it.grain;
        lists = true;
      }
    } else { skipped++; return; }
    if (was) updated++; else added++;
  });
  cat.hardware.forEach(function (it) {
    var k = knKeyIn(PR.hw, it.name), was = PR.hw[k] != null;
    PR.hw[k] = it.net; if (was) updated++; else added++;
  });
  prSave();
  if (lists) store('dbKurejas.settings', S.settings);
  render();
  return { added:added, updated:updated, skipped:skipped,
    note:skipped ? (S.lang === 'lt' ? skipped + ' eil. praleista (vnt kaina medžiagai ar briauna ne už m).' : skipped + ' rows skipped (a per-piece material, or an edge not per metre).') : '' };
}
function knOpen() {
  if (!window.Kainynas) { toast(S.lang === 'lt' ? 'Kainyno forma neįkelta — patikrinkite internetą' : 'The price-list form did not load — check the connection', true); return; }
  if (!S.admin) { toast(S.lang === 'lt' ? 'Atrakinkite administratoriaus režimą' : 'Unlock admin mode first', true); return; }
  Kainynas.open({ app:'builder', lang:S.lang === 'en' ? 'en' : 'lt', uses:{ mat:true, hw:true },
    where:S.lang === 'lt' ? 'Spintelių kūrėjas — medžiagų, briaunų, stalviršių ir furnitūros kainos, sąrašai ir lakštų dydžiai' : 'Cabinet builder — material, edge, worktop and hardware prices, the lists and sheet sizes',
    exists:knExists, apply:knApply });
}
document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-kn]'); if (b) { e.preventDefault(); knOpen(); } });
