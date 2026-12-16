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
/* two parts' real solids overlap (more than 0.5 mm): no axis of either part separates their corners */
const corners = p => { const o = []; for (const a of [0, p.L]) for (const b of [0, p.W]) for (const c of [0, p.T]) o.push(P(p, a, b, c)); return o; };
const cross = (p, q) => { const A = corners(p), B = corners(q), ax = [[1, 0, 0], [0, 1, 0], [0, 0, 1], q.place.u, q.place.v, q.place.n, p.place.u, p.place.v, p.place.n];
  return ax.every(n => { const pa = A.map(x => x[0] * n[0] + x[1] * n[1] + x[2] * n[2]), pb = B.map(x => x[0] * n[0] + x[1] * n[1] + x[2] * n[2]); return Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb)) > 0.5; }); };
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

/* 3b. doors and drawers on openings: overlay full on a side / bottom / top, half on a partition; hinges on the side, runners on both */
{
  const its = frame().concat([{ id: 'P6', role: 'part', ax: 0, a: { x0: 'W/2 - t/2', z0: 'P3.z1', z1: 'P4.z0', y1: 'P5.y0' } }]);
  const fr = [{ id: 'F1', kind: 'doors', a: { x0: 'P1.x1', x1: 'P6.x0', z0: 'P3.z1', z1: 'P4.z0' } }, { id: 'F2', kind: 'drawers', nf: 3, hw: 'BLUM TANDEMBOX', a: { x0: 'P6.x1', x1: 'P2.x0', z0: 'P3.z1', z1: 'P4.z0' } }];
  const c = cab(its, { W: 1000, H: 800, D: 560, cnc: { joinery: 'confirmat', hinges: true, runnerMarks: true } }); c.box.model.fronts = fr;
  let q = build(c), d = q.visual.doors[0];
  eq(q.visual.doors.map(x => [x.x, x.w, x.z, x.h, x.hingeLeft]), [[3, 495.5, 0, 797, true]], 'the door: full on the side, half on the partition, hinged on the side');
  eq(q.visual.drawers.length, 3, 'three drawers');
  const mk = id => byMid(q, id).holes.filter(h => h.mark).length;
  if (!(mk('P1') >= 4)) B('hinge plate marks on the side: ' + mk('P1'));
  if (!(mk('P6') >= 6 && mk('P2') >= 6)) B('runner marks on the partition and the side: ' + mk('P6') + ', ' + mk('P2'));
  if (!q.panels.some(p => /STALC1_/.test(p.name))) B('the drawer boxes');
  eq(q.box.model.fronts.map(f => [f.id, f.rail]), [['F1', 550], ['F2', 550]], 'runner length: the longest that fits before the back');
  c.W = 1300; q = build(c); eq(Math.round(q.visual.drawers[0].w), 646, 'the drawers follow W');
  c.box.model.fronts = [{ id: 'F1', kind: 'doors', a: { x0: 'P1.x1', x1: 'P1.x1 + 40', z0: 'P3.z1', z1: 'P4.z0' } }]; q = build(c);
  if (!q.warnings.some(w => /modelio anga per maža/.test(w)) || q.visual.doors.length) B('a too small opening');
}

/* 3c. a sloped top (an attic wardrobe): front–back between the sides, the sides cut along its top, drilled at its ends;
   left–right resting on the low side, cut square at its ends to stay inside, joined to a thick back */
const moreW = [];
{
  const its = frame(); its[3].sl = { k: 0, za: 'H', zb: 'H - 400' }; delete its[3].a.z1;
  its[0].ops = [{ id: 'a', k: 'clip', ref: 'P4', f: 'top' }]; its[1].ops = [{ id: 'a', k: 'clip', ref: 'P4', f: 'top' }];
  let q = build(cab(its)), s4 = byMid(q, 'P4'), s1 = byMid(q, 'P1'), G = q.box.model.items.P4.slope;
  if (!s4 || !s4.slope || Math.abs(s4.slope.ang - 38.8) > 0.1) B('the sloped top: ' + JSON.stringify(s4 && s4.slope));
  const bb = box(s4); if (bb[1][0] < -0.01 || bb[1][1] > 497.01 || bb[2][1] > 900.01) B('the sloped top leaves its span: ' + JSON.stringify(bb));
  const top = P(s4, 0, 0, 0), dir = [0, 1, 2].map(i => s4.place.v[i]);   // its top face's front edge is on the line z = 900 - 400·y/497
  if (Math.abs(top[2] - (900 - 400 * top[1] / 497)) > 0.05) B('the sloped top is off its line: ' + top);
  if (!s1.outline || s1.outline.length !== 4 || !s1.outline.some(o => Math.abs(o[0] - 500) < 0.1) || !s1.outline.some(o => Math.abs(o[0] - 900) < 0.1)) B('the side cut along the slope: ' + JSON.stringify(s1.outline));
  eq(q.joints.filter(j => /P4/.test(j.label)).length, 2, 'the sloped top joined to both sides');
  if (s4.edges.length !== 6 || s1.holes.filter(h => h.d === 8).length !== 5) B('the sloped top\'s confirmats: ' + s4.edges.length + ' edge bores, ' + s1.holes.length + ' holes in the side');
  if (q.warnings.some(w => /kertasi|remiasi|galas/.test(w))) B('attic warnings: ' + q.warnings.join(' | '));
  if (!/nuožulni 38.8°/.test(s4.note || '') || !Object.values(s4.eb || {}).some(Boolean)) B('the sloped top: its note and its front edge');
  q = build(cab(its, { H: 1200, W: 1000 })); if (Math.abs(byMid(q, 'P4').slope.ang - 38.8) > 0.1 || box(byMid(q, 'P4'))[0][1] !== 982) B('the sloped top follows W, H');
  /* left–right on a thick back */
  const it2 = [
    { id: 'P1', role: 'side', ax: 0, at: 'lo', a: { x0: '0', y1: 'P5.y0' }, ops: [{ id: 'a', k: 'clip', ref: 'P4', f: 'bottom' }] },
    { id: 'P2', role: 'side', ax: 0, at: 'hi', a: { x1: 'W', y1: 'P5.y0' } },
    { id: 'P3', role: 'bottom', ax: 2, at: 'lo', a: { x0: 'P1.x1', x1: 'P2.x0', z0: '0', y1: 'P5.y0' } },
    { id: 'P4', role: 'top', ax: 2, sl: { k: 1, za: 'H - 400', zb: 'H' }, a: { x0: '0', x1: 'P2.x0', y1: 'P5.y0' } },
    { id: 'P5', role: 'back', ax: 1, at: 'hi', a: { y1: 'D', x0: '0', x1: 'W' }, ops: [{ id: 'a', k: 'clip', ref: 'P4', f: 'top' }] },
    { id: 'P6', role: 'part', ax: 0, a: { x0: '600', y1: 'P5.y0', z0: 'P3.z1' } }];
  q = build(cab(it2, { W: 1200, cnc: { joinery: 'cam' } }));
  const ws = q.warnings.join(' | ');
  if (!/P4 – P1: nuožulni plokštė remiasi į kraštą/.test(ws) || !/P4 – P2: nuožulnios plokštės galas/.test(ws) || !/P4 – P6: kertasi su nuožulnia/.test(ws)) B('left–right warnings: ' + ws);
  if (!q.joints.some(j => j.label === 'P4 – P5' && j.type === 'cam')) B('the sloped top cammed to the back');
  const b4 = box(byMid(q, 'P4')); if (b4[0][0] < -0.01 || b4[0][1] > 1182.01) B('left–right: inside its span ' + JSON.stringify(b4));
  const o1 = byMid(q, 'P1').outline || [], zTop = Math.max(...o1.map(o => o[0]));   // its outline: u along its height
  /* the slope's bottom face over x = 0: 500 − t / cos θ */
  if (Math.abs(zTop - (500 - 18 / Math.cos(Math.atan(400 / 1182)))) > 0.1) B('the low side stops under the slope: ' + JSON.stringify(o1));
  it2[5].ops = [{ id: 'b', k: 'clip', ref: 'P4', f: 'bottom' }]; q = build(cab(it2, { W: 1200 }));
  if (q.warnings.some(w => /P6: kertasi/.test(w)) || !byMid(q, 'P6').outline) B('the partition cut under the slope: ' + q.warnings.join(' | '));
  it2[0].ops = [{ id: 'a', k: 'clip', ref: 'P9', f: 'top' }]; it2[2].ops = [{ id: 'c', k: 'clip', ref: 'P4', f: 'top' }]; q = build(cab(it2, { W: 1200 })); const w3 = q.warnings.join(' | ');
  moreW.push(...q.warnings); it2[3].sl.za = 'q +'; it2.push({ id: 'P7', ax: 2, sl: { k: 0, za: '10', zb: '12' }, a: { x0: '0', x1: '10' } }); moreW.push(...build(cab(it2)).warnings);
  if (!/nuožulnios plokštės „P9“ nėra/.test(w3) || !/gulsčios plokštės pagal nuožulnią nenukerpamos/.test(w3)) B('clip errors: ' + w3);
}

/* 4. random models */
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
let nB = 0, nJ = 0, nH = 0, nShape = 0, nF = 0, nSl = 0;
for (let n = 0; n < 2000; n++) {
  const W = 400 + Math.round(rnd() * 2000), H = 400 + Math.round(rnd() * 2000), D = 300 + Math.round(rnd() * 400), its = frame(), sides = ['P1'];
  if (rnd() < 0.3) { its[2].a.x0 = '0'; its[2].a.x1 = 'W'; its[0].a.z0 = 'P3.z1'; its[1].a.z0 = 'P3.z1'; }   // the bottom under the sides
  if (rnd() < 0.25) { its[3].sl = { k: 0, za: 'H', zb: 'H - ' + Math.round(50 + rnd() * H / 3) }; delete its[3].a.z1; [0, 1].forEach(i => { its[i].ops = [{ id: 's', k: 'clip', ref: 'P4', f: 'top' }]; }); nSl++; }
  const nP = Math.floor(rnd() * Math.min(4, W / 250)); let k = 6, prev = 'P1';
  for (let i = 0; i < nP; i++) { const id = 'P' + k++, gap = Math.round((W - 36 - nP * 18) / (nP + 1)); its.push({ id, role: 'part', ax: 0, a: { x0: prev + '.x1 + ' + gap, z0: 'P3.z1', z1: 'P4.z0', y1: 'P5.y0' } }); sides.push(id); prev = id; }
  sides.push('P2');
  for (let s = 0; s + 1 < sides.length; s++) {   // shelves in each compartment, each tied to the one under it
    let under = 'P3', room = H - 36, nS = Math.floor(rnd() * Math.min(4, room / 250));
    for (let j = 0; j < nS; j++) { const id = 'P' + k++, adj = rnd() < 0.4; its.push({ id, role: 'shelf', ax: 2, adj, a: { x0: sides[s] + '.x1', x1: sides[s + 1] + '.x0', z0: under + '.z1 + ' + Math.round(room / (nS + 1) - 18), y1: adj ? 'P5.y0 - 10' : 'P5.y0' } }); under = id; }
  }
  const fronts = [];
  for (let s = 0; s + 1 < sides.length; s++) if (rnd() < 0.6) {   // a front on the lowest opening of this compartment
    const shs = its.filter(q => q.role === 'shelf' && q.a.x0 === sides[s] + '.x1'), sh = shs.filter(q => !q.adj)[0], kind = rnd() < 0.5 || (shs[0] && shs[0].adj) ? 'doors' : 'drawers';   // drawers only up to the first shelf: not over an adjustable one
    fronts.push({ id: 'F' + (s + 1), kind, nf: kind === 'drawers' ? 1 + Math.floor(rnd() * 3) : '', hw: pick(['BLUM TANDEMBOX', 'BLUM TANDEM', 'BLUM LEGRABOX', 'GTV KULKINIAI H45']), inset: rnd() < 0.2,
      a: { x0: sides[s] + '.x1', x1: sides[s + 1] + '.x0', z0: 'P3.z1', z1: sh ? sh.id + '.z0' : 'P4.z0' } });
  }
  if (rnd() < 0.5) { const q = its[pick([0, 1])]; q.ops = (q.ops || []).concat([{ id: 'z', k: pick(['notch', 'slant', 'radius']), c: pick(['00', '10']), a: '40', b: '60' }]); nShape++; }
  const c = cab(its, { W, H, D, cnc: { joinery: pick(['confirmat', 'cam', 'dowel']), hinges: true, runnerMarks: true } }); c.box.model.fronts = fronts; nF += fronts.length; let res;
  try { res = build(c); } catch (e) { B('crash ' + W + '×' + H + ': ' + e.message); continue; }
  res.warnings.filter(w => /modelio plokštės kertasi|ratas|neaiški|netinka/.test(w)).forEach(w => B(W + '×' + H + '×' + D + ': ' + w));
  res.panels.forEach(p => {
    nB++;
    p.holes.forEach(h => { nH++; if (h.x < -0.01 || h.y < -0.01 || h.x > p.L + 0.01 || h.y > p.W + 0.01 || !isFinite(h.x + h.y)) B('hole off ' + p.name + ' ' + h.x + ',' + h.y + ' (' + p.L + '×' + p.W + ')'); });
    p.edges.forEach(e => { const len = e.edge[0] === 'x' ? p.W : p.L; if (e.pos < -0.01 || e.pos > len + 0.01) B('edge bore off ' + p.name); });
  });
  res.panels.filter(p => p.frontOf != null).forEach(f => { const fb = box(f); res.panels.filter(p => p.mid).forEach(p => { const pb = box(p); if (p.slope ? cross(f, p) : [0, 1, 2].every(i => Math.min(fb[i][1], pb[i][1]) - Math.max(fb[i][0], pb[i][0]) > 0.5)) B("front " + f.name + " through " + p.mid + " (" + W + "×" + H + ") " + JSON.stringify([fb, pb])); }); });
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
  const ws = build(Object.assign(cab(its), { box: { vars: [['v', '1+'], ['k', '20']], model: { items: its } } })).warnings.concat(build(cab([])).warnings, moreW);
  ws.forEach(w => { nEn++; const en = wTxt(w), m = LT.exec(en.replace(KEEP, '').replace(/“[^”]*”/g, '""')); if (m) B('Lithuanian left [' + m[0] + ']: ' + w + ' → ' + en); });
})();
console.log('model: the carcass, formulas, shapes as said; ' + '2000 random models, ' + nB + ' boards, ' + nJ + ' joints, ' + nH + ' holes, ' + nShape + ' with a shape, ' + nF + ' openings with fronts, ' + nSl + ' sloped tops, ' + nEn + ' warnings in English, ' + probs + ' problems');
process.exit(probs ? 1 : 0);
