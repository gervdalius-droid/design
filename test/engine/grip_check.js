// Handles (c.grip, grip_patches.py, docs/GRIPS.md) on the engine as shipped:
//  1. the customer's VELLO cabinets (SolidWorks, Dec 2026) come out to the millimetre: fronts, profiles, channels, the rail behind the L
//  2. random cabinets with every handle: no front overlaps another, the gaps are the handle's, every screw mark lies on its front,
//     every channel is in a side / partition at a profile, its pocket stays within the machine's reach, the hardware matches
//  3. without a handle the fronts are as before (only the front rail moved 2 mm back)
const E = require(process.argv[2] || '../../scratch/engine/engine.js');
const P = (p, a, b, c) => { const q = p.place; return [0, 1, 2].map(i => q.o[i] + a * q.u[i] + b * q.v[i] - c * q.n[i]); };
const box = p => { const pts = []; for (const a of [0, p.L]) for (const b of [0, p.W]) for (const c of [0, p.T]) pts.push(P(p, a, b, c)); return [0, 1, 2].map(i => [Math.min(...pts.map(q => q[i])), Math.max(...pts.map(q => q[i]))]); };
const r1 = v => Math.round(v * 10) / 10;
let bad = 0, n = 0; const B = m => { bad++; if (bad < 15) console.log(m); };
const base = (W, H, D) => ({ W, H, D, thick: 18, cnc: { joinery: 'confirmat', back: 'none', top: 'rails', rails: { front: 'h', back: 'h' }, legs: true, hinges: true, pins: 'off', runnerMarks: true } });
const dr = (k, fh) => ({ kind: 'drawers', fill: true, nDrawers: k, hw: 'BLUM TANDEMBOX', rail: 500, frontH: fh || {} });
const fr = r => r.panels.filter(p => /FASADAS|DURYS/.test(p.role)).map(p => { const b = box(p); return [r1(b[2][0]), r1(b[2][1])]; }).sort((a, b) => a[0] - b[0]);
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) B(m + ': ' + JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); };

// 1. the models
let r = E.buildCabinet(Object.assign(base(874, 800, 572), { sections: [dr(3, { 0: 155, 1: 275 })], grip: { type: 'gola' } }), 0, 'P');
eq(fr(r), [[0, 275], [305, 580], [610, 765]], '3xT fronts');
eq(r.visual.grips.map(q => [q.kind, r1(q.x0), r1(q.x1), r1(q.z0), r1(q.z1)]), [['C', 0, 874, 254, 326], ['C', 0, 874, 559, 631], ['L', 0, 874, 744, 800]], '3xT profiles');
const rail = r.panels.find(p => p.role === 'JUOSTA_PRIEKIS'); eq(r1(box(rail)[1][0]), 26, '3xT front rail behind the L (24 + 2)');
const side = r.panels.find(p => p.role === 'KAIRE'); if (!side.outline || side.outline.length !== 14) B('3xT side outline ' + JSON.stringify(side.outline));
if ((side.paths || []).filter(g => /^VELLO_/.test(g.name)).length < 3) B('3xT side: VELLO pockets missing');
eq(r.hardware.filter(h => /VELLO/.test(h.item)).map(h => h.item + ' ' + h.qty).sort(), ['VELLO C profilis L=874 2', 'VELLO L profilis L=874 1', 'VELLO laikiklių komplektas PA-MOUNT-GL-00 3'], '3xT hardware');
r = E.buildCabinet(Object.assign(base(600, 700, 582), { sections: [dr(2)], grip: { type: 'gola', top: 'none' } }), 0, 'P');
eq(fr(r), [[0, 332.5], [362.5, 695]], '2xT fronts'); eq(r.visual.grips.map(q => [q.kind, r1(q.z0), r1(q.z1)]), [['C', 311.5, 383.5]], '2xT profile');
r = E.buildCabinet(Object.assign(base(263, 800, 500), { sections: [{ kind: 'cargo', fill: true, cargoHw: 'CARGO' }], grip: { type: 'gola' } }), 0, 'P');
eq(fr(r), [[0, 765]], 'cargo front'); eq(r.visual.grips.map(q => [q.kind, r1(q.x1 - q.x0)]), [['L', 263]], 'cargo L');
r = E.buildCabinet(Object.assign(base(600, 800, 600), { sections: [dr(2)], grip: { type: 'gola', mat: 'board' } }), 0, 'P');
eq(fr(r), [[0, 367.5], [397.5, 765]], 'KAIT_2xT board fronts');
eq(r.panels.filter(p => /VELLO_/.test(p.name)).map(p => { const b = box(p); return [p.name.split('_').slice(-1)[0], r1(b[0][1] - b[0][0]), r1(b[1][0]), r1(b[1][1]), r1(b[2][0]), r1(b[2][1])]; }),
  [['APACIA', 600, 0, 37, 333.5, 351.5], ['NUGARA', 600, 19, 37, 351.5, 413.5], ['VIRSUS', 600, 0, 37, 413.5, 431.5], ['APACIA', 600, 0, 37, 731, 749], ['NUGARA', 600, 19, 37, 749, 800]], 'KAIT_2xT board strips');
if (r.panels.some(p => p.role === 'JUOSTA_PRIEKIS')) B('KAIT_2xT board: a front rail under the L block');
r = E.buildCabinet(Object.assign(base(874, 800, 572), { sections: [dr(3)] }), 0, 'P');
eq(fr(r), [[0, 263], [266, 529], [532, 795]], 'no handle: fronts as before'); eq(r1(box(r.panels.find(p => p.role === 'JUOSTA_PRIEKIS'))[1][0]), 2, 'no handle: rail 2 mm back');

// 2. random cabinets
let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const types = ['bar', 'push', 'edge', 'gola'];
for (let it = 0; it < 2500; it++) {
  const ty = types[it % 4], H = [720, 800, 900, 2100, 2300][Math.floor(rnd() * 5)], W = [300, 450, 600, 800, 1000][Math.floor(rnd() * 5)], cols = W >= 800 && rnd() < 0.4 ? 2 : 1;
  const secs = []; for (let k = 0; k < cols; k++) { const kind = rnd() < 0.55 ? 'drawers' : 'doors';
    secs.push(kind === 'drawers' ? Object.assign(dr(1 + Math.floor(rnd() * 4)), { col: k }) : { kind, col: k, fill: true, nDoors: 1 + Math.floor(rnd() * 2), doorSplit: rnd() < 0.3 ? 'h' : '', hinge: 'BLUM LANKSTAI', shelves: 1 }); }
  const grip = { type: ty }; if (rnd() < 0.3) grip.top = 'none'; if (rnd() < 0.2) grip.mat = 'board'; if (rnd() < 0.3) grip.C = [128, 160, 192][Math.floor(rnd() * 3)];
  const c = Object.assign(base(W, H, 560), { cols, sections: secs, grip, type: rnd() < 0.2 ? 'PAKABINAMOS' : 'PASTATOMOS' });
  if (rnd() < 0.3) c.cnc.top = 'full';
  let res; try { res = E.buildCabinet(c, 0, 'P'); } catch (e) { B('THROW ' + ty + ' ' + e.message); continue; } n++;
  const F = res.panels.filter(p => /FASADAS|DURYS/.test(p.role) && !/IMITACIJA|FIKSUOTAS/.test(p.name)).map(p => ({ p, b: box(p) }));
  for (const a of F) for (const b of F) if (a !== b) { const ox = Math.min(a.b[0][1], b.b[0][1]) - Math.max(a.b[0][0], b.b[0][0]), oz = Math.min(a.b[2][1], b.b[2][1]) - Math.max(a.b[2][0], b.b[2][0]);
    if (ox > 0.5 && oz > 0.5) B('OVERLAP ' + ty + ' ' + a.p.name + ' ' + b.p.name); }
  const gH = ty === 'gola' ? 30 : ty === 'edge' ? 4 : 3;
  for (const a of F) for (const b of F) { const ox = Math.min(a.b[0][1], b.b[0][1]) - Math.max(a.b[0][0], b.b[0][0]), g = b.b[2][0] - a.b[2][1];
    if (ox > 50 && g > 0.5 && g < 60 && Math.abs(g - gH) > 0.05 && a.p.sec === b.p.sec) B('GAP ' + ty + ' ' + r1(g) + ' (' + gH + ')'); }
  F.forEach(f => (f.p.holes || []).filter(h => h.op === 'grip').forEach(h => { if (h.x < 0 || h.y < 0 || h.x > f.p.L || h.y > f.p.W || h.face !== 'A' || !h.mark) B('MARK ' + ty + ' ' + f.p.name + ' ' + h.x + ',' + h.y); }));
  if ((ty === 'bar' || ty === 'edge') && res.visual.grips.length !== F.filter(f => (f.p.holes || []).some(h => h.op === 'grip')).length) B('GRIPS ≠ MARKED FRONTS ' + ty);
  res.panels.forEach(p => (p.paths || []).filter(g => /^VELLO_/.test(g.name)).forEach(g => {
    if (!/^(KAIRE|DESINE|PERTVARA)$/.test(p.role)) B('POCKET ON ' + p.role);
    if (g.pts.some(q => q[0] < -E.R.rout.air || q[1] < -E.R.rout.air || q[0] > p.L + E.R.rout.air || q[1] > p.W + E.R.rout.air)) B('POCKET OUT OF REACH ' + p.name);
    if (g.depth > p.T - E.R.rout.skin + 1e-6) B('POCKET TOO DEEP ' + p.name); }));
  if (ty === 'gola') { const nP = res.visual.grips.length, hwP = res.hardware.filter(h => /VELLO [LC] profilis/.test(h.item)).reduce((a, h) => a + h.qty, 0), boards = res.panels.filter(p => /^VELLO_/.test(p.name.split('_').slice(2).join('_'))).length;
    if (grip.mat === 'board' ? hwP !== 0 : hwP !== nP) B('VELLO HW ' + hwP + ' vs ' + nP + ' profiles'); }
  if (ty === 'push' && !res.hardware.some(h => /TIP-ON/.test(h.item)) && F.length) B('PUSH WITHOUT TIP-ON');
}
console.log(`grip: the customer's VELLO cabinets as drawn; ${n} random cabinets with handles, ${bad} problems`); process.exit(bad ? 1 : 0);
