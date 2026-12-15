// Handles (c.grip, grip_patches.py, docs/GRIPS.md) on the engine as shipped:
//  1. the customer's VELLO cabinets (SolidWorks, Dec 2026) come out to the millimetre: fronts, profiles, channels, the rail behind the L
//  2. random cabinets with every handle: no front overlaps another, the gaps are the handle's, every screw mark lies on its front,
//     every channel is in a side / partition at a profile, its pocket stays within the machine's reach, the hardware matches
//  3. without a handle the fronts are as before (only the front rail moved 2 mm back)
//  4. the vertical channel (UKINE_SALD_GOLA_MED) as drawn; every hole where it was but the cut-off side's (pins back, marks onto the strip)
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

// 1b. the vertical channel from the front board (UKINE_SALD_GOLA_MED: carcass 584 × 2846 × 600, the channel on the left, three doors over each other)
const ukine = (vSide, joinery) => ({ W: 584, H: 2846, D: 600, thick: 18, type: 'ŪKINĖ', cnc: { joinery: joinery || 'confirmat', back: 'none', top: 'full', legs: true, hinges: true, pins: 'row', runnerMarks: true },
  sections: [{ kind: 'doors', fill: true, nDoors: 3, doorSplit: 'h', hinge: 'BLUM LANKSTAI', hingeSide: 'auto', shelves: 3, shelfAdj: true }], grip: vSide ? { type: 'gola', v: true, vSide } : null });
const bx = (r, re) => r.panels.filter(p => re.test(p.name)).map(p => { const b = box(p); return [p.name.split('_').slice(2).join('_'), r1(b[0][0]), r1(b[0][1]), r1(b[1][0]), r1(b[1][1]), r1(b[2][0]), r1(b[2][1])]; });
r = E.buildCabinet(ukine('L'), 0, 'P');
eq(bx(r, /_(KAIRE|DESINE|DUGNAS|VIRSUS|VELLO_V_.*)$/), [['KAIRE', 0, 18, 37, 600, 18, 2828], ['DESINE', 566, 584, 0, 600, 18, 2828], ['DUGNAS', -51, 584, 0, 600, 0, 18], ['VIRSUS', -51, 584, 0, 600, 2828, 2846],
  ['VELLO_V_APACIA', 0, 18, 0, 37, 18, 2828], ['VELLO_V_NUGARA', -51, 0, 19, 37, 18, 2828], ['VELLO_V_SONAS', -69, -51, -19, 600, 0, 2846]], 'UKINE_SALD carcass and channel');
eq(r.visual.doors.map(d => [r1(d.x), r1(d.x + d.w), d.hingeLeft]), [[-19, 581, false], [-19, 581, false], [-19, 581, false]], 'UKINE_SALD doors: over the channel, hinged right');
eq(E.sideWidths(ukine('L')), { L: 69, R: 0 }, 'UKINE_SALD footprint');
/* every hole stays where it was (cabinet coordinates), but the cut-off side's: its front shelf pins 37 further back, its marks in the cut onto the strip */
const holesCab = p => p.holes.map(h => { const q = P(p, h.x, h.y, 0); return [h.face, h.d, h.depth].concat(q.map(r1)).join(','); })
  .concat(p.edges.map(e => { const q = e.edge === 'x0' ? P(p, 0, e.pos, 0) : e.edge === 'x1' ? P(p, p.L, e.pos, 0) : e.edge === 'y0' ? P(p, e.pos, 0, 0) : P(p, e.pos, p.W, 0); return ['E', e.d, e.depth].concat(q.map(r1)).join(','); })).sort();
for (const [vs, jn] of [['L', 'confirmat'], ['R', 'confirmat'], ['L', 'cam'], ['R', 'cam']]) {
  const a = E.buildCabinet(ukine(vs, jn), 0, 'P'), c0 = ukine(null, jn); c0.sections[0].hingeSide = vs === 'L' ? 'right' : 'left'; const b = E.buildCabinet(c0, 0, 'P');
  const sd = vs === 'L' ? 'KAIRE' : 'DESINE', fy = q => +q.split(',')[4];
  b.panels.forEach(p0 => { if (/FASADAS|DURYS/.test(p0.role)) return; const p1 = a.panels.find(p => p.name === p0.name); if (!p1) { B('UKINE ' + vs + ' ' + jn + ': ' + p0.name + ' missing'); return; }
    let want = holesCab(p0), got = holesCab(p1);
    if (p0.role === sd) { const st = a.panels.find(p => /VELLO_V_APACIA/.test(p.name)); got = got.concat(holesCab(st)).sort();
      want = p0.holes.map(h => { const q = P(p0, h.x, h.y, 0); if (h.op === 'pin' && q[1] < 37 + h.d / 2 + 2) q[1] += 37; return [h.face, h.d, h.depth].concat(q.map(r1)).join(','); }).concat(want.filter(x => x[0] === 'E')).sort(); }
    eq(got, want, 'UKINE ' + vs + ' ' + jn + ' holes of ' + p0.name.split('_').slice(2).join('_')); });
  const s1 = a.panels.find(p => p.role === sd); if (s1.holes.some(h => P(s1, h.x, h.y, 0)[1] < 37)) B('UKINE ' + vs + ': a hole left in the cut-off front');
}

{ /* an operation drawn by hand on the cut side and on the longer bottom stays where it was drawn (in the part as it comes out) */
  const c = ukine('L'); c.sketch = { KAIRE: [{ id: 'a', t: 'circle', x: 100, y: 100, r: 2.5, op: 'drill', face: 'A', depth: 10 }], DUGNAS: [{ id: 'b', t: 'circle', x: 50, y: 60, r: 2.5, op: 'drill', face: 'A', depth: 10 }] };
  const q = E.buildCabinet(c, 0, 'P'); for (const k of ['KAIRE', 'DUGNAS']) { const p = q.panels.find(z => z.role === k), h = p.holes.filter(z => z.op === 'sketch');
    eq(h.map(z => [z.x, z.y]), [k === 'KAIRE' ? [100, 100] : [50, 60]], 'UKINE sketch on ' + k); } }

// 2. random cabinets
let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const types = ['bar', 'push', 'edge', 'gola', 'golaV'];
for (let it = 0; it < 2500; it++) {
  const ty = types[it % 5], H = [720, 800, 900, 2100, 2300][Math.floor(rnd() * 5)], W = [300, 450, 600, 800, 1000][Math.floor(rnd() * 5)], cols = W >= 800 && rnd() < 0.4 ? 2 : 1;
  const secs = []; for (let k = 0; k < cols; k++) { const kind = rnd() < 0.55 ? 'drawers' : 'doors';
    secs.push(kind === 'drawers' ? Object.assign(dr(1 + Math.floor(rnd() * 4)), { col: k }) : { kind, col: k, fill: true, nDoors: 1 + Math.floor(rnd() * 2), doorSplit: rnd() < 0.3 ? 'h' : '', hinge: 'BLUM LANKSTAI', shelves: 1 }); }
  const grip = ty === 'golaV' ? { type: 'gola', v: true, vSide: rnd() < 0.5 ? 'L' : 'R' } : { type: ty }; if (rnd() < 0.3) grip.top = 'none'; if (rnd() < 0.2) grip.mat = 'board'; if (rnd() < 0.3) grip.C = [128, 160, 192][Math.floor(rnd() * 3)];
  const c = Object.assign(base(W, H, 560), { cols, sections: secs, grip, type: rnd() < 0.2 ? 'PAKABINAMOS' : 'PASTATOMOS' });
  if (rnd() < 0.3) c.cnc.top = 'full';
  let res; try { res = E.buildCabinet(c, 0, 'P'); } catch (e) { B('THROW ' + ty + ' ' + e.message); continue; } n++;
  const F = res.panels.filter(p => /FASADAS|DURYS/.test(p.role) && !/IMITACIJA|FIKSUOTAS/.test(p.name)).map(p => ({ p, b: box(p) }));
  for (const a of F) for (const b of F) if (a !== b) { const ox = Math.min(a.b[0][1], b.b[0][1]) - Math.max(a.b[0][0], b.b[0][0]), oz = Math.min(a.b[2][1], b.b[2][1]) - Math.max(a.b[2][0], b.b[2][0]);
    if (ox > 0.5 && oz > 0.5) B('OVERLAP ' + ty + ' ' + a.p.name + ' ' + b.p.name); }
  const gH = ty === 'gola' ? 30 : ty === 'edge' ? 4 : 3;
  if (ty === 'golaV') {   // the channel: nothing overlaps it, no hole left in the side's cut-off front, every hole on its part
    const S = res.panels.filter(p => !/FASADAS|DURYS/.test(p.role) && !p.drawerOf && p.place).map(p => ({ p, b: box(p) })), V = S.filter(q => /VELLO_V_|_(KAIRE|DESINE|DUGNAS|VIRSUS)$/.test(q.p.name));
    for (const a of V) for (const b of S) if (a !== b && [0, 1, 2].every(i => Math.min(a.b[i][1], b.b[i][1]) - Math.max(a.b[i][0], b.b[i][0]) > 0.5)) B('V OVERLAP ' + a.p.name + ' ' + b.p.name);
    const sd = res.panels.find(p => p.role === (grip.vSide === 'R' ? 'DESINE' : 'KAIRE')); if (sd && sd.holes.some(h => P(sd, h.x, h.y, 0)[1] < 37)) B('V HOLE IN THE CUT ' + sd.name);
    res.panels.forEach(p => p.holes.forEach(h => { if (h.x < 0 || h.y < 0 || h.x > p.L || h.y > p.W) B('V HOLE OFF ' + p.name + ' ' + h.x + ',' + h.y); }));
    if (!res.panels.some(p => /VELLO_V_SONAS/.test(p.name))) B('V NO OUTER SIDE ' + W + '×' + H);
  }
  for (const a of F) for (const b of F) { const ox = Math.min(a.b[0][1], b.b[0][1]) - Math.max(a.b[0][0], b.b[0][0]), g = b.b[2][0] - a.b[2][1];
    if (ox > 50 && g > 0.5 && g < 60 && Math.abs(g - gH) > 0.05 && a.p.sec === b.p.sec) B('GAP ' + ty + ' ' + r1(g) + ' (' + gH + ')'); }
  F.forEach(f => (f.p.holes || []).filter(h => h.op === 'grip').forEach(h => { if (h.x < 0 || h.y < 0 || h.x > f.p.L || h.y > f.p.W || h.face !== 'A' || !h.mark) B('MARK ' + ty + ' ' + f.p.name + ' ' + h.x + ',' + h.y); }));
  if ((ty === 'bar' || ty === 'edge') && res.visual.grips.length !== F.filter(f => (f.p.holes || []).some(h => h.op === 'grip')).length) B('GRIPS ≠ MARKED FRONTS ' + ty);
  res.panels.forEach(p => (p.paths || []).filter(g => /^VELLO_/.test(g.name)).forEach(g => {
    if (!/^(KAIRE|DESINE|PERTVARA)$/.test(p.role)) B('POCKET ON ' + p.role);
    if (g.pts.some(q => q[0] < -E.R.rout.air || q[1] < -E.R.rout.air || q[0] > p.L + E.R.rout.air || q[1] > p.W + E.R.rout.air)) B('POCKET OUT OF REACH ' + p.name);
    if (g.depth > p.T - E.R.rout.skin + 1e-6) B('POCKET TOO DEEP ' + p.name); }));
  if (ty === 'gola' && !grip.v) { const nP = res.visual.grips.length, hwP = res.hardware.filter(h => /VELLO [LC] profilis/.test(h.item)).reduce((a, h) => a + h.qty, 0), boards = res.panels.filter(p => /^VELLO_/.test(p.name.split('_').slice(2).join('_'))).length;
    if (grip.mat === 'board' ? hwP !== 0 : hwP !== nP) B('VELLO HW ' + hwP + ' vs ' + nP + ' profiles'); }
  if (ty === 'push' && !res.hardware.some(h => /TIP-ON/.test(h.item)) && F.length) B('PUSH WITHOUT TIP-ON');
  res.panels.forEach(p => { if (p.key == null || p.short == null || p.cab == null) B('NOT FINISHED ' + p.name); });   // the boards made for a handle get their key / short name / cabinet too
}
console.log(`grip: the customer's VELLO cabinets as drawn; ${n} random cabinets with handles, ${bad} problems`); process.exit(bad ? 1 : 0);
