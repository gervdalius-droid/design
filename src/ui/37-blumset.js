/* 37-blumset.js — Settings → the Blum rules taken from Blum E-SERVICES (configurator) and Blum's catalogue (docs/BLUM_RULES.md),
   every number editable: TANDEMBOX, LEGRABOX, MERIVOBOX front fixing, TANDEM / MOVENTO screw rows, inner drawers, hinges, AVENTOS.
   Kept in S.settings.rules.blum (strings as typed); applyRules() pushes them into the engine (E.R). The defaults are the
   engine's own (blum_patches.py), read once here before anything changes them. */
var BLUM_SET = (function () {
  var R = E.R, rn = R.runner || {}, lst = function (a) { return (a || []).join(', '); };
  var byTxt = function (o) { return Object.keys(o || {}).map(function (k) { return k + ': ' + lst(o[k]); }).join('; '); };
  var kvTxt = function (o) { return Object.keys(o || {}).map(function (k) { return k + ': ' + o[k]; }).join('; '); };
  var rows = function (sd) { return (sd || []).map(function (r) { return r[0] + ': ' + lst(r[1]); }).join('; '); };
  var lfTxt = function (lf) { return (lf || []).map(function (q) { return q[0] + '-' + q[1] + ' ' + q[2]; }).join('; '); };
  var T = rn['BLUM TANDEMBOX'] || {}, G = rn['BLUM LEGRABOX'] || {}, F = R.ffix || {}, X = R.lgx || {}, I = R.inner || { types:{} }, LF = R.lift || {};
  var hk = LF['BLUM AVENTOS HK top'] || {}, hl = LF['BLUM AVENTOS HL top'] || {}, hf = LF['BLUM AVENTOS HF top'] || {};
  return {
    tbxMarks:lst(T.marks), tbxPerLen:T.perLen || '', tbxDx:(F['BLUM TANDEMBOX'] || {}).dx, tbxYs:lst((F['BLUM TANDEMBOX'] || {}).ys), tbxGal:lst((F['BLUM TANDEMBOX'] || {}).gal),
    tbxBackD:lst(((R.tbox || {}).backHoles || {}).D),
    lgxMarks:lst(G.marks), lgxPerLen:G.perLen || '', lgxUp:G.up, lgxDx:(F['BLUM LEGRABOX'] || {}).dx, lgxYs:byTxt((F['BLUM LEGRABOX'] || {}).by),
    lgxDed:X.ded, lgxBackDed:X.backDed, lgxShorter:X.shorter, lgxBackH:kvTxt(X.backH), lgxSpace:kvTxt(X.space), lgxBackHoles:byTxt(X.backHoles),
    mvDx:(F['BLUM MERIVOBOX'] || {}).dx, mvYs:lst((F['BLUM MERIVOBOX'] || {}).ys),
    tdmMarks:lst((rn['BLUM TANDEM'] || {}).marks), tdmPerLen:(rn['BLUM TANDEM'] || {}).perLen || '',
    movMarks:lst((rn['BLUM MOVENTO'] || {}).marks), movPerLen:(rn['BLUM MOVENTO'] || {}).perLen || '', movUp:(rn['BLUM MOVENTO'] || {}).up,
    inM:(I.types.M || {}).space, inC:(I.types.C || {}).space, inD:(I.types.D || {}).space, inTop:I.top,
    autoTB:true,
    hkSide:rows(hk.side), hkFf:hk.ff, hkFx:hk.fx, hkLf:lfTxt(hk.lf), hlSide:rows(hl.side), hlFf:hl.ff, hlFx:hl.fx, hfLf:lfTxt(hf.lf)
  };
})();
/* the settings as saved (the live app rebuilds S.settings.rules from its own keys and drops ours: read them back) */
(function () {
  var saved = null; try { saved = ((JSON.parse(localStorage.getItem('dbKurejas.settings') || 'null') || {}).rules || {}).blum; } catch (e) {}
  S.settings.rules.blum = Object.assign({}, BLUM_SET, saved || {});
})();
function bsNums(v) { return String(v == null ? '' : v).split(/[^\d.]+/).map(num).filter(function (x) { return x > 0; }); }
function bsBy(v) { var o = {}; String(v || '').split(';').forEach(function (p) { var m = p.split(':'); if (m.length < 2) return; var k = m[0].trim(), a = bsNums(m.slice(1).join(':')); if (k && a.length) o[k] = a; }); return o; }
function bsKv(v) { var o = {}; String(v || '').split(';').forEach(function (p) { var m = p.split(':'); if (m.length < 2) return; var k = m[0].trim(), x = num(m[1]); if (k && x > 0) o[k] = x; }); return o; }
function bsRows(v) { return String(v || '').split(';').map(function (p) { var m = p.split(':'); if (m.length < 2) return null; var d = num(m[0]), a = bsNums(m[1]); return d > 0 && a.length ? [d, a] : null; }).filter(Boolean); }
function bsLf(v) { return String(v || '').split(';').map(function (p) { var m = p.trim().match(/^(\d+)\s*[-–]\s*(\d+)\s+(\S+)/); return m ? [+m[1], +m[2], m[3]] : null; }).filter(Boolean); }
function blumApply() {
  var b = Object.assign({}, BLUM_SET, (S.settings.rules || {}).blum || {}), D = BLUM_SET;
  var n = function (k) { var v = num(b[k]); return v > 0 || (v === 0 && String(b[k]).trim() !== '') ? v : num(D[k]); };
  var arr = function (k) { var a = bsNums(b[k]); return a.length ? a : bsNums(D[k]); };
  var by = function (k) { var o = bsBy(b[k]); return Object.keys(o).length ? o : bsBy(D[k]); };
  var kv = function (k) { var o = bsKv(b[k]); return Object.keys(o).length ? o : bsKv(D[k]); };
  var R = E.R;
  E.setRules({ runner:{
    'BLUM TANDEMBOX':{ marks:arr('tbxMarks'), perLen:String(b.tbxPerLen || '') },
    'BLUM LEGRABOX':{ marks:arr('lgxMarks'), perLen:String(b.lgxPerLen || ''), up:n('lgxUp') },
    'BLUM TANDEM':{ marks:arr('tdmMarks'), perLen:String(b.tdmPerLen || '') },
    'BLUM MOVENTO':{ marks:arr('movMarks'), perLen:String(b.movPerLen || ''), up:n('movUp') } } });
  ['BLUM TANDEMBOX', 'BLUM LEGRABOX', 'BLUM TANDEM', 'BLUM MOVENTO'].forEach(function (k) { if (R.runner[k] && !String(R.runner[k].perLen || '').trim()) R.runner[k].perLen = ''; });
  if (R.ffix) {
    R.ffix['BLUM TANDEMBOX'].dx = n('tbxDx'); R.ffix['BLUM TANDEMBOX'].ys = arr('tbxYs'); R.ffix['BLUM TANDEMBOX'].gal = bsNums(b.tbxGal);
    R.ffix['BLUM LEGRABOX'].dx = n('lgxDx'); R.ffix['BLUM LEGRABOX'].by = by('lgxYs');
    R.ffix['BLUM MERIVOBOX'].dx = n('mvDx'); R.ffix['BLUM MERIVOBOX'].ys = arr('mvYs');
  }
  if (R.tbox) R.tbox.backHoles = { D:bsNums(b.tbxBackD) };
  if (R.lgx) { R.lgx.ded = n('lgxDed'); R.lgx.backDed = n('lgxBackDed'); R.lgx.shorter = n('lgxShorter'); R.lgx.backH = kv('lgxBackH'); R.lgx.space = kv('lgxSpace'); R.lgx.backHoles = by('lgxBackHoles'); }
  if (R.inner && R.inner.types) { ['M', 'C', 'D'].forEach(function (k) { if (R.inner.types[k]) R.inner.types[k].space = n('in' + k); }); R.inner.top = n('inTop'); }
  if (R.hinge) R.hinge.autoTB = b.autoTB !== false;
  var L = R.lift || {}, hk = L['BLUM AVENTOS HK top'], hl = L['BLUM AVENTOS HL top'], hf = L['BLUM AVENTOS HF top'];
  var rw = function (k) { var r = bsRows(b[k]); return r.length ? r : bsRows(D[k]); }, lf = function (k) { var r = bsLf(b[k]); return r.length ? r : bsLf(D[k]); };
  if (hk) { hk.side = rw('hkSide'); hk.ff = n('hkFf'); hk.fx = n('hkFx'); hk.lf = lf('hkLf'); }
  if (hl) { hl.side = rw('hlSide'); hl.ff = n('hlFf'); hl.fx = n('hlFx'); }
  if (hf) hf.lf = lf('hfLf');
}
applyRules = (function (orig) { return function () { orig.apply(this, arguments); blumApply(); }; })(applyRules);
blumApply();
/* Settings: one card per family, the inputs bound to s.rules.blum.* (stored and applied by the live settings binding) */
function bsCard(title, note, fields) {
  var bs = S.settings.rules.blum || {};
  var f = function (q) { var k = q[0], id = 'f-s-blum-' + k, v = bs[k] == null ? '' : bs[k], wide = q[2] === 'txt';
    return '<label for="' + id + '">' + q[1] + '</label>' + (wide
      ? '<input id="' + id + '" type="text" data-bind="s.rules.blum.' + k + '" value="' + esc(v) + '" placeholder="' + esc(BLUM_SET[k] == null ? '' : BLUM_SET[k]) + '" style="width:100%">'
      : '<span class="row" style="gap:5px;align-items:center"><input id="' + id + '" type="text" inputmode="decimal" data-bind="s.rules.blum.' + k + '" value="' + esc(v) + '" style="width:80px"><span class="unit">mm</span></span>'); };
  return '<div class="card"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0;font:600 19px var(--f-display)">' + title + '</h3><span class="badge">Blum E-SERVICES</span></div>' +
    '<p class="note" style="margin:4px 0 10px">' + note + '</p><div class="kv">' + fields.map(f).join('') + '</div></div>';
}
function bsCards() {
  var lt = S.lang !== 'en', Lx = function (a, b2) { return lt ? a : b2; };
  var bs = S.settings.rules.blum || {};
  return bsCard('Blum TANDEMBOX', Lx('Profilio varžtai nuo korpuso priekio (žymės Ø5 × 2), fasado tvirtinimas Ø10 × 12: x = dx + fasado užlaida virš šono, y = virš dėžės atskaitos linijos (galerija — C / D dėžėms). Galo varžtai — D galui nuo jo viršaus, 9 mm nuo galų.',
      'Profile screws from the cabinet front (marks Ø5 × 2); front fixing Ø10 × 12 at x = dx + the overlay over the side, y above the box reference line (gallery hole for C / D boxes). Back screws for the D back from its top, 9 mm from its ends.'),
      [['tbxMarks', Lx('Profilio varžtai (NL ≥ 500)', 'Profile screws (NL ≥ 500)'), 'txt'], ['tbxPerLen', Lx('Pagal ilgį', 'Per length'), 'txt'],
       ['tbxDx', Lx('Fasado skylė nuo šono (+ užlaida)', 'Front hole from the side (+ overlay)')], ['tbxYs', Lx('Fasado skylės virš atskaitos', 'Front holes above the reference'), 'txt'],
       ['tbxGal', Lx('Galerijos laikiklio skylė', 'Gallery holder hole'), 'txt'], ['tbxBackD', Lx('D galo varžtai nuo viršaus', 'D back screws from its top'), 'txt']]) +
    bsCard('Blum LEGRABOX', Lx('Dugnas LW − atskaita × NL − atskaita, galas LW − atskaita × aukštis (16 mm MDP). Aukščiai, erdvė ir galo varžtai — N / M / K / C / F. Profilio varžtų eilė virš atskaitos linijos.',
      'Base LW − deduction × NL − deduction, back LW − deduction × height (16 mm chipboard). Heights, space and back screws per N / M / K / C / F. The profile screw row above the reference line.'),
      [['lgxMarks', Lx('Profilio varžtai', 'Profile screws'), 'txt'], ['lgxPerLen', Lx('Pagal ilgį', 'Per length'), 'txt'], ['lgxUp', Lx('Varžtų eilė virš atskaitos', 'Screw row above the reference')],
       ['lgxDed', Lx('Dugnas = LW −', 'Base = LW −')], ['lgxShorter', Lx('Dugnas = NL −', 'Base = NL −')], ['lgxBackDed', Lx('Galas = LW −', 'Back = LW −')],
       ['lgxBackH', Lx('Galo aukštis', 'Back height'), 'txt'], ['lgxSpace', Lx('Reikalinga erdvė', 'Space needed'), 'txt'], ['lgxBackHoles', Lx('Galo varžtai virš dugno', 'Back screws above the base'), 'txt'],
       ['lgxDx', Lx('Fasado skylė nuo šono (+ užlaida)', 'Front hole from the side (+ overlay)')], ['lgxYs', Lx('Fasado skylės virš atskaitos', 'Front holes above the reference'), 'txt']]) +
    bsCard(Lx('Blum MERIVOBOX — fasadas', 'Blum MERIVOBOX — front'), Lx('INSERTA Ø10 × 12: x = dx + užlaida virš šono, y virš atskaitos linijos. Profilio varžtai ir dėžė — kortelėje „Blum MERIVOBOX“.', 'INSERTA Ø10 × 12: x = dx + the overlay over the side, y above the reference line. Profile screws and the box — in the “Blum MERIVOBOX” card.'),
      [['mvDx', Lx('Fasado skylė nuo šono (+ užlaida)', 'Front hole from the side (+ overlay)')], ['mvYs', Lx('Fasado skylės virš atskaitos', 'Front holes above the reference'), 'txt']]) +
    bsCard('Blum TANDEM / MOVENTO', Lx('Profilio varžtai nuo korpuso priekio pagal bėgelio ilgį (TANDEM 560H 30 kg, MOVENTO 760H 40 kg).', 'Profile screws from the cabinet front per runner length (TANDEM 560H 30 kg, MOVENTO 760H 40 kg).'),
      [['tdmMarks', Lx('TANDEM varžtai (kitiems ilgiams)', 'TANDEM screws (other lengths)'), 'txt'], ['tdmPerLen', Lx('TANDEM pagal ilgį', 'TANDEM per length'), 'txt'],
       ['movMarks', Lx('MOVENTO varžtai (kitiems ilgiams)', 'MOVENTO screws (other lengths)'), 'txt'], ['movPerLen', Lx('MOVENTO pagal ilgį', 'MOVENTO per length'), 'txt'], ['movUp', Lx('MOVENTO varžtų eilė virš fasado apačios', 'MOVENTO screw row above the front bottom')]]) +
    bsCard(Lx('Vidiniai stalčiai (TANDEMBOX)', 'Inner drawers (TANDEMBOX)'), Lx('Žingsnis tarp profilio varžtų eilių, viršutiniam — dar „viršuje“.', 'Pitch between the profile screw rows; the top one needs “on top” more.'),
      [['inM', 'M'], ['inC', 'C'], ['inD', 'D'], ['inTop', Lx('Viršuje papildomai', 'On top extra')]]) +
    '<div class="card"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0;font:600 19px var(--f-display)">' + Lx('Blum lankstai — užlaida', 'Blum hinges — overlay') + '</h3><span class="badge">Blum E-SERVICES</span></div>' +
      '<p class="note" style="margin:4px 0 10px">' + Lx('Pagal tikrą durų užlaidą: pilna 71B3550 (FA = TB + 11 − MD), pusė 71B3650 (FA = TB + 1,5 − MD), įleistos 71B3750 (FA = TB − 7); TB 3–7, plokštelė MD 0 / 3 / 6 / 9 mm; puodelio centras TB + 17,5 nuo krašto. Išjungus — puodelis pagal „Taisyklės“ kortelę.',
        'By the door\'s real overlay: full 71B3550 (FA = TB + 11 − MD), half 71B3650 (FA = TB + 1.5 − MD), inset 71B3750 (FA = TB − 7); TB 3–7, plate MD 0 / 3 / 6 / 9 mm; cup centre TB + 17.5 from the edge. Off: the cup by the “Rules” card.') + '</p>' +
      chk('s.rules.blum.autoTB', bs.autoTB !== false, Lx('Lankstas ir puodelio vieta pagal užlaidą', 'Hinge and cup position by the overlay')) + '</div>' +
    bsCard('Blum AVENTOS HK top / HL top / HF top', Lx('Šonai: „atstumas žemiau viršaus apačios: skylės nuo priekio; …“. Fasadas: pirmoji laikiklio žymė žemiau viršaus apačios, toliau kas 32 (4), nuo šono krašto dx + užlaida. Mechanizmas pagal LF = KH × fasado svoris: „nuo-iki kodas; …“.',
      'Sides: “distance below the top\'s underside: holes from the front; …”. Front: the first bracket mark below the top\'s underside, then every 32 (4), dx + overlay from the side edge. Mechanism by LF = KH × front weight: “from-to code; …”.'),
      [['hkSide', 'HK top ' + Lx('šonai', 'sides'), 'txt'], ['hkFf', 'HK top ' + Lx('fasado žymė žemiau viršaus', 'front mark below the top')], ['hkFx', 'HK top dx'], ['hkLf', 'HK top LF', 'txt'],
       ['hlSide', 'HL top ' + Lx('šonai', 'sides'), 'txt'], ['hlFf', 'HL top ' + Lx('fasado žymė žemiau viršaus', 'front mark below the top')], ['hlFx', 'HL top dx'], ['hfLf', 'HF top LF', 'txt']]) +
    '<div class="card"><button class="btn" data-nv="blumreset">' + Lx('Atstatyti Blum reikšmes', 'Reset the Blum values') + '</button></div>';
}
viewSet = (function (orig) { return function () {
  var h = orig.apply(this, arguments), at = h.indexOf('data-act="resetrules"'), end = at < 0 ? -1 : h.indexOf('</button></div>', at);
  if (end < 0) return h;   // the rules card is where the Blum cards go (after it)
  end += '</button></div>'.length;
  return h.slice(0, end) + bsCards() + h.slice(end);
}; })(viewSet);
NVA.blumreset = function () { S.settings.rules.blum = Object.assign({}, BLUM_SET); store('dbKurejas.settings', S.settings); applyRules(); };
