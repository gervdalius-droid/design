/* Workshop sheets for ai.ngineer: A4 portrait, one cabinet = one sheet, only what the workshop needs.
   Loaded into the Builder page by export_builder_local.mjs before the ZIP is made; uses the Builder's own geometry
   (window.DBDraw: boxes, views, exploding, lists), so sizes are always the ones the CNC programs are made from.
   WorkshopSheets.make(proj, infos, opts) → [{ id, title, svg, names }] ; names = the parts listed on that sheet (for the check).
   Everything must stay readable on a black-and-white print: meaning never depends on colour, no text under 2.5 mm. */
(function (root) {
'use strict';
const D = root.DBDraw, sheets0 = D.sheets, PW = 210, PH = 297, MX = 9, MT = 9, MB = 8, CW = PW - 2 * MX;
const INK = '#111', MID = '#555', PALE = '#8a8a8a', HAIR = '#bdbdbd';
const FILL = { carc: '#ffffff', front: '#dfe4e8', hdf: '#f1ead9', top: '#e3d3ba', metal: '#c3c8cb', leg: '#d5d5d5', drawer: '#f7f7f5' };
const FONT = 'Arial, Helvetica, sans-serif';
const T = {
  en: { front: 'FRONT', inside: 'INSIDE', side: 'SIDE', expl: 'ASSEMBLY', parts: 'PARTS', hw: 'FITTINGS', hand: 'BY HAND', cab: 'Cabinet', wall: 'Wall', sheet: 'Sheet', edge: 'edging', edgeKey: 'thick line = edged side',
    wh: 'W × H × D', gaps: 'Gaps round the fronts', gSide: 'sides', gTop: 'top', gBot: 'bottom', gMid: 'between', overlap: 'overhangs', cont: 'cont.', list: 'CABINETS', long: 'LONG PARTS', name: 'Name', size: 'W × H × D', plan: 'PLAN', type: 'Type',
    open: 'the point of the dashed lines = the side that opens', oven: 'OVEN', fridge: 'FRIDGE', cargo: 'PULL-OUT', worktop: 'Worktop', forCabs: 'for', noHinge: 'no hinges and no hinge holes', fixFr: 'fix to the fridge door, no hinges', air: 'mm air gap at the back', holes: 'holes', edgeF: 'front of the cabinet', frontSide: 'front', all: 'All furniture',
    base: 'Base cabinet', tall: 'Tall cabinet', wallc: 'Wall cabinet', dish: 'Dishwasher front', box: 'Free form', panel: 'Panels', frontWH: 'front W × H, mm', floor: 'floor', set: 'set', tube: 'tubes', none: 'no parts' },
  lt: { front: 'PRIEKIS', inside: 'VIDUS', side: 'ŠONAS', expl: 'SURINKIMAS', parts: 'DETALĖS', hw: 'FURNITŪRA', hand: 'RANKINIS DARBAS', cab: 'Spintelė', wall: 'Siena', sheet: 'Lapas', edge: 'kraštai', edgeKey: 'stora linija = kantuotas kraštas',
    wh: 'P × A × G', gaps: 'Fasadų tarpai', gSide: 'šonuose', gTop: 'viršuje', gBot: 'apačioje', gMid: 'tarp fasadų', overlap: 'išsikiša', cont: 'tęs.', list: 'SPINTELĖS', long: 'ILGOS DETALĖS', name: 'Pavadinimas', size: 'P × A × G', plan: 'PLANAS', type: 'Tipas',
    open: 'brūkšninių linijų viršūnė = atsidaranti pusė', oven: 'ORKAITĖ', fridge: 'ŠALDYTUVAS', cargo: 'IŠTRAUKIAMAS', worktop: 'Stalviršis', forCabs: 'spintelėms', noHinge: 'be lankstų ir be lankstų skylių', fixFr: 'tvirtinti prie šaldytuvo durų, be lankstų', air: 'mm tarpas orui gale', holes: 'skylės', edgeF: 'spintelės priekis', frontSide: 'priekis', all: 'Visi baldai',
    base: 'Pastatoma spintelė', tall: 'Aukšta spintelė', wallc: 'Pakabinama spintelė', dish: 'Indaplovės fasadas', box: 'Laisva forma', panel: 'Skydai', frontWH: 'fasadas P × A, mm', floor: 'grindys', set: 'kompl.', tube: 'tūb.', none: 'detalių nėra' } };
const ROLE = {
  KAIRE: ['Left side', 'Kairys šonas'], DESINE: ['Right side', 'Dešinys šonas'], DUGNAS: ['Bottom', 'Dugnas'], VIRSUS: ['Top', 'Viršus'], JUOSTA_PRIEKIS: ['Front rail', 'Priekinė juosta'],
  JUOSTA_GALAS_H: ['Back rail, flat', 'Galinė juosta, gulsčia'], JUOSTA_GALAS_V: ['Back rail, upright', 'Galinė juosta, stačia'], JUOSTA_APACIA_V: ['Lower back rail', 'Apatinė galinė juosta'], PERTVARA: ['Partition', 'Pertvara'],
  LENTYNA: ['Shelf', 'Lentyna'], NUGARA: ['Back', 'Nugara'], PLAUSAS: ['Back, HDF', 'Nugara, plaušas'], PRIEKIS: ['Front panel', 'Priekis'], DURYS: ['Door', 'Durys'], FASADAS: ['Drawer front', 'Stalčiaus fasadas'],
  STALC_SONAS: ['Drawer side', 'Stalčiaus šonas'], STALC_PRIEKIS: ['Drawer front, inner', 'Stalčiaus priekis'], STALC_GALAS: ['Drawer back', 'Stalčiaus galas'], STALC_DUGNAS: ['Drawer bottom', 'Stalčiaus dugnas'] };
let L = T.en, lang = 'en';

/* ---------- drawing primitives (mm on paper) ---------- */
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n2 = v => String(Math.round(v * 100) / 100), n1 = v => String(Math.round(v * 10) / 10);
const ctx = document.createElement('canvas').getContext('2d'), wCache = new Map();
function tw(s, size, bold) { const k = (bold ? 'b' : 'r') + s; let w = wCache.get(k); if (w == null) { ctx.font = (bold ? '700' : '400') + ' 100px Arial, Helvetica, sans-serif'; w = ctx.measureText(String(s)).width / 100; wCache.set(k, w); } return w * size; }
function txt(x, y, s, size, o) { o = o || {}; return `<text x="${n2(x)}" y="${n2(y)}" font-size="${n2(size)}"${o.a ? ` text-anchor="${o.a}"` : ''}${o.b ? ' font-weight="700"' : ''} fill="${o.c || INK}"${o.halo ? ' stroke="#fff" stroke-width="1.1" stroke-linejoin="round" paint-order="stroke"' : ''}>${esc(s)}</text>`; }
const ln = (a, b, w, c, dash) => `<line x1="${n2(a[0])}" y1="${n2(a[1])}" x2="${n2(b[0])}" y2="${n2(b[1])}" stroke="${c || INK}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
const rc = (x, y, w, h, fill, stroke, sw, rx) => `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" fill="${fill || 'none'}"${stroke ? ` stroke="${stroke}" stroke-width="${sw || 0.25}"` : ''}${rx ? ` rx="${rx}"` : ''}/>`;
function wrap(s, w, size, bold) { const out = []; let cur = '';
  String(s || '').split(/[ \t\r\n]+/).filter(Boolean).forEach(wd => { while (tw(wd, size, bold) > w && wd.length > 4) { let k = wd.length - 1; while (k > 3 && tw(wd.slice(0, k), size, bold) > w) k--; if (cur) { out.push(cur); cur = ''; } out.push(wd.slice(0, k)); wd = wd.slice(k); }
    const t = cur ? cur + ' ' + wd : wd; if (cur && tw(t, size, bold) > w) { out.push(cur); cur = wd; } else cur = t; });
  if (cur) out.push(cur); return out; }
function fitSize(s, w, size, bold, min) { const k = w / Math.max(0.01, tw(s, size, bold)); return k >= 1 ? size : Math.max(min || 2.5, size * k); }
function clipTo(s, w, size, bold) { if (tw(s, size, bold) <= w) return s; while (s.length > 2 && tw(s + '…', size, bold) > w) s = s.slice(0, -1); return s.trim() + '…'; }
function disc(x, y, n, r) { const s = String(n); return `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r)}" fill="${INK}" stroke="#fff" stroke-width="0.5"/>` + txt(x, y + r * 0.42, s, r * (s.length > 1 ? 1.12 : 1.3), { a: 'middle', b: 1, c: '#fff' }); }
function head(x, y, s) { return txt(x, y, s, 3.1, { b: 1, c: MID }); }
/* figures spread along an axis: at least `gap` apart, as close to where they belong as possible */
function spread(v, gap) { const p = v.map((x, i) => ({ i, p: x })).sort((a, b) => a.p - b.p);
  for (let t = 0; t < 60; t++) { let moved = false; for (let k = 1; k < p.length; k++) { const d = p[k].p - p[k - 1].p; if (d < gap - 1e-6) { p[k - 1].p -= (gap - d) / 2; p[k].p += (gap - d) / 2; moved = true; } } if (!moved) break; }
  const o = []; p.forEach(q => { o[q.i] = q.p; }); return o; }
const TICK = 1.1, DS = 3.2;
const tick = (x, y, c) => ln([x - TICK * 0.7, y + TICK * 0.7], [x + TICK * 0.7, y - TICK * 0.7], 0.35, c);
/* a vertical chain at x: levels [{ y (paper), v (mm) }]; figures level, readable without turning the sheet */
function dimV(x, lv, o) { o = o || {}; let s = ''; const from = o.from; lv = lv.slice().sort((a, b) => b.y - a.y);
  s += ln([x, lv[0].y], [x, lv[lv.length - 1].y], 0.18, MID); lv.forEach(q => { if (from != null) s += ln([from, q.y], [x + (x < from ? -1.2 : 1.2), q.y], 0.12, PALE); s += tick(x, q.y); });
  const seg = []; for (let i = 0; i + 1 < lv.length; i++) { const v = Math.abs(lv[i + 1].v - lv[i].v); if (v > 0.4) seg.push({ m: (lv[i].y + lv[i + 1].y) / 2, len: lv[i].y - lv[i + 1].y, v }); }
  const ps = spread(seg.map(q => q.m), DS + 0.5);
  seg.forEach((q, i) => { const t = n1(q.v), w = tw(t, DS, 1), small = q.len < DS + 1.4 || Math.abs(ps[i] - q.m) > 0.6;
    if (small && o.out) s += txt(x + o.out * 1.6, ps[i] + DS * 0.36, t, DS, { b: 1, a: o.out < 0 ? 'end' : 'start' });
    else s += rc(x - w / 2 - 0.5, ps[i] - DS * 0.5, w + 1, DS, '#fff') + txt(x, ps[i] + DS * 0.36, t, DS, { b: 1, a: 'middle' }); });
  return s; }
function dimH(y, lv, o) { o = o || {}; let s = ''; const from = o.from; lv = lv.slice().sort((a, b) => a.x - b.x);
  s += ln([lv[0].x, y], [lv[lv.length - 1].x, y], 0.18, MID); lv.forEach(q => { if (from != null) s += ln([q.x, from], [q.x, y + (y < from ? -1.2 : 1.2)], 0.12, PALE); s += tick(q.x, y); });
  const seg = []; for (let i = 0; i + 1 < lv.length; i++) { const v = Math.abs(lv[i + 1].v - lv[i].v); if (v > 0.4) seg.push({ m: (lv[i].x + lv[i + 1].x) / 2, len: lv[i + 1].x - lv[i].x, t: n1(v) }); }
  const wm = Math.max(0, ...seg.map(q => tw(q.t, DS, 1))), tight = seg.some(q => q.len < tw(q.t, DS, 1) + 1.2), fk = tight ? Math.min(1, 190 / (seg.length * (wm + 1.2))) : 1, fz = DS * Math.max(0.6, fk), ps = tight ? spread(seg.map(q => q.m), (wm + 1.2) * fk) : seg.map(q => q.m), up = o.up === false ? 1 : -1;
  if (tight) { const l = Math.min(...ps) - wm * fk / 2, h = Math.max(...ps) + wm * fk / 2, mv = l < 8 ? 8 - l : h > 202 ? 202 - h : 0; if (mv) ps.forEach((q, i) => { ps[i] = q + mv; }); }
  seg.forEach((q, i) => { const w = tw(q.t, DS, 1);
    if (tight) s += txt(ps[i], y + (up < 0 ? -1.3 : DS + 0.7), q.t, fz, { b: 1, a: 'middle' });
    else s += rc(ps[i] - w / 2 - 0.6, y - DS * 0.5, w + 1.2, DS, '#fff') + txt(ps[i], y + DS * 0.36, q.t, DS, { b: 1, a: 'middle' }); });
  return s; }

/* ---------- boxes ---------- */
const isFr = p => p.role === 'DURYS' || p.role === 'FASADAS';
let cur = null;   // the cabinet being drawn
const visMat = p => !!(p && cur && cur.mat && p.mat && p.mat === cur.mat.facade && cur.mat.facade !== cur.mat.carc);
function paint(boxes) { boxes.forEach(b => { b.fill = b.worktop ? FILL.top : b.leg ? FILL.leg : b.fit ? FILL.metal : b.front || b.plinth || b.p && visMat(b.p) ? FILL.front : b.p && (b.p.role === 'PLAUSAS' || /HDF/i.test(b.p.mat || '')) ? FILL.hdf : b.p && b.p.drawerOf ? FILL.drawer : FILL.carc; }); return boxes; }
function bounds(bx) { const b = [[1e9, -1e9], [1e9, -1e9], [1e9, -1e9]]; bx.forEach(x => { for (let k = 0; k < 3; k++) { b[k][0] = Math.min(b[k][0], x.e[k][0]); b[k][1] = Math.max(b[k][1], x.e[k][1]); } }); return b; }
function picBounds(o) { const b = [1e9, -1e9, 1e9, -1e9]; o.forEach(x => x.faces.forEach(f => f.pts.forEach(q => { b[0] = Math.min(b[0], q[0]); b[1] = Math.max(b[1], q[0]); b[2] = Math.min(b[2], q[1]); b[3] = Math.max(b[3], q[1]); }))); return b; }
const shade = (hex, k) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
function polys(order, m, o) { o = o || {}; const lw = o.lw || 0.28;
  return order.map(b => b.faces.map(f => { let c = b.fill; if (o.shade && !b.polys) c = f.n[2] > 0.5 ? c : f.n[0] !== 0 ? shade(c, 0.91) : shade(c, 0.98);
    const thin = b.fit || b.leg, see = o.see && o.see(b);
    return `<polygon points="${f.pts.map(q => { const p = m(q); return n2(p[0]) + ',' + n2(p[1]); }).join(' ')}" fill="${see ? 'none' : c}" stroke="${b.polys ? '#666' : INK}" stroke-width="${n2(thin ? lw * 0.45 : lw)}" stroke-linejoin="round"/>`; }).join('')).join(''); }

/* ---------- one cabinet's data, ready to draw ---------- */
function norm(c, r) { if (r.dims) return r; const b = bounds(D.cabBoxes(r, {})); return Object.assign({}, r, { dims: { W: b[0][1] - b[0][0], H: b[2][1] - Math.max(0, b[2][0]), D: b[1][1] - b[1][0], t: 18, est: 1 } }); }
const longPart = (p, r) => { if (!p.free || !p.place || !r.dims) return false; const e = D.pbox(p); return e[0][0] < -60 || e[0][1] > r.dims.W + 60; };
const code = (p) => String(p.short || p.key || p.role).replace(/^\d+-/, '');
function partName(p, c) { if (p.xi != null && c.extras && c.extras[p.xi] && c.extras[p.xi].name) return c.extras[p.xi].name;
  const q = ROLE[p.role]; if (p.role === 'FASADAS' && !p.drawer) return lang === 'lt' ? 'Fasadas' : 'Front'; if (/FIKSUOTAS/.test(p.name)) return lang === 'lt' ? 'Fiksuotas fasadas' : 'Fixed front';
  return q ? q[lang === 'lt' ? 1 : 0] : code(p); }
const edgesOf = p => { const e = p.eb || {}; return { L: (e.y0 ? 1 : 0) + (e.y1 ? 1 : 0), W: (e.x0 ? 1 : 0) + (e.x1 ? 1 : 0), l: [e.y0, e.y1].filter(Boolean).sort(), w: [e.x0, e.x1].filter(Boolean).sort(), names: [e.x0, e.x1, e.y0, e.y1].filter(Boolean) }; };
/* parts → lines grouped by board; the numbers run down the list, so a number is found at once */
function partLines(c, r, skipLong) {
  const ps = D.partOrder(r.panels || []).concat((r.panels || []).filter(p => !p.place)).filter(p => !(skipLong && longPart(p, r))), lines = [], by = {};
  ps.forEach(p => { const e = edgesOf(p), nm = partName(p, c), k = [p.xi != null ? nm : p.role, n1(p.L), n1(p.W), n1(p.T), p.mat, e.l.join('+'), e.w.join('+'), (p.holes || []).length, (p.edges || []).length].join('|');
    let g = by[k]; if (!g) { g = by[k] = { p, name: nm, L: p.L, W: p.W, T: p.T, mat: p.mat || '', e, ms: [], qty: 0, dr: !!p.drawerOf }; lines.push(g); } g.ms.push(p); g.qty++; e.names.forEach(q => { if (!g.e.names.includes(q)) g.e.names.push(q); }); });
  (c.extras || []).forEach((x, xi) => { if (!x || (r.panels || []).some(p => p.xi === xi) || !(+x.L > 0 && +x.W > 0) || (x.qty !== '' && x.qty != null && !(+x.qty > 0))) return;
    lines.push({ name: x.name || '+', L: +x.L, W: +x.W, T: +x.T || +c.thick || 18, mat: x.mat || (c.mat && c.mat.carc) || '', e: { L: (x.e1 ? 1 : 0) + (x.e2 ? 1 : 0), W: (x.e3 ? 1 : 0) + (x.e4 ? 1 : 0), names: [] }, ms: [], qty: Math.max(1, Math.round(+x.qty || 1)) }); });
  const mats = []; lines.forEach(g => { g.mk = g.mat + '|' + n1(g.T) + (g.dr ? '|d' : ''); if (!mats.includes(g.mk)) mats.push(g.mk); });
  const rank = k => lines.some(g => g.mk === k && g.dr) ? 3 : lines.some(g => g.mk === k && g.p && isFr(g.p) && !lines.some(h => h.mk === k && h.p && !isFr(h.p))) ? 2 : lines.some(g => g.mk === k && g.p && g.p.role === 'PLAUSAS') ? 1 : 0;
  mats.sort((a, b) => rank(a) - rank(b)); const out = []; let nr = 0;
  mats.forEach(k => { const l = lines.filter(g => g.mk === k), use = {}; l.forEach(g => g.e.names.forEach(q => { use[q] = (use[q] || 0) + g.qty; })); const ed = Object.keys(use).sort((a, b) => use[b] - use[a]); l.forEach(g => { g.ed = ed; }); out.push({ h: 1, mat: l[0].mat, T: l[0].T, ed }); l.forEach(g => { g.nr = g.ms.length ? ++nr : 0; g.code = g.ms.length ? D.groupName(g.ms.map(code)) : ''; out.push(g); }); });
  return out; }
/* fittings: what is bought or taken from the shelf, and apart from it the jobs done by hand (whole text, never cut) */
function fittings(c, r) {
  const hw = [], hand = [];
  D.cabLists(c, r).hwList.forEach(h => { const s = String(h.item || ''), m = /^Rankinis darbas:\s*(.*)$/i.exec(s); if (m) hand.push({ t: lang === 'en' ? m[1].replace(/^skydai klijuojami ant sienos/, 'glue the panels to the wall').replace(/^45° nuožula pjūklu \(skydų briaunos\)/, '45° bevel on the saw (panel edges)').replace(/^išpjova — (išpjova )?/, 'cut-out: ').replace(/^masyvo L rankena/, 'solid wood L handle') : m[1], q: +h.qty > 1 ? h.qty : 0 }); else hw.push({ item: s, t: D.hwText(s, lang), q: h.qty, u: D.unitText(h.unit, lang) }); });
  const gen = hw.findIndex(h => /^Rankena C=\d+/.test(h.item)), own = hw.findIndex(h => !/^Rankena C=\d+/.test(h.item) && /ranken|handle/i.test(h.item));   // the chosen handle and the programmed hole distance: one line
  if (gen >= 0) { const C = /C=(\d+)/.exec(hw[gen].item)[1]; if (own >= 0 && +hw[own].q === +hw[gen].q) { hw[own].t += ` (${L.holes}\u00a0${C})`; hw[own].handle = 1; hw.splice(gen, 1); } else { hw[gen].t = (lang === 'lt' ? 'Rankena' : 'Handle') + ` (${L.holes}\u00a0${C})`; hw[gen].handle = 1; } }
  hw.forEach(h => { if (/ranken|handle/i.test(h.item)) h.handle = 1; if (/klijai/i.test(h.item)) h.u = 'tube'; if (h.item === 'BLUM TIP-ON') { h.t = lang === 'lt' ? 'Lankstai BLUM TIP-ON durims' : 'Hinges for BLUM TIP-ON doors'; h.hinge = 1; } if (/vinut|kabės/i.test(h.item)) { h.t = lang === 'lt' ? 'Kabės arba vinutės nugarai' : 'Staples or nails for the back'; h.u = ''; } if (lang === 'en') h.t = h.t.replace(/^Lankstas /, 'Hinge ').replace(/^Plokštelė /, 'Hinge plate ').replace(/^Rankena /, 'Handle ').replace(/plieninis galas/, 'steel back').replace(/galerija/, 'gallery rail').replace(/^TIP-ON durims/, 'TIP-ON for doors').replace(/stalčiui/, 'for drawer').replace(/^Pakabos vamzdžio laikikliai/, 'Hanging rail holders').replace(/^Pakabos vamzdis/, 'Hanging rail').replace(/^LED profilis (.*) \(įleidžiamas\)/, 'LED profile $1, recessed').replace(/^Tvirtinimo kampai.*/, 'Fixing brackets (wall-hung)').replace(/^Užsakyti:/, 'Order:').replace(/plokštelė/, 'plate').replace(/vienos plokštumos/, 'in-line').replace(/kryžminė/, 'cruciform').replace(/^Montažiniai klijai \(skydams\)/, 'Mounting glue for the panels').replace(/fasado tvirtinimas/, 'front fixing').replace(/MDP galo tvirtinimas/, 'chipboard back fixing').replace(/vidinio stalčiaus priekio tvirtinimas/, 'inner drawer front fixing').replace(/vidinio stalčiaus priekis/, 'inner drawer front').replace(/vidinio stalčiaus skersinė/, 'inner drawer cross').replace(/ šonai /, ' sides ').replace(/ fasadas rėmelyje /, ' front in a frame '); });
  return { hw, hand }; }
function autoNotes(c, r, lines) { const out = [], of = p => { const g = lines.find(q => q.ms && q.ms.includes(p)); return g ? g.nr : null; }, fr = [], no = [];
  ((r.visual || {}).doors || []).forEach(d => { if (!d.fridge && !shut(d) || d.hinged) return; const p = (r.panels || []).find(q => q.role === 'DURYS' && q.place && Math.abs(D.pbox(q)[0][0] - d.x) < 0.6 && Math.abs(D.pbox(q)[2][0] - d.z) < 0.6), n = p && of(p); const to = d.fridge ? fr : no; if (n && !to.includes(n)) to.push(n); });
  if (fr.length) out.push({ t: L.fixFr, nr: fr }); if (no.length) out.push({ t: L.noHinge, nr: no });
  (r.panels || []).forEach(p => { const m = /(\d+)\s*mm tarpas orui/.exec(p.note || ''), n = m && of(p); if (n) out.push({ t: m[1] + ' ' + L.air, nr: [n] }); });
  return out; }

/* a front with no hinges at all (not a fridge, lift or pull-out one): it does not open, so no opening sign */
const doorOf = (r, q) => ((r.visual || {}).doors || []).find(v => Math.abs(v.x - q.e[0][0]) < 0.6 && Math.abs(v.z - q.e[2][0]) < 0.6);
const shut = d => !!d && d.hinged === false && !d.fridge && !d.lift && !d.cargo;

/* ---------- the three straight views ---------- */
function views(c, r, arr) {   // arr: rows of 'F' | 'I' | 'S'; returns { size(s), draw(x, y, s) }
  const all = paint(D.cabBoxes(r, { worktop: true })), carc = D.cabBoxes(r, { fronts: false }).filter(b => b.p), b = bounds(all), W = b[0][1] - b[0][0], H = b[2][1] - b[2][0], Dp = b[1][1] - b[1][0], z0 = b[2][0];
  const own = carc.filter(q => !q.p.free && q.p.xi == null), cb = own.length && r.dims && !r.dims.est ? [[0, r.dims.W], [0, r.dims.D], [0, r.dims.H]] : own.length ? bounds(own) : carc.length ? bounds(carc) : bounds(all.filter(q => !q.leg && !q.worktop).length ? all.filter(q => !q.leg && !q.worktop) : all);
  const fr = all.filter(q => q.front && q.p), wt = r.worktop && all.some(q => q.worktop);
  const PADL = { F: 19, I: 3, S: 5 }, PADR = { F: fr.length ? 11 : 3, I: 3, S: 5 }, TOP = 13.5, BOT = 13;
  const wOf = k => k === 'S' ? Dp : W;
  const rowW = (row, s) => row.reduce((a, k) => a + PADL[k] + wOf(k) * s + PADR[k], 0), size = s => [Math.max(...arr.map(q => rowW(q, s))), arr.length * (TOP + H * s + BOT)];
  /* the clear height of every opening, board to board */
  function heights(o, P, s) {
    const cp = carc.filter(q => !q.p.drawerOf && !q.p.free), ex = (q, k) => q.e[k][1] - q.e[k][0];
    const vert = cp.filter(q => ex(q, 0) < Math.min(ex(q, 1), ex(q, 2)) && ex(q, 2) > 100), hor = cp.filter(q => ex(q, 2) < Math.min(ex(q, 0), ex(q, 1)));
    const zA = cb[2][0], zB = cb[2][1], cuts = [zA, zB]; vert.forEach(q => cuts.push(q.e[2][0], q.e[2][1])); const zz = [...new Set(cuts.map(v => Math.round(v * 10) / 10))].sort((p, q) => p - q);
    /* cells: between neighbouring uprights, from board to board */
    const cells = []; for (let i = 0; i + 1 < zz.length; i++) { const zm = (zz[i] + zz[i + 1]) / 2; if (zz[i + 1] - zz[i] < 20) continue; const v = vert.filter(q => q.e[2][0] < zm && q.e[2][1] > zm).map(q => q.e[0]).sort((p, q) => p[0] - q[0]);
      for (let j = 0; j + 1 < v.length; j++) if (v[j + 1][0] - v[j][1] > 40) { const k = n1(v[j][1]) + '|' + n1(v[j + 1][0]); let q = cells.find(z => z.k === k && Math.abs(z.z[1] - zz[i]) < 25); if (q) q.z[1] = zz[i + 1]; else cells.push({ k, x: [v[j][1], v[j + 1][0]], z: [zz[i], zz[i + 1]] }); } }
    if (!cells.length && !fr.length && hor.length > 2) cells.push({ k: 'all', x: cb[0].slice(), z: cb[2].slice() });   // an open corner shelf: one upright only
    const secs = (c.sections || []), lab = [];
    cells.forEach(cl => { const xm = (cl.x[0] + cl.x[1]) / 2, hz = hor.filter(q => q.e[0][0] <= xm && q.e[0][1] >= xm && q.e[2][1] > cl.z[0] - 25 && q.e[2][0] < cl.z[1] + 25).map(q => q.e[2].slice()).sort((p, q) => p[0] - q[0]), mg = [];
      hz.forEach(z => { const l = mg[mg.length - 1]; if (l && z[0] <= l[1] + 0.5) l[1] = Math.max(l[1], z[1]); else mg.push(z); }); if (!mg.length || mg[0][0] > cl.z[0] + 25) mg.unshift([cl.z[0], cl.z[0]]); if (mg[mg.length - 1][1] < cl.z[1] - 25) mg.push([cl.z[1], cl.z[1]]);
      const drw = o.filter(q => q.p && q.p.drawerOf || q.fit === 'drawer').some(q => (q.e[0][0] + q.e[0][1]) / 2 > cl.x[0] && (q.e[0][0] + q.e[0][1]) / 2 < cl.x[1] && q.e[2][0] > cl.z[0] && q.e[2][1] < cl.z[1]);
      for (let j = 0; j + 1 < mg.length; j++) { const a = mg[j][1], t = mg[j + 1][0]; if (t - a < 40) continue; const h = (t - a) * s, pa = P(xm, a), pt = P(xm, t), has = o.some(q => (q.p && q.p.drawerOf || q.fit === 'drawer') && q.e[0][0] > cl.x[0] - 5 && q.e[0][1] < cl.x[1] + 5 && q.e[2][0] > a - 1 && q.e[2][1] < t + 1); if (has) continue; const val = String(Math.round(t - a));
        const sz = Math.min(DS, h - 0.6), w = tw(val, sz, 1), ww = (cl.x[1] - cl.x[0]) * s; if (sz < 2) continue; const xd = has ? pa[0] : pa[0];
        if (h > sz + 3) lab.push(ln([xd, pa[1]], [xd, pt[1]], 0.18, MID) + tick(xd, pa[1]) + tick(xd, pt[1]) + rc(xd - w / 2 - 0.6, (pa[1] + pt[1]) / 2 - sz * 0.55, w + 1.2, sz * 1.1, '#fff'));
        lab.push(txt(xd, (pa[1] + pt[1]) / 2 + sz * 0.36, val, Math.min(sz, fitSize(val, ww - 0.6, sz, 1, 1.9)), { b: 1, a: 'middle', halo: 1 }));
        const sec = secs.find(q => (q.kind === 'oven' || q.kind === 'cargo' || q.fridge) && Math.abs(t - a) > 300); if (sec && !drw && h > 16 && ww > 12) { const nch = sec.fridge ? L.fridge : sec.kind === 'oven' ? (Math.abs(t - a - 590) < 40 ? L.oven : '') : L.cargo; const big = !mg.some((z, i) => i + 1 < mg.length && mg[i + 1][0] - z[1] > t - a + 1); if (nch && (big || sec.kind === 'oven')) lab.push(txt(xd, (pa[1] + pt[1]) / 2 + 6.4, nch, fitSize(nch, ww - 1, 2.6, 1, 1.9), { b: 1, a: 'middle', c: MID, halo: 1 })); } } });
    return { cells, g: lab.join('') }; }
  function front(x, y, s) { const V = D.viewOrtho('front'), o = D.solve(paint(D.cabBoxes(r, { worktop: true })), V), P = (a, z) => [x + (a - b[0][0]) * s, y + (b[2][1] - z) * s]; let g = head(x, y - 9.7, L.front) + polys(o, q => P(q[0], q[1]));
    if (!fr.length) g += heights(o, P, s).g;
    const D1 = '1.6 1';
    fr.forEach(q => { const [a0, a1] = q.e[0], [c0, c1] = q.e[2], zm = (c0 + c1) / 2, d = ((r.visual || {}).doors || []).find(v => Math.abs(v.x - a0) < 0.6 && Math.abs(v.z - c0) < 0.6);
      if (q.door && d && d.lift) g += ln(P(a0, c1), P((a0 + a1) / 2, c0), 0.2, MID, D1) + ln(P(a1, c1), P((a0 + a1) / 2, c0), 0.2, MID, D1);
      else if (q.door && q.hingeLeft != null && !shut(d)) { const h = q.hingeLeft ? a0 : a1, t = q.hingeLeft ? a1 : a0; g += ln(P(h, c0), P(t, zm), 0.2, MID, D1) + ln(P(h, c1), P(t, zm), 0.2, MID, D1); }
      else if (q.drawer) g += ln(P(a0, c0), P(a1, c1), 0.2, MID, D1) + ln(P(a0, c1), P(a1, c0), 0.2, MID, D1); });
    ((r.visual || {}).grips || []).forEach(q => { if (!q.a || !q.b) return; g += ln(P(q.a[0], q.a[2]), P(q.b[0], q.b[2]), 1.5, '#fff').replace('/>', ' stroke-linecap="round"/>') + ln(P(q.a[0], q.a[2]), P(q.b[0], q.b[2]), 0.95, INK).replace('/>', ' stroke-linecap="round"/>'); });
    /* heights on the left: legs, carcass, worktop; the whole */
    const zs = [z0, cb[2][0], cb[2][1], b[2][1]].filter((v, i, a) => a.findIndex(w => Math.abs(w - v) < 0.5) === i), left = P(b[0][0], 0)[0];
    if (zs.length > 2) g += dimV(left - 5, zs.map(z => ({ y: P(0, z)[1], v: z })), { from: left - 0.8, out: -1 });
    g += dimV(left - (zs.length > 2 ? 14 : 6.5), [z0, b[2][1]].map(z => ({ y: P(0, z)[1], v: z })), { from: zs.length > 2 ? left - 6.5 : left - 0.8 });
    /* the fronts: heights of the stack at the right edge, widths of the fullest row on top */
    const x0s = P(b[0][1], 0)[0], base = P(0, z0)[1];
    if (fr.length) { const mx = Math.max(...fr.map(q => q.e[0][1])), st = fr.filter(q => q.e[0][1] > mx - 1).sort((a, z) => a.e[2][0] - z.e[2][0]);
      st.forEach(q => { g += dimV(x0s + 6, [{ y: P(0, q.e[2][0])[1], v: q.e[2][0] }, { y: P(0, q.e[2][1])[1], v: q.e[2][1] }], { from: x0s + 0.8, out: 1 }); });
      { const e = [cb[2][0], ...st.flatMap(q => q.e[2]), cb[2][1]]; for (let i = 0; i < e.length; i += 2) if (e[i + 1] - e[i] > 30) { const a = P(0, e[i])[1], t = P(0, e[i + 1])[1]; g += dimV(x0s + 6, [{ y: a, v: e[i] }, { y: t, v: e[i + 1] }], { from: x0s + 0.8, out: 1 });
        if ((c.sections || []).some(q => q.kind === 'oven') && e[i + 1] - e[i] > 350 && e[i + 1] - e[i] < 1000) { const q = st[0].e[0]; g += txt(P((q[0] + q[1]) / 2, 0)[0], (a + t) / 2 + 1.1, L.oven, fitSize(L.oven, (q[1] - q[0]) * s - 2, 3, 1, 2), { b: 1, a: 'middle', c: MID }); } } }
      const rows = {}; fr.forEach(q => { const k = n1(q.e[2][0]) + '|' + n1(q.e[2][1]); (rows[k] = rows[k] || []).push(q); });
      const rw = Object.values(rows).sort((a, z) => z.length - a.length || z[0].e[2][1] - a[0].e[2][1])[0].sort((a, z) => a.e[0][0] - z.e[0][0]);
      const tight = rw.some(q => (q.e[0][1] - q.e[0][0]) * s < tw(n1(q.e[0][1] - q.e[0][0]), DS, 1) + 1.2), same = rw.every(q => Math.abs((q.e[0][1] - q.e[0][0]) - (rw[0].e[0][1] - rw[0].e[0][0])) < 0.1);
      const wid = q => q.e[0][1] - q.e[0][0], cols = new Set(fr.map(q => n1(q.e[0][0]))).size, oneW = cols > 1 && fr.every(q => Math.abs(wid(q) - wid(fr[0])) < 0.1);   // one width everywhere: said once
      if (oneW && (tight || rw.length < cols)) { const w3 = fr.map(q => q.e[0]), a = Math.min(...w3.map(q => q[0])), t = Math.max(...w3.map(q => q[1])); g += txt((P(a, 0)[0] + P(t, 0)[0]) / 2, y - 5 + DS * 0.36, cols + ' × ' + n1(wid(fr[0])), DS, { b: 1, a: 'middle' }); }
      else if (tight && same && rw.length > 1) { const lb = rw.length + ' × ' + n1(rw[0].e[0][1] - rw[0].e[0][0]), xm = (P(rw[0].e[0][0], 0)[0] + P(rw[rw.length - 1].e[0][1], 0)[0]) / 2; g += txt(xm, y - 5 + DS * 0.36, lb, DS, { b: 1, a: 'middle' }); }
      else rw.forEach(q => { g += dimH(y - 4.5, [{ x: P(q.e[0][0], 0)[0], v: q.e[0][0] }, { x: P(q.e[0][1], 0)[0], v: q.e[0][1] }], { from: y - 0.8 }); });
      /* fronts whose size neither chain gives: written on the front itself */
      fr.forEach(q => { const w = q.e[0][1] - q.e[0][0], h = q.e[2][1] - q.e[2][0], inS = st.some(z => Math.abs(z.e[2][0] - q.e[2][0]) < 0.6 && Math.abs(z.e[2][1] - q.e[2][1]) < 0.6), inR = oneW || rw.some(z => Math.abs(z.e[0][0] - q.e[0][0]) < 0.6 && Math.abs(z.e[0][1] - q.e[0][1]) < 0.6);
        if (inS && inR) return; const pc = P((q.e[0][0] + q.e[0][1]) / 2, (q.e[2][0] + q.e[2][1]) / 2), one = n1(w) + ' × ' + n1(h), room = w * s - 1.2;
        const need = inS ? [n1(w)] : inR && w * s < 16 ? [n1(h)] : tw(one, 2.8, 1) <= room ? [one] : [n1(w), '× ' + n1(h)]; if (need.length * 3 > h * s + 0.4) return; const fs = Math.min(3, ...need.map(t => fitSize(t, room, 3, 1, 2.2)));
        need.forEach((t, i) => { const yy = pc[1] + (i - (need.length - 1) / 2) * fs * 1.15; g += txt(pc[0], yy + fs * 0.36, t, fs, { b: 1, a: 'middle', halo: 1 }); }); });
    }
    const lo = P(cb[0][0], 0)[0], hi = P(cb[0][1], 0)[0]; g += dimH(base + 5, [{ x: lo, v: cb[0][0] }, { x: hi, v: cb[0][1] }], { from: base + 0.8, up: false });
    if (W - (cb[0][1] - cb[0][0]) > 0.5) g += dimH(base + 10, [{ x: P(b[0][0], 0)[0], v: b[0][0] }, { x: P(b[0][1], 0)[0], v: b[0][1] }], { from: base + 6.2, up: false });
    return g; }
  const tags = [];
  function inside(x, y, s) { const V = D.viewOrtho('front'), o = D.solve(paint(D.cabBoxes(r, { fronts: false, plinth: false, fit: true, c })), V), P = (a, z) => [x + (a - b[0][0]) * s, y + (b[2][1] - z) * s]; let g = head(x, y - 9.7, L.inside) + polys(o, q => P(q[0], q[1]));
    const hh = heights(o, P, s), cells = hh.cells; g += hh.g;
    const top = cells.filter(cl => Math.abs(cl.z[1] - Math.max(...cells.map(q => q.z[1]))) < 60).sort((p, q) => p.x[0] - q.x[0]); if (top.length) { const yt = P(0, cb[2][1])[1], pt = []; const sm = top.every(q => (q.x[1] - q.x[0]) * s > tw(n1(q.x[1] - q.x[0]), DS, 1) + 1);
      top.forEach((q, i) => { if (sm) g += dimH(y - 4.5, [{ x: P(q.x[0], 0)[0], v: q.x[0] }, { x: P(q.x[1], 0)[0], v: q.x[1] }], { from: yt - 0.8 }); else pt.push(q); });
      if (pt.length) { const wd = pt.map(q => n1(q.x[1] - q.x[0])), ps = spread(pt.map(q => P((q.x[0] + q.x[1]) / 2, 0)[0]), Math.max(...wd.map(t => tw(t, 2.8, 1))) + 1.3); wd.forEach((t, i) => { g += txt(ps[i], y - 3.6, t, 2.8, { b: 1, a: 'middle' }); }); } }
    tags.forEach(t => { const cl = (t.b.e[0][0] + t.b.e[0][1]) / 2, w = (t.b.e[0][1] - t.b.e[0][0]) * s, q = P(w > 14 ? t.b.e[0][0] + 4 / s : cl, (t.b.e[2][0] + t.b.e[2][1]) / 2); g += disc(q[0], q[1], t.n, 2.1); });
    return g; }
  function side(x, y, s) { const V = D.viewOrtho('left'), bx = paint(D.cabBoxes(r, { worktop: true, fit: true, c })), near = cb[0][0] + 45, o = D.solve(bx, V), P = (yy, z) => [x + (b[1][1] - yy) * s, y + (b[2][1] - z) * s];
    const see = q => q.p && !q.front && q.e[0][1] <= near && q.e[2][1] - q.e[2][0] > 100; let g = head(x, y - 9.7, L.side) + polys(o, q => P(-q[0], q[1]), { see });
    const base = P(0, z0)[1], dc = [cb[1][0], cb[1][1]]; { const xf = P(b[1][0], 0)[0]; g += txt(xf - 2.6, y - 2, L.frontSide, 2.6, { a: 'end', c: MID }) + `<polygon points="${n2(xf - 1.9)},${n2(y - 3.9)} ${n2(xf)},${n2(y - 2.9)} ${n2(xf - 1.9)},${n2(y - 1.9)}" fill="${MID}"/>`; }
    if (dc[1] - dc[0] > 1) g += dimH(base + 5, dc.map(v => ({ x: P(v, 0)[0], v: -v })), { from: base + 0.8, up: false });
    if (Dp - (dc[1] - dc[0]) > 0.5) g += dimH(base + 10, b[1].map(v => ({ x: P(v, 0)[0], v: -v })), { from: base + 6.2, up: false });
    return g; }
  /* the gaps round the fronts, in words: one short line instead of small figures all over the view */
  function gapLine() { if (!fr.length || !carc.length) return ''; const uq = a => [...new Set(a.map(v => Math.round(v * 10) / 10))].sort((p, q) => p - q), fb = bounds(fr), mid = [];
    fr.forEach(p => fr.forEach(q => { if (p === q) return; const ov = k => Math.min(p.e[k][1], q.e[k][1]) - Math.max(p.e[k][0], q.e[k][0]); const gx = q.e[0][0] - p.e[0][1], gz = q.e[2][0] - p.e[2][1]; if (ov(2) > 5 && gx > 0.05 && gx < 15) mid.push(gx); if (ov(0) > 5 && gz > 0.05 && gz < 15) mid.push(gz); }));
    const near = v => Math.abs(v) <= 80, f = v => v < -0.05 ? L.overlap + ' ' + n1(-v) : n1(v), sd = uq([fb[0][0] - cb[0][0], cb[0][1] - fb[0][1]]).filter(v => near(v) && v < 30).map(f).join(' / '), out = sd ? [L.gSide + ' ' + sd] : []; if (mid.length) out.push(L.gMid + ' ' + uq(mid).map(n1).join(' / ')); [[L.gTop, cb[2][1] - fb[2][1]], [L.gBot, fb[2][0] - cb[2][0]]].forEach(q => { if (near(q[1]) && q[1] < 30) out.push(q[0] + ' ' + f(q[1])); }); if (!out.length) return '';
    return L.gaps + ':  ' + out.join('  ·  '); }
  return { size, gapLine, W, H, Dp, tag(lines, shown) { tags.length = 0; lines.forEach(q => { if (q.nr && !q.dr && !shown[q.nr]) q.ms.forEach(p => { const b2 = carc.find(z => z.p === p); if (b2) tags.push({ n: q.nr, b: b2 }); }); }); return tags.map(t => t.n); }, draw(x, y, s, wide) { let g = '', yy = y; arr.forEach(row => { const free = wide ? Math.max(0, wide - rowW(row, s)) : 0, sp = Math.min(row.length > 1 ? free / (row.length - 1) : 0, 22); let xx = x + Math.max(0, free - sp * (row.length - 1)) / 2 * (wide ? 1 : 0); row.forEach(k => { xx += PADL[k]; g += (k === 'F' ? front : k === 'I' ? inside : side)(xx, yy + TOP, s); xx += wOf(k) * s + PADR[k] + sp; }); yy += TOP + H * s + BOT; }); return g; } }; }

/* ---------- the exploded view: numbers sit on the parts themselves wherever they fit ---------- */
function explodedOf(c, r) { const V = D.viewIso([-0.55, 0.78, -0.42]), bx = paint(D.cabBoxes(r, { plinth: false, fit: true, c })); D.explode(r, bx); const o = D.solve(bx, V).filter(b => b.faces.length); return { o, pb: picBounds(o) }; }
function exploded(ex, lines, x, y, w, h) {
  const { o, pb } = ex, R = 2.7, side = 8.5, s = Math.min((w - 2 * side) / (pb[1] - pb[0]), h / (pb[3] - pb[2])), ox = x + w / 2 - (pb[0] + pb[1]) / 2 * s, oy = y + h / 2 + (pb[2] + pb[3]) / 2 * s, m = q => [ox + q[0] * s, oy - q[1] * s];
  let g = polys(o, m, { shade: 1, lw: 0.26 });
  /* which part is seen at each point of the picture (0.3 mm raster, painted in the same order) and how far its nearest edge is */
  const K = 1 / 0.3, X0 = m([pb[0], 0])[0], Y0 = m([0, pb[3]])[1], gw = Math.ceil((pb[1] - pb[0]) * s * K) + 2, gh = Math.ceil((pb[3] - pb[2]) * s * K) + 2, id = new Int32Array(gw * gh).fill(-1);
  o.forEach((b, bi) => b.faces.forEach((f, fi) => { const p = f.pts.map(q => { const a = m(q); return [(a[0] - X0) * K, (a[1] - Y0) * K]; }), v = bi * 8 + Math.min(7, fi); let y0 = Math.max(0, Math.floor(Math.min(...p.map(q => q[1])))), y1 = Math.min(gh - 1, Math.ceil(Math.max(...p.map(q => q[1]))));
    for (let yy = y0; yy <= y1; yy++) { const xs = [], yc = yy + 0.5; for (let i = 0; i < p.length; i++) { const a = p[i], z = p[(i + 1) % p.length]; if ((a[1] > yc) !== (z[1] > yc)) xs.push(a[0] + (yc - a[1]) / (z[1] - a[1]) * (z[0] - a[0])); } xs.sort((a, z) => a - z);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let xx = Math.max(0, Math.ceil(xs[i] - 0.5)); xx <= Math.min(gw - 1, xs[i + 1] - 0.5); xx++) id[yy * gw + xx] = v; } }));
  const dist = new Float32Array(gw * gh), at = (a, z) => a < 0 || z < 0 || a >= gw || z >= gh ? -9 : id[z * gw + a];
  for (let z = 0; z < gh; z++) for (let a = 0; a < gw; a++) { const v = id[z * gw + a]; if (v < 0) continue; dist[z * gw + a] = Math.min(at(a - 1, z) === v ? dist[z * gw + a - 1] + 1 : 0.5, at(a, z - 1) === v ? dist[(z - 1) * gw + a] + 1 : 0.5, at(a - 1, z - 1) === v ? dist[(z - 1) * gw + a - 1] + 1.4 : 0.7, at(a + 1, z - 1) === v ? dist[(z - 1) * gw + a + 1] + 1.4 : 0.7); }
  for (let z = gh - 1; z >= 0; z--) for (let a = gw - 1; a >= 0; a--) { const v = id[z * gw + a]; if (v < 0) continue; dist[z * gw + a] = Math.min(dist[z * gw + a], at(a + 1, z) === v ? dist[z * gw + a + 1] + 1 : 0.5, at(a, z + 1) === v ? dist[(z + 1) * gw + a] + 1 : 0.5, at(a + 1, z + 1) === v ? dist[(z + 1) * gw + a + 1] + 1.4 : 0.7, at(a - 1, z + 1) === v ? dist[(z + 1) * gw + a - 1] + 1.4 : 0.7); }
  const posOf = new Map(); lines.forEach(q => (q.ms || []).forEach(p => posOf.set(p.name, q)));
  const nrOf = o.map(b => { const q = b.p && !b.fit && posOf.get(b.p.name); return q ? q : null; }), segs = [], used = [];
  const clear = (px, py) => segs.every(q => { const dx = q.p[0] - q.a[0], dy = q.p[1] - q.a[1], t = Math.max(0, Math.min(1, ((px - q.a[0]) * dx + (py - q.a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(px - q.a[0] - t * dx, py - q.a[1] - t * dy) > R + 0.7; }) && used.every(q => Math.hypot(px - q[0], py - q[1]) > 2 * R + 0.5);
  const spots = () => { const best = {}; for (let i = 0; i < id.length; i++) { const v = id[i]; if (v < 0) continue; const b = v >> 3; if (!nrOf[b] || (best[b] && dist[i] <= best[b].d)) continue; const px = X0 + (i % gw + 0.5) / K, py = Y0 + (Math.floor(i / gw) + 0.5) / K; if (segs.length && !clear(px, py)) continue; best[b] = { d: dist[i], p: [px, py] }; } return best; };
  const first = spots(), on = [], out = [], done = {}, cand = {};
  o.forEach((b, bi) => { const q = nrOf[bi], z = first[bi]; if (q && z) (cand[q.nr] = cand[q.nr] || []).push({ p: z.p, d: z.d / K }); });
  lines.filter(q => q.nr).forEach(q => { const l = (cand[q.nr] || []).sort((a, b) => b.d - a.d); if (!l.length) return; if (l[0].d < R + 0.2) out.push({ n: q.nr, a: l[0].p, d: l[0].d, dr: q.dr }); done[q.nr] = 1; });
  /* parts too thin or too hidden for their number: a short leader to the nearer edge of the picture, never crossing */
  const cx = x + w / 2, L0 = [], R0 = []; out.sort((a, b) => a.a[1] - b.a[1]).forEach(q => (q.a[0] < cx ? L0 : R0).push(q));
  [[L0, Math.max(x + R, m([pb[0], 0])[0] - 5)], [R0, Math.min(x + w - R, m([pb[1], 0])[0] + 5)]].forEach(([l, px]) => { const ys = spread(l.map(q => Math.max(y + R, Math.min(y + h - R, q.a[1]))), 2 * R + 0.9); const over = ys.length ? Math.max(0, Math.max(...ys) - (y + h - R)) : 0, under = ys.length ? Math.max(0, y + R - Math.min(...ys)) : 0;
    l.forEach((q, i) => { q.p = [px, ys[i] - over + under]; }); });
  L0.concat(R0).forEach(q => { segs.push(q); used.push(q.p); }); const thin = {}; out.forEach(q => { thin[q.n] = 1; });
  { const sp = spots(), got = {}; o.forEach((b, bi) => { const q = nrOf[bi], z = sp[bi]; if (!q || !z || thin[q.nr]) return; if (z.d / K >= R + 0.2) { on.push({ n: q.nr, p: z.p }); got[q.nr] = 1; } });
    o.forEach((b, bi) => { const q = nrOf[bi]; if (q && first[bi] && !thin[q.nr] && !got[q.nr] && first[bi].d / K >= R + 0.2) { got[q.nr] = 1; on.push({ n: q.nr, p: first[bi].p }); } }); }
  L0.concat(R0).forEach(q => { g += ln(q.a, q.p, 0.75, '#fff') + ln(q.a, q.p, 0.25) + `<circle cx="${n2(q.a[0])}" cy="${n2(q.a[1])}" r="0.7" fill="${INK}" stroke="#fff" stroke-width="0.2"/>`; });
  L0.concat(R0).forEach(q => { g += disc(q.p[0], q.p[1], q.n, R); }); on.forEach(q => { g += disc(q.p[0], q.p[1], q.n, R); });
  return { svg: g, s, shown: done }; }

/* ---------- lists ---------- */
const TAPE = [null, '1 0.7', '0.35 0.45'];   // the group's main tape solid, a second one dashed, a third dotted
function edgeIcon(x, y, e, ed) { const w = 7, h = 3.1, t = 0.8, d = q => TAPE[Math.min(2, Math.max(0, (ed || []).indexOf(q)))]; let g = rc(x, y - h / 2, w, h, '#fff', PALE, 0.2); const l = e.l || [], v = e.w || [];
  if (e.L > 0) g += ln([x, y + h / 2], [x + w, y + h / 2], t, INK, d(l[0])); if (e.L > 1) g += ln([x, y - h / 2], [x + w, y - h / 2], t, INK, d(l[1])); if (e.W > 0) g += ln([x + w, y - h / 2], [x + w, y + h / 2], t, INK, d(v[0])); if (e.W > 1) g += ln([x, y - h / 2], [x, y + h / 2], t, INK, d(v[1])); return g; }
const matText = q => (q.mat || '—') + (new RegExp('\\b' + String(n1(q.T)).replace('.', '\\.') + '\\s*mm').test(q.mat || '') ? '' : ' · ' + n1(q.T) + ' mm') + (q.again ? ' (' + L.cont + ')' : '');
const tapeName = t => t === 'KRAŠTAS' ? (lang === 'en' ? 'EDGING' : 'KRAŠTAS') : t;   // no tape chosen in the design
const tapesW = q => q.again || !q.ed.length ? 0 : q.ed.reduce((a, t) => a + tw(tapeName(t), 2.6) + 9.5, 0);
const two = (q, cw) => q.h && !q.again && q.ed.length && tw(matText(q), 2.9, 1) + tapesW(q) + 6 > cw;   // board and tapes do not fit one line: a second line for the tapes
const unitsOf = (col, cw) => col.reduce((a, q) => a + (two(q, cw) ? 1.75 : 1), 0);
function splitCols(lines, n) { if (n < 2) return [lines]; const half = Math.ceil((lines.length + 1) / 2); let k = half; if (lines[k - 1] && lines[k - 1].h) k--; const a = lines.slice(0, k), b = lines.slice(k); if (b.length && !b[0].h) { const h = lines.slice(0, k).filter(q => q.h).pop(); b.unshift(Object.assign({}, h, { again: 1 })); } return [a, b]; }
function partsTable(x, y, w, lines, rh, n) { const gap = 6, cw = (w - (n - 1) * gap) / n, fs = Math.min(3.2, rh * 0.62); let g = '', hmax = 0;
  splitCols(lines, n).forEach((col, ci) => { const X = x + ci * (cw + gap); let Y = y; col.forEach(q => { const by = Y + rh / 2 + fs * 0.36;
      if (q.h) { const t2 = two(q, cw), hh = rh * (t2 ? 1.75 : 1), ty = t2 ? Y + hh * 0.3 : Y + rh / 2; g += rc(X, Y, cw, hh, '#e9e9e9'); const hs = Math.min(fs, 2.9), mt = matText(q); g += txt(X + 1.5, ty + hs * 0.36, clipTo(mt, cw - 3, hs, 1), hs, { b: 1 });
        if (!q.again && q.ed.length) { let tx = t2 ? X + 1.5 : X + cw - tapesW(q) + 1.5; const y2 = t2 ? Y + hh * 0.72 : ty; q.ed.forEach((t0, i) => { const t = tapeName(t0); g += ln([tx, y2], [tx + 5, y2], 0.8, INK, TAPE[Math.min(2, i)]) + txt(tx + 6.2, y2 + 0.95, t, 2.6, { c: '#333' }); tx += tw(t, 2.6) + 9.5; }); }
        Y += hh; return; }
      const r = Math.min(2.3, rh * 0.44); g += (q.nr ? disc(X + 3, Y + rh / 2, q.nr, r) : txt(X + 3, by, '–', fs, { a: 'middle' })) + txt(X + 12.8, by, q.qty + ' ×', fs, { a: 'end', b: q.qty > 1 ? 1 : 0 });
      const sx = X + cw - 10.5, sw = 22, t = n1(q.L) + ' × ' + n1(q.W); g += txt(sx, by, t, fs, { b: 1, a: 'end' }) + (q.e.L + q.e.W ? edgeIcon(X + cw - 8.3, Y + rh / 2, q.e, q.ed) : '');
      const nw = sx - sw - (X + 14.5), nt = q.name, ns = fitSize(nt, nw, fs, 0, 2.5), nn = clipTo(nt, nw, ns), left = nw - tw(nn, ns) - 1.5; g += txt(X + 14.5, by, nn, ns); if (q.code && q.code.replace(/[^A-Z]/gi, '').toUpperCase() !== nt.replace(/[^A-Za-z]/g, '').toUpperCase()) { const cs = 2.2; if (tw(q.code, cs) <= left) g += txt(X + 14.5 + nw, by, q.code, cs, { a: 'end', c: PALE }); }
      g += ln([X, Y + rh], [X + cw, Y + rh], 0.12, HAIR); Y += rh; }); hmax = Math.max(hmax, Y - y); });
  return { svg: g, h: hmax }; }
const tableH = (lines, rh, n, w) => Math.max(...splitCols(lines, n).map(c => unitsOf(c, (w - (n - 1) * 6) / n))) * rh;
function handleIcon(x, y) { return `<path d="M${n2(x - 3)},${n2(y + 1.4)} v-2.6 h6 v2.2" fill="none" stroke="${INK}" stroke-width="0.8" stroke-linejoin="round"/>`; }
function iconKey(s) { if (/Plokštel|\bplate/i.test(s)) return 'plate'; if (/pakabos|\brail\b/i.test(s)) return null; const k = D.hwKind(s); if (k === 'hinge' || s === 'BLUM TIP-ON') return /TIP-ON /i.test(s) ? null : 'hinge'; if (k === 'drawer') return /galas|galerij|TIP-ON/i.test(s) ? null : /TANDEMBOX|MERIVOBOX/i.test(s) ? 'tbx' : /TANDEM\b/i.test(s) ? 'tandem' : 'runner'; if (k === 'leg') return /pėdut|feet/i.test(s) ? 'feet' : 'leg'; if (/varžt|bolt/i.test(s)) return 'bolt'; if (k) return k; if (/LED/i.test(s)) return 'led'; if (/vinut|kabės|nail/i.test(s)) return 'nail'; return null; }
function hwBlock(hw, w, cols) { const cw = w / cols, items = hw.map(h => { const len = /^m\.?$/i.test(h.u || ''); h.qt = len ? '1 ×' : String(h.q).replace('.', lang === 'lt' ? ',' : '.') + ' ×'; const ls = wrap(h.t + (len ? ', ' + Math.round(+h.q * 1000) + '\u00a0mm' : !h.u || /^(vnt|pcs)/i.test(h.u) ? '' : '\u00a0(' + (h.u === 'tube' ? L.tube : L.set) + ')'), cw - 21, 2.9); return { h, ls, H: Math.max(6.4, ls.length * 3.4 + 2.2) }; }), rows = []; for (let i = 0; i < items.length; i += cols) rows.push(items.slice(i, i + cols)); const H = hw.length ? 5 + rows.reduce((a, r) => a + Math.max(...r.map(q => q.H)), 0) : 0;
  return { H, draw(x, y) { let g = head(x, y + 2.8, L.hw), Y = y + 5; rows.forEach(r => { const rh = Math.max(...r.map(q => q.H)); r.forEach((q, i) => { const X = x + i * cw, my = Y + rh / 2; g += ln([X, Y], [X + cw - 2, Y], 0.12, HAIR); g += q.h.handle ? handleIcon(X + 4, my) : D.iconSvg(iconKey(q.h.item), X + 4, my, 5.6) || ''; g += txt(X + 9, my + 1.15, q.h.qt, fitSize(q.h.qt, 8.6, 3.2, 1, 2.5), { b: 1 }); q.ls.forEach((t, k) => { g += txt(X + 18, my + (k - (q.ls.length - 1) / 2) * 3.4 + 1.05, t, 2.9); }); }); Y += rh; }); return g; } }; }
function handBlock(hand, notes, w, fs) { if (!hand.length && !notes.length) return { H: 0, draw: () => '' }; fs = fs || 3.1; const lh = fs * 1.22, make = cw => notes.map(q => ({ nr: q.nr, ls: wrap(q.t, cw - 6 - q.nr.length * 5.4, fs) })).concat(hand.map(q => ({ ls: wrap((q.q ? q.q + ' × ' : '') + q.t, cw - 9.5, fs) }))).map(q => Object.assign(q, { h: Math.max(q.nr ? 5 : 0, q.ls.length * lh) + 1.5 })), sum = l => l.reduce((a, q) => a + q.h, 0);
  let cols = [make(w)], cw = w; if (w > 150 && cols[0].length > 1) { const l = make(w / 2); let k = 1; while (k < l.length && sum(l.slice(0, k)) < sum(l) / 2 - 0.1) k++; const c2 = [l.slice(0, k), l.slice(k)]; if (Math.max(...c2.map(sum)) < sum(cols[0]) - 1) { cols = c2; cw = w / 2; } }
  const H = 7.4 + Math.max(...cols.map(sum));
  return { H, draw(x0, y) { let g = rc(x0, y, w, H, '#fff', INK, 0.5) + rc(x0, y, w, 5.2, INK) + txt(x0 + 2, y + 3.8, L.hand, 3.1, { b: 1, c: '#fff' }); cols.forEach((it, ci) => { const x = x0 + ci * cw; let Y = y + 6.9; it.forEach(q => { let X = x + 5.6; if (q.nr) { X = x + 2; q.nr.forEach(n => { g += disc(X + 2.4, Y + 2.3, n, 2.2); X += 5.4; }); } else g += rc(x + 2, Y + 0.45, 2.3, 2.3, '#fff', INK, 0.3); const off = q.nr ? Math.max(0, (5 - q.ls.length * lh) / 2) : 0; q.ls.forEach((t, k) => { g += txt(X, Y + off + fs * 0.82 + k * lh, t, fs); }); Y += q.h; }); }); return g; } }; }

/* ---------- sheet frame ---------- */
const open = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PW} ${PH}" width="${PW}mm" height="${PH}mm" font-family="${FONT}">` + rc(0, 0, PW, PH, '#fff');
const HEAD = 17, FOOT = 5;
function header(mark, name, sub, dims) { const y = MT, b = 14; let g = rc(MX, y, Math.max(b, tw(mark, 10.5, 1) + 5), b, INK, null, 0, 1); const bw = Math.max(b, tw(mark, 10.5, 1) + 5); g += mark === '#' ? [[3, 2.6, 3.4, 8.8], [7.2, 2.6, 3.8, 3], [7.2, 6.8, 3.8, 4.6]].map(q => rc(MX + (bw - 14) / 2 + q[0], y + q[1], q[2], q[3], 'none', '#fff', 0.9)).join('') : txt(MX + bw / 2, y + b / 2 + 3.75, mark, 10.5, { a: 'middle', b: 1, c: '#fff' });
  const dw = dims ? tw(dims, 7.4, 1) : 0, X = MX + bw + 4, room = CW - bw - 4 - dw - 6, fs = fitSize(name, room, 6.2, 1, 3.6); g += txt(X, y + 6.6, clipTo(name, room, fs, 1), fs, { b: 1 }) + txt(X, y + 12.2, clipTo(sub, room, 3.2), 3.2, { c: MID });
  if (dims) g += txt(PW - MX, y + 7.2, dims, 7.4, { a: 'end', b: 1 }) + txt(PW - MX, y + 12.2, L.wh + ', mm', 3, { a: 'end', c: MID });
  return g + ln([MX, y + b + 1.6], [PW - MX, y + b + 1.6], 0.5); }
function footer(meta, note) { const y = PH - MB; return ln([MX, y - 3.6], [PW - MX, y - 3.6], 0.2, PALE) + txt(MX, y - 0.3, clipTo([meta.company, meta.project, meta.date].filter(Boolean).join('  ·  '), 88, 2.6), 2.6, { c: MID }) + (note ? txt(MX + 92, y - 0.3, clipTo(note, CW - 92 - 24, 2.5), 2.5, { c: MID }) : '') + txt(PW - MX, y - 0.3, `${L.sheet} ${meta.no} / ${meta.of}`, 2.6, { a: 'end', c: MID }); }
function typeOf(c, RM) { if (c.kind === 'box') return L.box; if (c.kind === 'panel') return L.panel; if (c.dishwasher) return L.dish; const v = RM && RM.level ? RM.level(c) : ''; return v === 'wall' ? L.wallc : v === 'tall' ? L.tall : L.base; }

/* ---------- one cabinet = one sheet: every arrangement is tried, the one with the biggest pictures wins ---------- */
function plan(c, r, skipLong) {
  cur = c; r = norm(c, r); const lines = partLines(c, r, skipLong), F = fittings(c, r), notes = autoNotes(c, r, lines), ex = explodedOf(c, r), hasIn = D.cabBoxes(r, { fronts: false }).some(b => b.p && !b.p.free), one = (r.panels || []).length < 2;
  const Y0 = MT + HEAD, Y1 = PH - MB - FOOT, G = 4, pw = ex.pb[1] - ex.pb[0], ph = ex.pb[3] - ex.pb[2]; let best = null;
  const arrs = hasIn ? [[['F', 'I', 'S']], [['F', 'I']], [['F', 'S'], ['I']]] : [[['F', 'S']], [['F']]], hasFr = (r.panels || []).some(isFr); if (!hasFr) arrs.splice(0, 9, [['F', 'S']], [['F']]);
  const vs = arrs.map(a => ({ a, v: views(c, r, a), k: a.flat().includes('S') ? 1 : 0.86 })), gl = vs[0].v.gapLine() ? 6 : 0;
  const HWs = [[62, 1], [74, 1], [CW, 3], [CW, 2]], maxS = (v, w, h) => { let lo = 0, hi = 0.5; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2, z = v.size(m); if (z[0] <= w && z[1] <= h) lo = m; else hi = m; } return lo; };
  for (const nT of [1, 2]) for (const rh of [5.4, 5, 4.6, 4.2]) for (const hfs of [3.1, 2.8, 2.5]) for (const [hw, hc] of HWs) for (const where of ['mid', 'low', 'wide']) {
    if ((where === 'wide') !== (hw === CW)) continue; if (where === 'low' && nT === 2) continue;
    const hb = hwBlock(F.hw, hw, hc), nb = handBlock(F.hand, notes, hw, hfs), right = hb.H + (hb.H && nb.H ? G : 0) + nb.H, tW = where === 'low' ? CW - hw - 6 : nT === 1 ? 124 : CW; if (tW < 100 && nT === 1 && tW < 98) continue; const th = 5 + tableH(lines, rh, nT, tW), low = where === 'low' ? Math.max(th, right) : where === 'wide' ? th + (right ? G + right : 0) : th, zone = Y1 - Y0 - low - G * 1.5; if (zone < 60) continue;
    for (const V of vs) {
      /* pictures one under the other: straight views across the sheet, the exploded one below (fittings beside it) */
      { const ew = where === 'mid' ? CW - hw - 6 : CW, minE = where === 'mid' ? right : 0; for (const f of [0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65]) { const vh = (zone - G) * f - gl, eh = (zone - G) * (1 - f) - 5; if (eh < 30 || eh + 5 < minE) continue; const sv = maxS(V.v, CW, vh), se = Math.min((ew - 17) / pw, eh / ph); add(sv, se, { kind: 'stack', vh: V.v.size(sv)[1] + gl }); } }
      /* side by side: for tall units */
      if (where !== 'mid') for (const f of [0.45, 0.5, 0.55, 0.6, 0.66, 0.72]) { const vw = CW * f, ew = CW - vw - G, sv = maxS(V.v, vw, zone - gl), se = Math.min((ew - 17) / pw, (zone - 5) / ph); add(sv, se, { kind: 'beside', vw }); }
      if (where === 'mid') for (const f of [0.4, 0.45, 0.5, 0.55]) { const vw = CW * f, ew = CW - vw - G, eh = zone - right - G - 5; if (eh < 50 || hw > ew) continue; const sv = maxS(V.v, vw, zone - gl), se = Math.min((ew - 17) / pw, eh / ph); add(sv, se, { kind: 'beside+', vw }); }
      function add(sv, se, o) { if (sv <= 0 || se <= 0) return; const lim = Math.min(sv, 0.16), le = Math.min(se, 0.13), sc = Math.pow(lim, 0.55) * Math.pow(le, 0.45) * V.k * (0.45 + 0.55 * Math.min(1, rh / 5)) * (hfs >= 3 ? 1 : hfs > 2.6 ? 0.97 : 0.93); if (!best || sc > best.sc) best = Object.assign({ sc, sv: Math.min(sv, 0.2), se, V, nT, rh, hw, hc, hfs, where, hb, nb, right, tW, th, low, zone, gl }, o); }
    } }
  return { r, lines, F, notes, ex, best, one }; }
function cabinetSheet(c, nr, P, meta, RM) {
  cur = c; const { r, lines, ex, best: B, one } = P, G = 4, Y0 = MT + HEAD, Y1 = PH - MB - FOOT, d = r.dims, hasDoor = (r.panels || []).some(p => p.role === 'DURYS'); let g = open();
  g += header(String(nr), c.name || L.cab + ' ' + nr, typeOf(c, RM), [d.W, d.H, d.D].map(n1).join(' × '));
  if (one && !(c.extras || []).length) return single(c, nr, P, meta, RM);
  if (!B) return { svg: g + txt(MX, 60, 'Too much for one sheet', 5) + '</svg>', error: 'does not fit' };
  const zoneY = Y0, lowY = Y1 - B.low, gapTxt = B.gl ? B.V.v.gapLine() : ''; let shown = {}, tY = lowY;
  const dry = exploded(ex, lines, 0, 0, 100, 150).shown, tagged = B.V.v.tag(lines, dry);
  const vS = B.V.v.size(B.sv), put = (x, y, w, h) => { g += head(x, y + 2.8, L.expl); const e = exploded(ex, lines, x, y + 5, w, h - 5); g += e.svg; shown = e.shown; };
  if (B.kind === 'stack') { g += B.V.v.draw(MX, zoneY, B.sv, CW); const yv = zoneY + vS[1]; if (gapTxt) g += txt(PW / 2, yv + 2.7, gapTxt, 2.9, { a: 'middle', c: INK }); const ey = yv + B.gl + G, eh = lowY - G * 1.5 - ey, ew = B.where === 'mid' ? CW - B.hw - 6 : CW; g += ln([MX, ey - 1.6], [PW - MX, ey - 1.6], 0.2, PALE); put(MX, ey, ew, eh); if (B.where === 'mid') { const X = MX + ew + 6; g += B.hb.draw(X, ey) + B.nb.draw(X, ey + B.hb.H + (B.hb.H ? G : 0)); } }
  else { const w = B.vw; g += B.V.v.draw(MX, zoneY, B.sv, w); if (gapTxt) { const fs = fitSize(gapTxt, w, 2.9, 0, 2.5); g += txt(MX, zoneY + vS[1] + 2.7, gapTxt, fs); } const X = MX + w + G, ew = CW - w - G, eh = lowY - G * 1.5 - zoneY - (B.kind === 'beside+' ? B.right + G : 0); g += ln([X - G / 2, zoneY + 1], [X - G / 2, lowY - G], 0.2, PALE); put(X, zoneY + 1, ew, eh - 1); if (B.kind === 'beside+') { g += B.hb.draw(X, zoneY + eh + G) + B.nb.draw(X, zoneY + eh + G + B.hb.H + (B.hb.H ? G : 0)); } }
  if (B.where === 'low') { const X = MX + B.tW + 6; g += B.hb.draw(X, lowY) + B.nb.draw(X, lowY + B.hb.H + (B.hb.H ? G : 0)); }
  if (B.where === 'wide' && B.right) { const y = lowY + B.th + G; g += B.hb.draw(MX, y) + B.nb.draw(MX, y + B.hb.H + (B.hb.H ? G : 0)); }
  g += head(MX, tY + 2.8, L.parts) + (lines.some(q => q.e && q.e.L + q.e.W) ? txt(MX + B.tW, tY + 2.8, L.edgeKey, 2.5, { a: 'end', c: MID }) : '') + partsTable(MX, tY + 5, B.tW, lines, B.rh, B.nT).svg;
  g += footer(meta, hasDoor ? L.open : '');
  return { svg: g + '</svg>', info: { kind: B.kind, where: B.where, arr: B.V.a.map(a => a.join('')).join('/'), sv: +B.sv.toFixed(3), se: +B.se.toFixed(3), rh: B.rh, hfs: B.hfs, nT: B.nT, lines: lines.length, notShown: lines.filter(q => q.nr && !q.dr && q.ms.length && !shown[q.nr] && !tagged.includes(q.nr)).map(q => q.nr) } }; }

function single(c, nr, P, meta, RM) { const { r, lines, F, notes } = P, p = r.panels[0], e = p.place ? D.pbox(p) : [[0, p.L], [0, p.T], [0, p.W]], w = e[0][1] - e[0][0], h = e[2][1] - e[2][0], up = Math.max(0, (+c.legH || 0) + e[2][0]), hw = 62, s = Math.min((CW - hw - 40) / w, 150 / (h + up)), x = MX + 24, y = MT + HEAD + 16, yb = y + h * s; let g = open();
  g += header(String(nr), c.name || L.cab + ' ' + nr, typeOf(c, RM), n1(w) + ' × ' + n1(h)).replace(L.wh + ', mm', L.frontWH) + head(x, y - 9.7, L.front) + rc(x, y, w * s, h * s, FILL.front, INK, 0.35);
  ((r.visual || {}).grips || []).forEach(q => { if (q.a && q.b) g += ln([x + (q.a[0] - e[0][0]) * s, y + (e[2][1] - q.a[2]) * s], [x + (q.b[0] - e[0][0]) * s, y + (e[2][1] - q.b[2]) * s], 0.95, INK); });
  g += dimH(y - 4.5, [{ x, v: 0 }, { x: x + w * s, v: w }], { from: y - 0.8 }); const lv = [{ y, v: h + up }, { y: yb, v: up }]; if (up > 1) { lv.push({ y: yb + up * s, v: 0 }); g += ln([x - 12, yb + up * s], [x + w * s + 8, yb + up * s], 0.6) + txt(x + w * s, yb + up * s + 4, L.floor, 2.8, { a: 'end', c: MID }); } g += dimV(x - 7, lv, { from: x - 0.8, out: -1 });
  const hb = hwBlock(F.hw, hw, 1), nb = handBlock(F.hand, notes, hw, 3.1), X = PW - MX - hw; g += hb.draw(X, MT + HEAD + 3) + nb.draw(X, MT + HEAD + 3 + hb.H + (hb.H ? 4 : 0));
  const ty = Math.max(yb + up * s + 14, MT + HEAD + 3 + hb.H + nb.H + 12); g += head(MX, ty + 2.8, L.parts) + txt(MX + 124, ty + 2.8, L.edgeKey, 2.5, { a: 'end', c: MID }) + partsTable(MX, ty + 5, 124, lines, 5.4, 1).svg + footer(meta, '');
  return { svg: g + '</svg>', info: { kind: 'single' } }; }

/* ---------- one wall = one sheet: which cabinet stands where, and the parts that run past one cabinet ---------- */
function longLines(proj, infos, RM, wi, pieces) { const out = [], ids = {}; RM.placed(proj).forEach(o => { if (o.it.wall === wi) ids[o.c.id] = o.i; });
  (pieces || []).forEach(w => { const mine = (w.ids || []).filter(i => ids[i] != null); if (!mine.length || (w.ids || []).length < 2) return; const e = w.eb || {}; out.push({ name: L.worktop, L: w.L, W: w.W, T: w.T, mat: w.mat || '', qty: 1, cabs: w.ids.map(i => ids[i]).filter(v => v != null).map(v => v + 1), e: { L: (e.eb1 ? 1 : 0) + (e.eb2 ? 1 : 0), W: (e.eb3 ? 1 : 0) + (e.eb4 ? 1 : 0), names: [] }, ms: [] }); });
  RM.placed(proj).forEach(o => { if (o.it.wall !== wi) return; const inf = infos[o.i]; if (!inf || !inf.r) return; (inf.r.panels || []).forEach(p => { if (longPart(p, inf.r)) out.push({ name: partName(p, o.c), L: p.L, W: p.W, T: p.T, mat: p.mat || '', qty: 1, cabs: [o.i + 1], e: edgesOf(p), ms: [p] }); }); });
  return out; }
function wallSheet(proj, infos, RM, wi, pieces, meta, many) {
  const Lo = proj.layout, geo = RM.geo(Lo), gw = geo[wi], on = RM.placed(proj).filter(o => o.it.wall === wi).sort((a, b) => a.it.x - b.it.x), mark = 'ABCDEFGH'.charAt(wi); let g = open();
  const it = on.map(o => { cur = o.c; const inf = infos[o.i], r = inf && inf.r && (inf.r.panels || []).length ? norm(o.c, inf.r) : null, bx = r ? paint(D.cabBoxes(r, { worktop: true, far: true })) : [], W = RM.cabW(o.c), H = RM.cabH(o.c), z0 = RM.z0Of(o.c, o.it, Lo); return { o, r, bx, W, H, D: RM.cabD(o.c), z0, x: o.it.x, wallc: RM.level(o.c) === 'wall' }; });
  let x0 = 0, x1 = gw.len, zTop = Math.max(+Lo.roomH || 0, ...it.map(q => q.z0 + q.H + 60)); if (x1 - x0 < 10) x1 = Math.max(...it.map(q => q.x + q.W));
  const sTop = zTop, s = Math.min((CW - 24) / (x1 - x0), 118 / sTop), ox = MX + 4 + (CW - 24 - (x1 - x0) * s) / 2, fy = MT + HEAD + 17 + sTop * s, P = (a, z) => [ox + (a - x0) * s, fy - z * s];
  g += header(many ? mark : '#', meta.project || L.all, many ? L.wall + ' ' + mark : L.list.charAt(0) + L.list.slice(1).toLowerCase(), null);
  g += rc(P(x0, zTop)[0], P(0, zTop)[1], (x1 - x0) * s, zTop * s, '#fafafa', HAIR, 0.2) + ln(P(x0 - 40, 0), P(x1 + 40, 0), 0.6);
  const V = D.viewOrtho('front');
  it.slice().sort((a, b) => (a.wallc ? 1 : 0) - (b.wallc ? 1 : 0)).forEach(q => { const P2 = p => P(q.x + p[0], q.z0 + p[1]); if (q.bx.length) { const lo = q.bx.filter(b => !b.worktop); g += polys(D.solve(lo, V), P2, { lw: 0.25 }); lo.filter(b => b.front && b.p).forEach(b => { const [a0, a1] = b.e[0], [c0, c1] = b.e[2]; if (b.door && b.hingeLeft != null && !shut(q.r && doorOf(q.r, b))) { const h = b.hingeLeft ? a0 : a1, t = b.hingeLeft ? a1 : a0; g += ln(P2([h, c0]), P2([t, (c0 + c1) / 2]), 0.13, PALE, '1.2 0.8') + ln(P2([h, c1]), P2([t, (c0 + c1) / 2]), 0.13, PALE, '1.2 0.8'); } }); }
    else { const a = P(q.x, q.z0 + q.H); g += rc(a[0], a[1], q.W * s, q.H * s, FILL.front, INK, 0.25); } });
  /* worktops: neighbours on one height are drawn as the one piece they are */
  const wts = it.filter(q => q.r && q.r.worktop).map(q => { const w = q.r.worktop; return { a: q.x + w.x0, b: q.x + w.x1, z0: q.z0 + w.z0, z1: q.z0 + w.z1 }; }).sort((a, b) => a.a - b.a), wj = []; wts.forEach(w => { const l = wj[wj.length - 1]; if (l && Math.abs(l.z0 - w.z0) < 0.6 && w.a <= l.b + 0.6) l.b = Math.max(l.b, w.b); else wj.push(Object.assign({}, w)); });
  wj.forEach(w => { const a = P(w.a, w.z1), b = P(w.b, w.z0); g += rc(a[0], a[1], b[0] - a[0], b[1] - a[1], FILL.top, INK, 0.25); });
  it.forEach(q => { const c = P(q.x + q.W / 2, q.z0 + q.H / 2), r = Math.min(4.4, Math.max(2.4, q.W * s / 2 - 0.4)); g += disc(c[0], c[1], q.o.i + 1, r); });
  const chain = wl => { const e = [x0, x1]; it.filter(q => q.wallc === wl).forEach(q => e.push(q.x, q.x + q.W)); return e.filter((v, i, a) => a.findIndex(w => Math.abs(w - v) < 0.5) === i).sort((a, b) => a - b); }, cb = chain(false), cw = chain(true);
  const cs = (list, y, from, up) => dimH(y, list.map(v => ({ x: P(v, 0)[0], v })), { from, up });
  if (cb.length > 2) g += cs(cb, fy + 6, fy + 1, false); g += cs([x0, x1], fy + (cb.length > 2 ? 13.5 : 6), fy + (cb.length > 2 ? 9.5 : 1), false); if (cw.length > 2) g += cs(cw, P(0, zTop)[1] - 5, P(0, zTop)[1] - 1, true);
  const zs = [0]; it.forEach(q => { if (q.wallc) zs.push(q.z0, q.z0 + q.H); else { zs.push(q.z0 + q.H); if (q.r && q.r.worktop) zs.push(q.z0 + q.r.worktop.z1); } }); if (it.some(q => !q.wallc && q.z0 > 1)) zs.push(Math.min(...it.filter(q => !q.wallc && q.z0 > 1).map(q => q.z0)));
  const zl = zs.filter((v, i, a) => a.findIndex(w => Math.abs(w - v) < 0.5) === i).sort((a, b) => a - b), xr = P(x1, 0)[0];   // heights from the floor (what a fitter measures), not steps
  const ph = spread(zl.map(z => P(0, z)[1]), DS + 0.6); zl.forEach((z, i) => { const y = P(0, z)[1]; g += ln([xr + 0.8, y], [xr + 3, y], 0.15, MID) + ln([xr + 3, y], [xr + 6, ph[i]], 0.15, MID) + txt(xr + 6.8, ph[i] + DS * 0.36, n1(z), DS, { b: 1 }); });
  let y = fy + 22; const T1 = [[0, 12], [14, 0], [104, 0], [CW, 0]], rows = it.slice().sort((a, b) => a.o.i - b.o.i), LG = longLines(proj, infos, RM, wi, pieces), room = PH - MB - FOOT - y - (LG.length ? 12 : 6), rh = Math.min(6, room / (rows.length + LG.length + 1)), fs = Math.min(3.4, rh * 0.62);
  g += head(MX, y, L.list) + txt(PW - MX, y, L.size, 2.6, { a: 'end', c: MID }); y += 2;
  rows.forEach(q => { const by = y + rh / 2 + fs * 0.36; g += ln([MX, y], [PW - MX, y], 0.12, HAIR) + disc(MX + 3.2, y + rh / 2, q.o.i + 1, Math.min(2.5, rh * 0.44)) + (() => { const t = q.o.c.name || L.cab + ' ' + (q.o.i + 1), f = fitSize(t, 90, fs, 1, 2.5); return txt(MX + 9, by, clipTo(t, 90, f, 1), f, { b: 1 }); })() + txt(MX + 102, by, typeOf(q.o.c, RM), fs, { c: MID }) + txt(PW - MX, by, [q.W, q.H, q.D].map(n1).join(' × '), fs, { a: 'end', b: 1 }); y += rh; });
  if (LG.length) { y += 7; g += head(MX, y, L.long); y += 2; LG.forEach(q => { const by = y + rh / 2 + fs * 0.36, t = [q.L, q.W, q.T].map(n1).join(' × '); g += ln([MX, y], [PW - MX, y], 0.12, HAIR) + txt(MX, by, clipTo(q.name, 50, fs, 1), fs, { b: 1 }) + txt(MX + 54, by, clipTo(q.mat, 56, fs), fs) + txt(MX + 113, by, L.forCabs + ' ' + q.cabs.join(', '), Math.min(fs, 3), { c: MID }) + txt(PW - MX - 10, by, t, fs, { a: 'end', b: 1 }) + (q.e.L + q.e.W ? edgeIcon(PW - MX - 7.5, y + rh / 2, q.e, q.e.names) : ''); y += rh; }); }
  g += footer(meta, L.open); return { svg: g + '</svg>', names: LG.flatMap(q => q.ms.map(p => p.name)) }; }

function make(proj, infos, opts) {
  lang = opts.lang === 'lt' ? 'lt' : 'en'; L = T[lang]; const RM = opts.RM || root.DBRoom, list = [], pieces = opts.worktops || null;
  try { sheets0({ cabinets: [] }, [], { lang, worktops: pieces, RM: null }); } catch (e) { /* only sets the Builder's own language and worktop pieces */ }
  const meta = { company: ((D.TX[lang] || {}).company || ''), project: opts.project || proj.name || '', date: opts.date || '' }, placed = proj.layout && RM ? RM.placed(proj) : [], cabs = proj.cabinets.map((c, i) => ({ c, i, r: infos[i] && infos[i].r })).filter(q => q.r && (q.r.panels || []).length);
  const walls = placed.length > 1 ? RM.geo(proj.layout).map((g, w) => w).filter(w => placed.some(o => o.it.wall === w)) : [], onWall = {}; if (walls.length) placed.forEach(o => { onWall[o.i] = 1; });
  walls.forEach(w => list.push({ id: 'wall' + w, title: L.wall + ' ' + 'ABCDEFGH'.charAt(w), make: m => wallSheet(proj, infos, RM, w, pieces, m, walls.length > 1) }));
  cabs.forEach(q => { let r = q.r; const wp = r.worktop && pieces ? pieces.find(w => (w.ids || []).includes(q.c.id)) : null, own = r.worktop && (!wp || wp.ids.length < 2 || (!walls.length && wp.ids[0] === q.c.id));
    list.push({ id: 'c' + q.i, cab: q.i, title: L.cab + ' ' + (q.i + 1) + (q.c.name ? ' ' + q.c.name : ''), make: m => { const c = own ? Object.assign({}, q.c, { extras: (q.c.extras || []).concat([{ name: L.worktop, L: wp ? wp.L : r.worktop.L, W: wp ? wp.W : r.worktop.W, T: wp ? wp.T : r.worktop.T, mat: r.worktop.mat, qty: 1, e1: !!r.worktop.edge }]) }) : q.c, P = plan(c, r, !!onWall[q.i]), o = cabinetSheet(c, q.i + 1, P, m, RM); o.names = P.lines.flatMap(z => (z.ms || []).map(p => p.name)); return o; } }); });
  return list.map((sh, k) => { let o; try { o = sh.make(Object.assign({}, meta, { no: k + 1, of: list.length })); } catch (e) { o = { svg: open() + txt(20, 40, 'Error: ' + e.message, 5) + '</svg>', error: String(e && e.stack || e), names: [] }; } return { id: sh.id, cab: sh.cab, title: sh.title, svg: o.svg, names: o.names || [], info: o.info || null, error: o.error || null }; }); }
/* every made part must be on exactly one sheet; returns the names that are missing or repeated */
function check(list, infos) { const n = {}; list.forEach(s => s.names.forEach(q => { n[q] = (n[q] || 0) + 1; })); const all = infos.flatMap(i => i && i.r ? (i.r.panels || []).map(p => p.name) : []); return { parts: all.length, missing: all.filter(q => !n[q]), twice: Object.keys(n).filter(q => n[q] > 1), errors: (all.length ? [] : ['no parts at all']).concat(list.filter(s => s.error).map(s => s.title + ': ' + s.error)) }; }
const html = list => '<!doctype html><meta charset="utf-8"><style>@page{size:' + (list.land ? '297mm 210mm' : '210mm 297mm') + ';margin:0}html,body{margin:0;padding:0}svg.defs{position:absolute;width:0;height:0}svg:not(.defs){display:block;width:' + (list.land ? '297mm;height:210mm' : '210mm;height:297mm') + ';break-after:page;page-break-after:always}svg:last-child{break-after:auto;page-break-after:auto}</style>' + (list.defs || '') + list.map(s => s.svg).join('');
/* the user's own template (asmdraw.js, A4 landscape, in the order of the work) comes first; the sheets above only when it has a problem */
function asm(proj, infos, o) { const lang0 = o.lang === 'en' ? 'en' : 'lt', RM = o.RM || root.DBRoom, un = s => s.replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
  try { sheets0({ cabinets: [] }, [], { lang: lang0, worktops: o.worktops, RM: null }); } catch (e) { /* only sets the Builder's own language */ }
  const l = root.DBAsm.sheets(proj, infos, Object.assign({}, o, { lang: lang0, RM }));
  l.land = true; l.defs = root.DBAsm.defs ? root.DBAsm.defs() : ''; l.forEach(s => { s.names = [...s.svg.matchAll(/<g data-ps="([^"]*)"/g)].flatMap(m => un(m[1]).split('|')).filter(Boolean); s.info = { asm: true }; }); return l; }
/* the ZIP's drawings become these sheets: the page waits (its pdf() promise) until the export script has printed them and hands the
   bytes back with done(); done(null) → the Builder's own A3 drawings, so a final version never goes without drawings */
function install() { const pdf0 = D.pdf; let last = null;
  D.sheets = function (proj, infos, o) { if (o && (o.parts || o.only != null)) return sheets0.apply(D, arguments); let l = null, res = null, why = '';
    if (root.DBAsm) { try { l = asm(proj, infos, o || {}); res = check(l, infos); why = res.errors.concat(res.missing.length ? ['parts on no sheet: ' + res.missing.join(', ')] : [], res.twice.length ? ['parts on two sheets: ' + res.twice.join(', ')] : []).join('; '); } catch (e) { why = String(e && e.stack || e); } if (why) l = null; }
    if (!l) { l = make(proj, infos, o || {}); res = check(l, infos); } last = { args: arguments, res: Object.assign(res, { why }), list: l }; return l; };
  D.pdf = function (list, o) { if (!last || list !== last.list) return pdf0.apply(D, arguments); const w = last; return new Promise(res => { root.WorkshopSheets.job = { html: html(list), res: w.res, info: list.map(s => Object.assign({ t: s.title }, s.info || {})), done: b64 => { root.WorkshopSheets.job = null; if (b64) { const b = atob(b64), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); res(u); } else res(pdf0.call(D, sheets0.apply(D, w.args), o)); } }; }); }; }
const say = lg => { lang = lg === 'lt' ? 'lt' : 'en'; L = T[lang]; };
/* what asmdraw.js takes from here: the fittings by their names, the work done by hand, the parts' names */
const kit = { fittings: (c, r, lg) => { say(lg); return fittings(c, r); }, notes: (c, r, lines, lg) => { say(lg); return autoNotes(c, r, lines); }, name: (p, c) => { say('en'); return partName(p, c || {}); } };
root.WorkshopSheets = { kit, asm, make, check, html, install, job: null };
})(window);
