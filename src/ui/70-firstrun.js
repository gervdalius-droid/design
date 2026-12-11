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
