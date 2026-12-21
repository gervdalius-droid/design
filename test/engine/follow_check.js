// Connectors follow the boards they join: every preset (test/engine/presets.json — the app's presets as normCab makes them)
// with shelves set back 0 / 20 / 75 mm (on pins and fixed), every handle kind (none, VELLO L aluminium / from the board, the
// vertical VELLO channel, HEXA) and the constructions that move boards (standing rails, an inside back set forward, a raised
// bottom, a short bottom, the top between the sides, a plaušas in a rebate): every edge bore meets a face hole in the other
// board, and every connector hole in a face (Ø8 through or deep) has its edge bore. A blind corner under a front rail set back
// (2 mm, behind a VELLO profile) was the one that did not: the rail's holes went back with the rail.
// usage: node test/engine/follow_check.js scratch/engine/engine.js
const E = require(require('path').resolve(process.argv[2]));
const cabs = require('./presets.json');
const P = (p, a, b, c) => { const q = p.place; return [0, 1, 2].map(i => q.o[i] + a * q.u[i] + b * q.v[i] - c * q.n[i]); };
const grips = [null, { type: 'gola', mat: 'alu' }, { type: 'gola', mat: 'board' }, { type: 'gola', mat: 'board', v: true, vSide: 'L' }, { type: 'edge' }];
const mods = [c => {}, c => { c.cnc.rails = Object.assign({}, c.cnc.rails, { front: 'v' }); }, c => { c.cnc.rails = Object.assign({}, c.cnc.rails, { back: 'hv' }); },
  c => { c.cnc.backs = (c.cnc.backs || ['solid']).map(() => 'solid'); c.cnc.backMount = 'inside'; c.cnc.backInset = 30; },
  c => { c.cnc.bottom = 'inside'; c.cnc.bottomZ = 80; }, c => { c.cnc.bottomD = 400; }, c => { c.cnc.top = 'full'; c.cnc.topMount = 'inside'; },
  c => { c.cnc.hdfMount = 'in'; c.cnc.backs = (c.cnc.backs || ['hdf']).map(() => 'hdf'); }];
let n = 0, nBad = 0; const seen = {};
for (const [k, c0] of Object.entries(cabs)) for (const sb of [0, 20, 75]) for (const fixed of [false, true]) for (const g of grips) for (const [mi, m] of mods.entries()) {
  const c = JSON.parse(JSON.stringify(c0)); c.shelfSb = sb; c.grip = g ? Object.assign({}, g) : undefined; m(c);
  (c.sections || []).forEach(s => { if (fixed) { s.shelfMode = 'fixed'; s.shelfAdj = false; } });
  let r; try { r = E.buildCabinet(c, 0, 'S'); } catch (e) { const key = 'THROW ' + k + ' ' + e.message; if (!seen[key]) { seen[key] = 1; console.log(key); } continue; } n++;
  const pts = []; r.panels.forEach(p => { if (!p.place) return; p.holes.forEach(h => pts.push({ p, f: 1, h, w: P(p, h.x, h.y, 0) })); (p.edges || []).forEach(e => { const q = e.edge === 'x0' ? [0, e.pos] : e.edge === 'x1' ? [p.L, e.pos] : e.edge === 'y0' ? [e.pos, 0] : [e.pos, p.W]; pts.push({ p, f: 0, e, w: P(p, q[0], q[1], p.T / 2) }); }); });
  const miss = pts.filter(q => !q.f).filter(e => !pts.some(h => h.f && h.p !== e.p && [0, 1, 2].filter(i => Math.abs(h.w[i] - e.w[i]) < 0.6).length >= 2 && Math.hypot(h.w[0] - e.w[0], h.w[1] - e.w[1], h.w[2] - e.w[2]) < 40));
  const orphan = pts.filter(q => q.f && q.h.d === 8 && (q.h.through || q.h.depth >= 10)).filter(h => !pts.some(e => !e.f && e.p !== h.p && [0, 1, 2].filter(i => Math.abs(h.w[i] - e.w[i]) < 0.6).length >= 2 && Math.hypot(h.w[0] - e.w[0], h.w[1] - e.w[1], h.w[2] - e.w[2]) < 40));
  orphan.forEach(h => { nBad++; const key = 'ORPHAN ' + k + ' ' + (g ? g.type + (g.mat || '') + (g.v ? 'V' : '') : '-') + ' m' + mi + ' ' + h.p.name.split('_').slice(2).join('_'); if (!seen[key]) { seen[key] = 1; console.log(key, 'sb' + sb, fixed ? 'fix' : 'adj', h.w.map(v => Math.round(v * 10) / 10).join(','), h.h.through ? 'thr' : h.h.depth); } });
  miss.forEach(e => { nBad++; const key = k + ' ' + (g ? g.type + (g.mat || '') + (g.v ? 'V' : '') : '-') + ' m' + mi + ' ' + e.p.name.split('_').slice(2).join('_') + ' ' + e.e.edge;
    if (!seen[key]) { seen[key] = 1; const near = pts.filter(h => h.f && h.p !== e.p).map(h => [h, Math.hypot(h.w[0] - e.w[0], h.w[1] - e.w[1], h.w[2] - e.w[2])]).sort((a, b) => a[1] - b[1])[0];
      console.log(key, 'sb' + sb, fixed ? 'fix' : 'adj', 'bore', e.w.map(v => Math.round(v * 10) / 10).join(','), 'nearest hole', near && near[0].p.name.split('_').slice(2).join('_'), near && near[0].w.map(v => Math.round(v * 10) / 10).join(','), near && near[1].toFixed(1)); } });
}
console.log('follow_check: ' + n + ' cabinets, ' + (nBad ? nBad + ' connectors without their pair' : 'every connector meets its pair'));
process.exit(nBad ? 1 : 0);
