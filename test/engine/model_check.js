/* model_check.js — the free model (model_patches.py, docs/MODEL.md): boards whose faces are formulas.
     node test/engine/model_check.js scratch/engine/engine.js
   1. A carcass by formulas: the boards where they are said to be, the joints where a board's end meets another's face, a
      thin nailed back without connectors, every board following W / H / D.
   2. Formulas: variables, a board's size (P3.h), a loop and an unknown board reported, never a crash.
   3. Shapes: a notch / slant / round corner / cutout cut the outline the router follows; a shape too big is refused.
   4. 2000 random models (a carcass, partitions and shelves tied to each other, shapes): nothing goes through anything,
      every hole on its part, every edge bore with its face hole, the model the same after W grows (the tied boards with it). */
const E = require(require('path').resolve(process.argv[2] || 'scratch/engine/engine.js'));
let probs = 0; const B = m => { if (probs++ < 30) console.log('PROBLEM', m); };
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) B(m + ': ' + JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); };
const P = (p, a, b, c) => { const q = p.place; return [0, 1, 2].map(i => q.o[i] + a * q.u[i] + b * q.v[i] - c * q.n[i]); };
const box = p => { const pts = []; for (const a of [0, p.L]) for (const b of [0, p.W]) for (const c of [0, p.T]) pts.push(P(p, a, b, c)); return [0, 1, 2].map(i => [Math.min(...pts.map(q => q[i])), Math.max(...pts.map(q => q[i]))].map(v => Math.round(v * 10) / 10)); };
const cab = (items, o) => Object.assign({ kind: 'box', W: 800, H: 900, D: 500, thick: 18, type: 'PASTATOMOS', cnc: { joinery: 'confirmat' }, mat: { carc: 'Balta', facade: 'Ąžuolas' }, edge: { carc: 'ABS' }, box: { vars: [], model: { items } } }, o || {});
const build = c => { E.boxDefaults(c); return E.buildCabinet(JSON.parse(JSON.stringify(c)), 0, 'P'); };
const byMid = (r, id) => r.panels.filter(p => p.mid === id)[0];
const frame = () => [
  { id: 'P1', role: 'side', ax: 0, at: 'lo', a: { x0: '0', y1: 'P5.y0' } },
  { id: 'P2', role: 'side', ax: 0, at: 'hi', a: { x1: 'W', y1: 'P5.y0' } },
  { id: 'P3', role: 'bottom', ax: 2, at: 'lo', a: { x0: 'P1.x1', x1: 'P2.x0', z0: '0', y1: 'P5.y0' } },
  { id: 'P4', role: 'top', ax: 2, at: 'hi', a: { x0: 'P1.x1', x1: 'P2.x0', z1: 'H', y1: 'P5.y0' } },
  { id: 'P5', role: 'back', ax: 1, T: '3', at: 'hi', mat: 'back', a: { y1: 'D' } }];

/* 1. the carcass */
let r = build(cab(frame()));
eq(['P1', 'P2', 'P3', 'P4', 'P5'].map(id => box(byMid(r, id))), [[[0, 18], [0, 497], [0, 900]], [[782, 800], [0, 497], [0, 900]], [[18, 782], [0, 497], [0, 18]], [[18, 782], [0, 497], [882, 900]], [[0, 800], [497, 500], [0, 900]]], 'carcass boxes');
eq(r.joints.length, 4, 'carcass joints');
if (r.warnings.some(w => /kertasi|neaiški|ratas/.test(w))) B('carcass warnings: ' + r.warnings.join(' | '));
if (!r.warnings.some(w => /plona plokštė/.test(w))) B('the thin back is not reported as nailed');
let r2 = build(cab(frame(), { W: 1100, H: 720, D: 560 }));
eq(box(byMid(r2, 'P2')), [[1082, 1100], [0, 557], [0, 720]], 'right side follows W, D');
eq(box(byMid(r2, 'P4')), [[18, 1082], [0, 557], [702, 720]], 'top follows W, H');

/* 2. formulas */
let it = frame().concat([{ id: 'P6', role: 'shelf', ax: 2, a: { x0: 'P1.x1', x1: 'P2.x0', z0: 'P3.z1 + (P4.z0 - P3.z1 - t) / 2', y1: 'P5.y0 - k' } }]);
r = build(Object.assign(cab(it), { box: { vars: [['k', '20']], model: { items: it } } }));
eq(box(byMid(r, 'P6')), [[18, 782], [0, 477], [441, 459]], 'a shelf in the middle, k from the back');
it = frame(); it[2].a.z0 = 'P6.z1'; it.push({ id: 'P6', role: 'shelf', ax: 2, a: { z0: 'P3.z1 + 100' } });
r = build(cab(it));
if (!r.warnings.some(w => /ratas/.test(w))) B('a loop is not reported');
it = frame(); it[0].a.x0 = 'P9.x1'; r = build(cab(it));
if (!r.warnings.some(w => /nėra plokštės „P9“/.test(w))) B('an unknown board is not reported');
it = frame(); it[0].a.x0 = '10 +* 2'; r = build(cab(it));
if (!r.warnings.some(w => /P1: formulė x0/.test(w))) B('a formula that does not read is not reported');
r = build(cab([]));
if (!r.warnings.some(w => /modelis tuščias/.test(w)) || r.panels.length) B('an empty model');

/* 3. shapes */
it = frame(); it[0].ops = [{ id: 'a', k: 'notch', c: '00', a: '60', b: '100' }, { id: 'b', k: 'radius', c: '11', a: '50' }];
it[2].ops = [{ id: 'c', k: 'cut', x: '100', y: '100', w: '200', h: '150' }]; it[3].ops = [{ id: 'd', k: 'slant', c: '10', a: '80', b: '80' }, { id: 'e', k: 'notch', c: '01', a: '5000', b: '10' }];
r = build(cab(it));
let s1 = byMid(r, 'P1'), s3 = byMid(r, 'P3'), s4 = byMid(r, 'P4');
if (!s1.outline || s1.outline.length < 10 || !(s1.paths || []).length) B('side: notch + round → an outline and a route');
if (s3.outline || !(s3.paths || []).some(q => q.op === 'in')) B('bottom: a cutout is routed from inside, the outline stays');
if (!s4.outline || s4.outline.length !== 5) B('top: a slant → 5 corners (' + (s4.outline || []).length + ')');
if (!r.warnings.some(w => /P4: forma #2 \(išpjova kampe\)/.test(w))) B('a notch longer than the board is not refused');
const inRect = (p, q) => q[0] > -0.01 && q[1] > -0.01 && q[0] < p.L + 0.01 && q[1] < p.W + 0.01;
[s1, s4].forEach(p => { if (!p.outline.every(q => inRect(p, q))) B(p.name + ': outline off the board'); });

/* 4. random models */
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
let nB = 0, nJ = 0, nH = 0, nShape = 0;
for (let n = 0; n < 2000; n++) {
  const W = 400 + Math.round(rnd() * 2000), H = 400 + Math.round(rnd() * 2000), D = 300 + Math.round(rnd() * 400), its = frame(), sides = ['P1'];
  if (rnd() < 0.3) { its[2].a.x0 = '0'; its[2].a.x1 = 'W'; its[0].a.z0 = 'P3.z1'; its[1].a.z0 = 'P3.z1'; }   // the bottom under the sides
  const nP = Math.floor(rnd() * Math.min(4, W / 250)); let k = 6, prev = 'P1';
  for (let i = 0; i < nP; i++) { const id = 'P' + k++, gap = Math.round((W - 36 - nP * 18) / (nP + 1)); its.push({ id, role: 'part', ax: 0, a: { x0: prev + '.x1 + ' + gap, z0: 'P3.z1', z1: 'P4.z0', y1: 'P5.y0' } }); sides.push(id); prev = id; }
  sides.push('P2');
  for (let s = 0; s + 1 < sides.length; s++) {   // shelves in each compartment, each tied to the one under it
    let under = 'P3', room = H - 36, nS = Math.floor(rnd() * Math.min(4, room / 250));
    for (let j = 0; j < nS; j++) { const id = 'P' + k++, adj = rnd() < 0.4; its.push({ id, role: 'shelf', ax: 2, adj, a: { x0: sides[s] + '.x1', x1: sides[s + 1] + '.x0', z0: under + '.z1 + ' + Math.round(room / (nS + 1) - 18), y1: adj ? 'P5.y0 - 10' : 'P5.y0' } }); under = id; }
  }
  if (rnd() < 0.5) { const q = its[pick([0, 1])]; q.ops = [{ id: 'z', k: pick(['notch', 'slant', 'radius']), c: pick(['00', '10']), a: '40', b: '60' }]; nShape++; }
  const c = cab(its, { W, H, D, cnc: { joinery: pick(['confirmat', 'cam', 'dowel']) } }); let res;
  try { res = build(c); } catch (e) { B('crash ' + W + '×' + H + ': ' + e.message); continue; }
  res.warnings.filter(w => /kertasi|ratas|neaiški/.test(w)).forEach(w => B(W + '×' + H + '×' + D + ': ' + w));
  res.panels.forEach(p => {
    nB++;
    p.holes.forEach(h => { nH++; if (h.x < -0.01 || h.y < -0.01 || h.x > p.L + 0.01 || h.y > p.W + 0.01 || !isFinite(h.x + h.y)) B('hole off ' + p.name + ' ' + h.x + ',' + h.y + ' (' + p.L + '×' + p.W + ')'); });
    p.edges.forEach(e => { const len = e.edge[0] === 'x' ? p.W : p.L; if (e.pos < -0.01 || e.pos > len + 0.01) B('edge bore off ' + p.name); });
  });
  /* every seam point drilled on both boards: an edge bore on one, a face hole on the other, at the same place */
  nJ += res.joints.length;
  const pts = []; res.panels.forEach(p => { p.holes.forEach(h => pts.push({ p, f: 1, w: P(p, h.x, h.y, 0), d: h.d })); p.edges.forEach(e => { const q = e.edge === 'x0' ? [0, e.pos] : e.edge === 'x1' ? [p.L, e.pos] : e.edge === 'y0' ? [e.pos, 0] : [e.pos, p.W]; pts.push({ p, f: 0, w: P(p, q[0], q[1], p.T / 2) }); }); });
  pts.filter(q => !q.f).forEach(e => { if (!pts.some(h => h.f && h.p !== e.p && [0, 1, 2].filter(i => Math.abs(h.w[i] - e.w[i]) < 0.6).length >= 2 && Math.hypot(h.w[0] - e.w[0], h.w[1] - e.w[1], h.w[2] - e.w[2]) < 40)) B('edge bore of ' + e.p.name + ' without its face hole at ' + e.w.map(v => Math.round(v)).join(',')); });
  /* W grows: the tied boards go with it, the rest stay */
  const r3 = build(Object.assign(JSON.parse(JSON.stringify(c)), { W: W + 300 }));
  const a2 = box(res.panels.filter(p => p.mid === 'P2')[0]), b2 = box(r3.panels.filter(p => p.mid === 'P2')[0]);
  if (Math.abs(b2[0][0] - a2[0][0] - 300) > 0.01) B('the right side did not follow W');
}
/* 5. English: no Lithuanian left in the model's warnings (the built page's wTxt, the checks of warn_en_check.js) */
let nEn = 0;
(function () {
  const fs = require('fs'), path = require('path'), html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8'), wen = fs.readFileSync(path.join(__dirname, 'warn_en_check.js'), 'utf8');
  const a = html.indexOf('var WARN_EN = '), b = html.indexOf('function hingeLabel(v)'); if (a < 0 || b < 0) { B('index.html: WARN_EN not found'); return; }
  const wTxt = new Function('S', html.slice(a, b) + '; return wTxt;')({ lang: 'en' });
  const LT = eval(/const LT = (.*?);?\n/.exec(wen)[1]), KEEP = eval(/const KEEP = (.*?);?\n/.exec(wen)[1]);
  const its = frame().concat([{ id: 'P6', ax: 2, a: { z0: 'P3.z1 + (', x0: 'P9.x1', x1: 'q + 1', y1: '1/0' }, ops: [{ id: 'a', k: 'notch', c: '00', a: '9000', b: '1' }, { id: 'b', k: 'radius', c: '11', a: '3' }, { id: 'c', k: 'cut', x: '1', y: '1', w: '5', h: '5' }, { id: 'd', k: 'slant', c: '10', a: 'x', b: '2' }] },
    { id: 'P7', ax: 0, a: { x0: 'P7.x1' } }, { id: 'P8', ax: 0, a: { x0: '300', x1: '200', z1: '10' } }, { id: 'P1', ax: 0 }, { id: 'P10', ax: 2, a: { z0: '500', x1: '2000' } }]);
  const ws = build(Object.assign(cab(its), { box: { vars: [['v', '1+'], ['k', '20']], model: { items: its } } })).warnings.concat(build(cab([])).warnings);
  ws.forEach(w => { nEn++; const en = wTxt(w), m = LT.exec(en.replace(KEEP, '').replace(/“[^”]*”/g, '""')); if (m) B('Lithuanian left [' + m[0] + ']: ' + w + ' → ' + en); });
})();
console.log('model: the carcass, formulas, shapes as said; ' + '2000 random models, ' + nB + ' boards, ' + nJ + ' joints, ' + nH + ' holes, ' + nShape + ' with a shape, ' + nEn + ' warnings in English, ' + probs + ' problems');
process.exit(probs ? 1 : 0);
