/* =====================================================================
   75-round.js — a rounded end (Dec 2026; round_patches.py has the engine, the views and the drawings): an open end unit whose top,
   bottom and shelves are a quarter round seen from above, as the customer's kitchen has at the end of a row.
     · two presets: a wall one (330 × 720 × 330 — a full quarter round) and a base one (300 × 820 × 555 — R300 at the front corner,
       as tall as a base cabinet on 100 mm legs: a construction has none); both rounded on the right, open there, fixed shelves
     · the Shape group in a construction's Size topic: square, or the front corner on the left or the right rounded, and its radius.
       Rounding a side switches off the boards the curve would cut (that side and the front) and remembers them: square again, or
       the other side, puts them back
   ===================================================================== */
T.lt.pRoundW = 'Apvali galinė lentyna'; T.en.pRoundW = 'Rounded end shelf';
T.lt.pRoundB = 'Apvali galinė lentyna'; T.en.pRoundB = 'Rounded end shelf';
var NR_PRE = [
  { k: 'pRoundW', type: 'PAKABINAMOS', W: 330, H: 720, D: 330, box: true, secs: [], round: 'R', n: 2, group: 1 },
  { k: 'pRoundB', type: 'PASTATOMOS', W: 300, H: 820, D: 555, box: true, secs: [], round: 'R', n: 2, group: 0 }
];
NR_PRE.forEach(function (p) { PRESETS.push(p); var g = NVH_GROUPS[p.group]; if (g) g.ids.push(PRESETS.length - 1); });
Object.assign(NVH_DESC, {
  pRoundW: ['Rinkinio gale: lentynos ketvirčio apskritimo formos, atviros iš priekio ir šono.', 'At the end of a row: quarter-round shelves, open at the front and the end.'],
  pRoundB: ['Apačioje, rinkinio gale: priekinis kampas apvalus R300, lentynos atviros.', 'Below, at the end of a row: the front corner rounded R300, open shelves.']
});
var nrFromPreset = fromPreset;
fromPreset = function (pr) {
  var c = nrFromPreset(pr); if (!pr || !pr.round || c.kind !== 'box' || !c.box) return c;
  var side = pr.round === 'L' ? 'L' : 'R', b = c.box.boards, off = [];
  ['front', side === 'L' ? 'left' : 'right'].forEach(function (id) { if (b[id] && b[id].on) { b[id].on = false; off.push(id); } });
  c.box.round = { side: side, r: '', off: off };
  if (typeof nspFresh === 'function') { c.box.space = nspFresh({ fill: { in: 'shelves', n: pr.n || 2, adj: false } }); c.box.vars = []; }
  c.name = L('Apvali lentyna', 'Rounded shelf');
  return c;
};
/* the presets' picture: the unit from the front and a little above — back, the side that stays, shelves curving to the open end */
var nrIco = ico;
ico = function (kind) {
  if (kind !== 'pRoundW' && kind !== 'pRoundB') return nrIco(kind);
  var st = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
  var X = function (x) { return (54 - x).toFixed(2); };   // drawn rounded on the left, shown mirrored: rounded on the right, as the presets
  var shelf = function (y) { return '<path d="M' + X(48) + ' ' + y + ' L' + X(18) + ' ' + y + ' C' + X(11.4) + ' ' + (y + 4.4) + ' ' + X(19.4) + ' ' + (y + 8) + ' ' + X(36) + ' ' + (y + 8) + ' Z" ' + st + '/>'; };
  var top = kind === 'pRoundW' ? 8 : 6, bot = kind === 'pRoundW' ? 40 : 42, ys = [top, Math.round(top + (bot - top) / 3), Math.round(top + 2 * (bot - top) / 3), bot];
  return '<svg viewBox="0 0 54 54" aria-hidden="true">' +
    (kind === 'pRoundW' ? '<line x1="4" y1="3" x2="50" y2="3" ' + st + ' stroke-dasharray="3 3"/>' : '') +
    '<line x1="' + X(18) + '" y1="' + top + '" x2="' + X(18) + '" y2="' + bot + '" ' + st + '/>' +
    '<line x1="' + X(48) + '" y1="' + top + '" x2="' + X(48) + '" y2="' + bot + '" ' + st + '/>' +
    '<line x1="' + X(36) + '" y1="' + (top + 8) + '" x2="' + X(36) + '" y2="' + (bot + 8) + '" ' + st + '/>' +
    ys.map(shelf).join('') + '</svg>';
};

/* ---- the Shape group: in the construction's Size topic, before its actions */
function nrShapeGrp(c) {
  var rd = (c.box && c.box.round) || {}, sd = rd.side === 'L' || rd.side === 'R' ? rd.side : '', auto = Math.min(num(c.W), num(c.D));
  var opts = [['', L('Stačiakampė', 'Square')], ['L', L('Apvali kairėje', 'Round on the left')], ['R', L('Apvali dešinėje', 'Round on the right')]];
  var segH = '<div class="seg" role="group" aria-label="' + esc(L('Priekinis kampas', 'Front corner')) + '">' + opts.map(function (o) {
    var on = sd === o[0]; return '<button type="button" data-nv="nrSide" data-v="' + o[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>';
  var html = '<div class="f nvt-segf" id="' + nvtId('c.box.round.side') + '"><span>' + L('Priekinis kampas', 'Front corner') + '</span>' + segH + '</div>';
  if (sd) {
    var rv = +rd.r > 0 ? +rd.r : '', Rr = rv ? Math.min(rv, auto) : auto;
    html += '<div class="nv-fields"><label class="f n s" for="f-c-box-round-r"><span>' + L('Spindulys', 'Radius') + '</span><input id="f-c-box-round-r" inputmode="decimal" type="text" data-bind="c.box.round.r" data-num="1" data-empty="1" value="' + esc(rv === '' ? '' : fmt(rv)) + '" placeholder="' + esc(fmt(auto)) + '" autocomplete="off"></label></div>' +
      nvtNote(L('Viršus, apačia ir lentynos — R' + fmt(Rr) + ', lanką frezuoja CNC; laminuokite jį rankomis. Tuščias — mažesnis iš pločio ir gylio (' + fmt(auto) + ').',   // under 135 characters: shown whole (nvtNote)
        'Top, bottom and shelves: R' + fmt(Rr) + ', the CNC routes the curve; band it by hand. Empty: the smaller of width and depth (' + fmt(auto) + ').'));
  }
  return nvtGrp(L('Forma', 'Shape'), L('iš viršaus', 'from above'), html, 'nr-shape');
}
var nrBoxDims = nvtBoxDims;
nvtBoxDims = function (c) {
  var h = nrBoxDims(c), g = nrShapeGrp(c), at = h.lastIndexOf('<section class="nv-grp"><h4>' + L('Veiksmai', 'Actions'));
  return at >= 0 ? h.slice(0, at) + g + h.slice(at) : h.replace(/<\/div>$/, g + '</div>');
};
var NR_BOARD = { front: ['priekis', 'the front'], left: ['kairė', 'the left side'], right: ['dešinė', 'the right side'] };
NVA.nrSide = function (el, v) {
  var c = cur(); if (!c || c.kind !== 'box' || !c.box) return false;
  v = v === 'L' || v === 'R' ? v : '';
  var b = c.box.boards || {}, rd = c.box.round || {}, was = rd.side === 'L' || rd.side === 'R' ? rd.side : '';
  if (v === was) return false;
  var back = (rd.off || []).filter(function (id) { return b[id] && !b[id].on; });
  back.forEach(function (id) { b[id].on = true; });   // what rounding switched off comes back
  var off = [];
  if (v) {
    ['front', v === 'L' ? 'left' : 'right'].forEach(function (id) { if (b[id] && b[id].on) { b[id].on = false; off.push(id); } });
    c.box.round = { side: v, r: rd.r == null ? '' : rd.r, off: off };
  } else delete c.box.round;
  save();
  var nm = function (ids) { return ids.map(function (id) { return L(NR_BOARD[id][0], NR_BOARD[id][1]); }).join(L(' ir ', ' and ')); };
  var came = back.filter(function (id) { return off.indexOf(id) < 0; });
  if (v) toast(L('Apvalinta ' + (v === 'L' ? 'kairėje' : 'dešinėje'), 'Rounded on the ' + (v === 'L' ? 'left' : 'right')) +
    (off.length ? L(' — išjungta: ' + nm(off) + ' (apvali pusė atvira)', ' — switched off: ' + nm(off) + ' (the round end is open)') : '') +   // as „grąžinta: …“: agrees with any board, and with a list
    (came.length ? L('; grąžinta: ' + nm(came), '; back on: ' + nm(came)) : ''));
  else toast(L('Vėl stačiakampė', 'Square again') + (came.length ? L(' — grąžinta: ' + nm(came), ' — back on: ' + nm(came)) : ''));
};
