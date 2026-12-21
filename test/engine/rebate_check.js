// Įfrezuojamas plaušas (rebate_patches.py): the fibreboard back set into a rebate routed along the back of the sides, the
// bottom and the top (or the flat back rail). For hanging and standing cabinets, 1–3 columns, both joinery kinds, the top and
// the bottom on / between the sides:
//   · the sides run the full depth; the sheet stands 1 mm in from the back, reaching 7 mm into every board around it;
//   · every board it reaches into has a 4 × 8 rebate at its back edge on the inner face, along the whole board, and nothing
//     else stands where the sheet is (shelves, partitions, drawer boxes stop in front of it);
//   · the rebate is routed with the cutter overhanging the edge (one pass, open ends), no hole opens into it;
//   · each edge bore still meets its face hole; nails are no longer listed;
//   · where it cannot be done (standing back rails, only some columns with plaušas, a short bottom) it is nailed as before;
//   · the drawings are made, and the warnings read in English.
// usage: node test/engine/rebate_check.js scratch/engine/engine.js scratch/engine/room.js scratch/engine/drawings.js
global.window = global.window || {};
const E = require(require('path').resolve(process.argv[2])); window.DBEngine = E;
const RM = process.argv[3] ? require(require('path').resolve(process.argv[3])) : null, DR = process.argv[4] ? require(require('path').resolve(process.argv[4])) : null;
let bad = 0, nCab = 0, nReb = 0, nBore = 0; const B = m => { bad++; if (bad < 25) console.log(m); };
const P = (p, a, b, c) => { const q = p.place; return [0, 1, 2].map(i => q.o[i] + a * q.u[i] + b * q.v[i] - c * q.n[i]); };
const box = p => { const m = [[1e9, -1e9], [1e9, -1e9], [1e9, -1e9]]; for (const a of [0, p.L]) for (const b of [0, p.W]) for (const c of [0, p.T]) { const v = P(p, a, b, c); for (let i = 0; i < 3; i++) { m[i][0] = Math.min(m[i][0], v[i]); m[i][1] = Math.max(m[i][1], v[i]); } } return m; };
const ov = (a, b) => [0, 1, 2].map(i => Math.min(a[i][1], b[i][1]) - Math.max(a[i][0], b[i][0]));
const cab = (o) => Object.assign({ id: 'r', name: 'R', type: 'PAKABINAMOS', W: 600, H: 720, D: 312, thick: 18, cols: 1, colW: [], legH: 100, mat: { carc: 'M', facade: 'F' }, edge: { carc: 'E', facade: 'E' },
  cnc: { joinery: 'confirmat', top: 'full', topMount: 'inside', bottom: 'inside', bottomZ: 0, backs: ['hdf'], hdfMount: 'in', legs: false, hinges: true, pins: 'shelf', runnerMarks: true, rails: { front: 'h', back: 'h', bottom: false } },
  sections: [Object.assign(E.newSection('doors'), { fill: true, nDoors: 2, shelves: 2 })] }, o);
const build = c => E.buildCabinet(JSON.parse(JSON.stringify(c)), 0, 'R');

function check(c, tag) {
  nCab++; const r = build(c), D = c.D, rw = E.R.hdf.rebW, rd = E.R.hdf.rebD;
  const hp = r.panels.filter(p => p.role === 'PLAUSAS'); if (hp.length !== 1) return B(tag + ': ' + hp.length + ' plaušo lakštai');
  const hb = box(hp[0]);
  if (Math.abs(hb[1][1] - (D - 1)) > 0.01 || Math.abs(hb[1][0] - (D - rw)) > 0.01) B(tag + ': lakštas ne falce pagal gylį ' + JSON.stringify(hb[1]));
  if (r.hardware.some(h => /vinutės plaušui/.test(h.item))) B(tag + ': vinutės dar sąraše');
  if (r.warnings.some(w => /falcas|neįfrezuojamas/.test(w))) B(tag + ': ' + r.warnings.filter(w => /falcas|neįfrezuojamas/.test(w)).join(' | '));
  const side = r.panels.filter(p => p.role === 'KAIRE' || p.role === 'DESINE');
  side.forEach(s => { if (Math.abs(box(s)[1][1] - D) > 0.01) B(tag + ': šonas ne per visą gylį ' + s.name); });
  let nIn = 0;
  r.panels.forEach(p => {
    if (p === hp[0] || /DURYS|FASADAS/.test(p.role)) return;
    const b = box(p), o = ov(b, hb), gs = (p.grooves || []).filter(g => g.reb);
    if (o.every(v => v > 0.01)) {   // the sheet reaches into it: only inside its rebate
      if (!gs.length) return B(tag + ': lakštas kerta ' + p.name + ' be falco ' + JSON.stringify(o.map(Math.round)));
      nIn++; nReb += gs.length;
      gs.forEach(g => {   // the rebate covers what the sheet takes of the board
        const ax = [0, 2].filter(i => Math.abs(b[i][1] - b[i][0] - p.T) < 0.01)[0], cut = [0, 1, 2].map(i => [Math.max(b[i][0], hb[i][0]), Math.min(b[i][1], hb[i][1])]);
        const pts = []; for (const x of cut[0]) for (const y of cut[1]) for (const z of cut[2]) pts.push([x, y, z]);
        const q = p.place, loc = w => { const d = [w[0] - q.o[0], w[1] - q.o[1], w[2] - q.o[2]]; return [d[0] * q.u[0] + d[1] * q.u[1] + d[2] * q.u[2], d[0] * q.v[0] + d[1] * q.v[1] + d[2] * q.v[2], -(d[0] * q.n[0] + d[1] * q.n[1] + d[2] * q.n[2])]; };
        const inG = pts.every(w => { const l = loc(w), cz = g.face === 'A' ? [0, g.depth] : [p.T - g.depth, p.T]; return l[0] >= g.x0 - 0.01 && l[0] <= g.x1 + 0.01 && l[1] >= g.y0 - 0.01 && l[1] <= g.y1 + 0.01 && l[2] >= cz[0] - 0.01 && l[2] <= cz[1] + 0.01; });
        if (!inG) B(tag + ': lakštas išeina iš falco ' + p.name);
        if (Math.abs(g.depth - rd) > 0.01 || Math.abs(g.y1 - g.y0 - rw) > 0.01 && Math.abs(g.x1 - g.x0 - rw) > 0.01) B(tag + ': falcas ne ' + rw + '×' + rd + ' ' + p.name);
        if (!(Math.abs(g.x0) < 0.01 && Math.abs(g.x1 - p.L) < 0.01) && !(Math.abs(g.y0) < 0.01 && Math.abs(g.y1 - p.W) < 0.01)) B(tag + ': falcas ne per visą detalę ' + p.name);
        void ax;
      });
      /* the program: the rebate as one route with the cutter outside the board, on the face the rebate is on */
      const pr = E.programs(p), txt = pr.files.map(f => f.text).join('\n');
      if (!/PLAUSO_FALCAS/.test(txt)) B(tag + ': falcas ne programoje ' + p.name);
      const mv = [...txt.matchAll(/XL2P X=([-\d.]+) Y=([-\d.]+) Z=-8/g)].map(m => [+m[1], +m[2]]), DY = p.W, DX = p.L;   // the cutting moves: along X (Y the same) or along Y
      const alongX = mv.length && mv.every(m => Math.abs(m[1] - mv[0][1]) < 0.01), c0 = mv.length ? (alongX ? mv[0][1] : mv[0][0]) : 0, span = alongX ? DY : DX;
      if (!mv.length || !(c0 < 0 || c0 > span) || !mv.every(m => Math.abs((alongX ? m[1] : m[0]) - c0) < 0.01)) B(tag + ': freza ne už krašto ' + p.name + ' ' + JSON.stringify(mv.slice(0, 3)));
    } else if (gs.length) B(tag + ': falcas detalėje, kurios lakštas nesiekia ' + p.name);
  });
  if (nIn < 4) B(tag + ': lakštas tik ' + nIn + ' detalėse');
  /* the connectors still meet: each edge bore at a face hole of another part */
  const pts = []; r.panels.forEach(p => { p.holes.forEach(h => pts.push({ p, f: 1, w: P(p, h.x, h.y, 0) })); p.edges.forEach(e => { const q = e.edge === 'x0' ? [0, e.pos] : e.edge === 'x1' ? [p.L, e.pos] : e.edge === 'y0' ? [e.pos, 0] : [e.pos, p.W]; pts.push({ p, f: 0, e, w: P(p, q[0], q[1], p.T / 2) }); }); });
  pts.filter(q => !q.f).forEach(e => { nBore++; if (!pts.some(h => h.f && h.p !== e.p && [0, 1, 2].filter(i => Math.abs(h.w[i] - e.w[i]) < 0.6).length >= 2 && Math.hypot(h.w[0] - e.w[0], h.w[1] - e.w[1], h.w[2] - e.w[2]) < 40))
    B(tag + ': kraštinė skylė be poros ' + e.p.name + ' ' + e.e.edge + ' ' + e.e.pos); });
  return r;
}

/* hanging and standing, the top / bottom on or between the sides, columns, joinery */
for (const J of ['confirmat', 'cam']) for (const W of [300, 600, 900, 1200]) for (const cols of [1, 2, 3]) for (const tm of ['over', 'inside']) for (const bm of ['under', 'inside']) {
  if (W / cols < 300) continue;
  const secs = Array.from({ length: cols }, (_, k) => Object.assign(E.newSection(k % 2 ? 'drawers' : 'doors'), { col: k, fill: true, nDoors: 1, shelves: 1, nDrawers: 2, hw: 'BLUM TANDEMBOX', rail: 270 }));
  check(cab({ W, cols, sections: secs, cnc: Object.assign(cab({}).cnc, { joinery: J, topMount: tm, bottom: bm, backs: Array(cols).fill('hdf') }) }), 'kab ' + [J, W, cols, tm, bm].join(' '));
  const base = cab({ type: 'PASTATOMOS', W, H: 780, D: 555, cols, sections: secs.map(s => Object.assign({}, s, { rail: 500 })), cnc: Object.assign(cab({}).cnc, { joinery: J, top: 'rails', topMount: 'over', bottom: bm, legs: true, backs: Array(cols).fill('hdf') }) });
  check(base, 'past ' + [J, W, cols, bm].join(' '));
  check(Object.assign(JSON.parse(JSON.stringify(base)), { cnc: Object.assign(JSON.parse(JSON.stringify(base.cnc)), { top: 'full', topMount: tm }) }), 'past pilnas ' + [J, W, cols, tm, bm].join(' '));
}
/* a tall one with a raised bottom (the sides reach the floor) */
check(cab({ type: 'ŪKINĖ', W: 600, H: 2100, D: 560, cnc: Object.assign(cab({}).cnc, { topMount: 'over', bottom: 'inside', bottomZ: 100, legs: false }) }), 'aukšta, pakeltas dugnas');

/* where it cannot be done: nailed on the back as before, and said */
const nailed = (c, why, tag) => { const r = build(c), hp = r.panels.filter(p => p.role === 'PLAUSAS'), hb = hp.length && box(hp[0]);
  if (!r.warnings.some(w => w.indexOf('plaušas neįfrezuojamas (' + why) === 0)) B(tag + ': nėra įspėjimo ' + r.warnings.join(' | '));
  if (r.panels.some(p => (p.grooves || []).some(g => g.reb))) B(tag + ': falcas vis tiek padarytas');
  if (!hb || Math.abs(hb[1][1] - c.D) > 0.01) B(tag + ': lakštas ne ant galo'); };
nailed(cab({ type: 'PASTATOMOS', H: 780, D: 555, cnc: Object.assign(cab({}).cnc, { top: 'rails', topMount: 'over', bottom: 'under', rails: { front: 'h', back: 'v', bottom: false } }) }), 'viršuje reikia', 'stati galinė juosta');
nailed(cab({ W: 900, cols: 2, cnc: Object.assign(cab({}).cnc, { backs: ['hdf', 'none'] }) }), 'ne visose', 'viena kolona be nugaros');
nailed(cab({ type: 'PASTATOMOS', H: 780, D: 555, cnc: Object.assign(cab({}).cnc, { top: 'rails', topMount: 'over', bottom: 'under', bottomD: 400 }) }), 'dugnas sutrumpintas', 'trumpas dugnas');
/* nailed by default: as it was */
{ const c = cab({}); delete c.cnc.hdfMount; const r = build(c), hp = r.panels.find(p => p.role === 'PLAUSAS');
  if (!hp || Math.abs(box(hp)[1][1] - c.D) > 0.01 || r.panels.some(p => (p.grooves || []).length) || !r.hardware.some(h => /vinutės plaušui/.test(h.item))) B('prikalamas: pakito'); }

/* the drawings */
if (DR && RM) { const c = cab({}), r = build(c), list = DR.sheets({ name: 'R', cabinets: [c] }, [{ r }], { lang: 'lt', project: 'R', date: '2026-12-21', RM });
  list.forEach(s => { if (s.error) B('brėžinys: ' + s.error.split('\n')[0]); }); }

/* the warnings in English (the built page's wTxt, the checks of warn_en_check.js) */
(function () {
  const fs = require('fs'), path = require('path'), html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8'), wen = fs.readFileSync(path.join(__dirname, 'warn_en_check.js'), 'utf8');
  const a = html.indexOf('var WARN_EN = '), b = html.indexOf('function hingeLabel(v)'); if (a < 0 || b < 0) return B('index.html: WARN_EN nerastas');
  const wTxt = new Function('S', html.slice(a, b) + '; return wTxt;')({ lang: 'en' });
  const LT = eval(/const LT = (.*?);?\n/.exec(wen)[1]), KEEP = eval(/const KEEP = (.*?);?\n/.exec(wen)[1]);
  const ws = ['plaušas neįfrezuojamas (viršuje reikia vienos gulsčios galinės juostos) — prikalamas ant galo', 'plaušas neįfrezuojamas (ne visose kolonose plaušas) — prikalamas ant galo',
    'plaušas neįfrezuojamas (dugnas sutrumpintas) — prikalamas ant galo', 'R_1_KAIRE: plaušo falcas kerta jungčių ar furnitūros skyles — patikrinkite',
    'R_1_KAIRE: plaušo falcas 17 mm per gilus — paliekama 2 mm', 'plaušo falcas tik 3 detalėse iš 4 (šonai, dugnas, viršus) — patikrinkite, ar plaušas laikosi'];
  ws.forEach(w => { const en = wTxt(w), m = LT.exec(en.replace(KEEP, '').replace(/“[^”]*”/g, '""')); if (m) B('lietuviškai liko [' + m[0] + ']: ' + w + ' → ' + en); });
})();

console.log(nCab + ' cabinets, ' + nReb + ' rebates, ' + nBore + ' edge bores — ' + (bad ? bad + ' problems' : 'ok'));
process.exit(bad ? 1 : 0);
