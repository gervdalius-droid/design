// 3-D constructions built from a tree of spaces (c.box.space, space_patches.py, docs/SPACES.md): random splits side by side
// and into levels (fixed shelf / adjustable shelf / rail between), sizes as '*', mm, % and formulas of W, H, D, t and own
// variables, spaces filled with shelves, doors, drawers or a rail. Checks:
//  the spaces and the boards between them fill the inside exactly; every partition and shelf of the tree is a part, and every
//  door / drawer space has its fronts (unless the engine warned); no two parts take the same space; everything inside the
//  outline (overlay fronts in front of it); every edge bore meets a face hole and every face connector hole an edge bore;
//  every seam point is drilled; each drawer has level runner marks on both sides and each hinged door its plate marks;
//  holes stay in their parts and programs come out clean; a wider construction keeps every fixed size and the same parts.
// usage: node test/engine/space_check.js engine.js        (python3 tools/patched_engine.py writes it)
const E = require(process.argv[2]);
const P = (p, a, b, c) => { const q = p.place; return [0, 1, 2].map(i => q.o[i] + a * q.u[i] + b * q.v[i] - c * q.n[i]); };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const box = p => { const q = []; for (const a of [0, p.L]) for (const b of [0, p.W]) for (const c of [0, p.T]) q.push(P(p, a, b, c)); return [0, 1, 2].map(i => [Math.min(...q.map(v => v[i])), Math.max(...q.map(v => v[i]))]); };
let bad = 0, cabs = 0, nParts = 0, nLeaf = 0, nFront = 0, nb = 0, pts = 0, nPart = 0, nShelf = 0; const K = {};
const B = m => { bad++; if (bad < 15) console.log(m); const k = m.split(' ').slice(0, 3).join(' '); K[k] = (K[k] || 0) + 1; };
let seed = 29; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; const pick = a => a[Math.floor(rnd() * a.length)];
const HW = ['BLUM TANDEMBOX', 'BLUM MERIVOBOX', 'BLUM TANDEM', 'GTV KULKINIAI H45', 'DTC PASLĖPTI'];
let nid = 0;
function tree(lvl, w, h) {   // w, h: rough size of this space, to keep the random tree buildable
  const id = 'n' + (++nid);
  if (lvl > 2 || rnd() < 0.3 + lvl * 0.15 || (w < 500 && h < 500)) {
    const fr = pick(['', '', 'doors', 'doors', 'drawers']), f = { front:fr };
    if (fr !== 'drawers') f.in = pick(['', 'shelves', 'shelves', 'rail']);
    if (f.in === 'shelves') { f.n = pick([1, 2, 3]); f.adj = rnd() < 0.6; }
    if (f.in === 'rail' && rnd() < 0.5) f.down = pick([60, 80, 200]);
    if (fr === 'doors') { f.nf = pick([0, 1, 2]); f.inset = rnd() < 0.2; }
    if (fr === 'drawers') { f.nf = pick([1, 2, 3]); f.hw = pick(HW); f.inset = rnd() < 0.2; }
    return { id, fill:f };
  }
  const dir = w > h ? (rnd() < 0.75 ? 'v' : 'h') : (rnd() < 0.75 ? 'h' : 'v'), L = dir === 'v' ? w : h;
  const k = Math.max(2, Math.min(pick([2, 2, 3, 4]), Math.floor(L / 280)));
  if (k < 2 || L < 600) return { id, fill:{} };
  const sizes = Array.from({ length:k }, (_, i) => i === 0 ? '*' : pick(['*', '*', '2*', String(Math.round(L / k * 0.8)), Math.round(100 / (k + 1)) + '%', 'a', 'a/2+t', '(' + Math.round(L / (k + 1)) + ')']));
  const each = L / k, kids = sizes.map(() => tree(lvl + 1, dir === 'v' ? each : w, dir === 'h' ? each : h));
  const nd = { id, dir, sizes, kids }; if (dir === 'h') nd.div = pick(['fix', 'fix', 'fix', 'adj']);
  if (rnd() < 0.3) nd.dids = kids.slice(1).map(() => 'd' + (++nid));   // dividers with their own ids
  if (dir === 'h' && rnd() < 0.3) nd.divs = kids.slice(1).map(() => pick(['fix', 'adj']));
  return nd;
}
function built(c) { return E.buildCabinet(JSON.parse(JSON.stringify(c)), 0, 'P'); }
for (let run = 0; run < 1500; run++) {
  const W = pick([600, 900, 1200, 1800, 2400]), H = pick([720, 900, 2100, 2400]), D = pick([400, 560, 600]), t = pick([18, 18, 16, 25]);
  const boards = {}; E.BOX_IDS.forEach(id => { boards[id] = { on:id !== 'front' && (id === 'back' ? rnd() < 0.85 : true), inset:0, T:'' }; });
  const a = Math.round(150 + rnd() * 300);
  const c = { kind:'box', name:'S', W, H, D, thick:t, cnc:{ joinery:pick(['confirmat', 'cam']), hinges:true, hingeFix:pick(['screw', 'press']), facadeT:18, tbFront:'mark', joints:{} },
    box:{ boards, cover:{}, inner:[], fronts:[], vars:[['a', String(a)]], space:tree(0, W, H) }, mat:{ carc:'M', facade:'F' }, edge:{ carc:'E', facade:'EF' } };
  const r = built(c); cabs++;
  const ps = r.panels, sp = r.box.space; nParts += ps.length;
  if (!sp) { B('NO SPACES'); continue; }
  const flagged = r.warnings.some(w => /kertasi|persidengia|kampas|nepavyko/.test(w));
  const squeezed = r.warnings.some(w => /netelpa|per siaura|pritaikyta|sumažintos|neaiški|praleista|per maža/.test(w));
  // 1. the leaves and the boards between them fill the inside (area of the front view)
  const cav = r.box.cavity, leaves = sp.nodes.filter(n => n.leaf); nLeaf += leaves.length;
  const inner = r.box.boards.filter(b => b.kind === 'part' || (b.kind === 'shelf' && String(b.id).indexOf('isd') === 0));
  const area = leaves.reduce((s, n) => s + (n.x1 - n.x0) * (n.z1 - n.z0), 0) + inner.reduce((s, b) => s + (b.ext[0][1] - b.ext[0][0] + (b.adj ? E.R.shelf.clearW : 0)) * (b.ext[2][1] - b.ext[2][0]), 0);
  const cavA = (cav[0][1] - cav[0][0]) * (cav[2][1] - cav[2][0]);
  if (!squeezed && Math.abs(area - cavA) > 2 * sp.nodes.length) B('SPACES DO NOT FILL ' + Math.round(area) + ' / ' + Math.round(cavA));
  leaves.forEach(n => { if (!squeezed && (n.x1 - n.x0 < 59 || n.z1 - n.z0 < 59)) B('TINY SPACE ' + (n.x1 - n.x0) + 'x' + (n.z1 - n.z0)); });
  // 2. the tree's boards are parts; door / drawer spaces have their fronts
  const parts = r.box.boards.filter(b => b.kind === 'part'), shelves = r.box.boards.filter(b => b.kind === 'shelf'); nPart += parts.length; nShelf += shelves.length;
  const wantParts = (function cnt(n) { return n.kids ? (n.dir === 'v' ? n.kids.length - 1 : 0) + n.kids.reduce((s, k) => s + cnt(k), 0) : 0; })(c.box.space);
  if (!squeezed && parts.length !== wantParts) B('PARTITIONS ' + parts.length + ' / ' + wantParts);
  const fr = ps.filter(p => /FASADAS|DURYS/.test(p.role) && !p.drawerOf); nFront += fr.length;
  const fWarn = r.warnings.some(w => /fasad|stalči|anga|žymė|netelpa|ilgesnis|per žem|nėra plokštės|kliūna/.test(w));
  leaves.filter(n => n.fill && (n.fill.front === 'doors' || n.fill.front === 'drawers')).forEach(n => {
    const inside = fr.filter(p => { const b = box(p); return b[0][0] >= n.x0 - 25 && b[0][1] <= n.x1 + 25 && b[2][0] >= n.z0 - 25 && b[2][1] <= n.z1 + 25; });
    if (!inside.length && !fWarn && !squeezed) B('NO FRONT ON ' + n.fill.front + ' SPACE ' + Math.round(n.x1 - n.x0) + 'x' + Math.round(n.z1 - n.z0)); });
  // 3. parts: no overlaps, inside the outline
  const bx = ps.map(box);
  for (let i = 0; i < bx.length; i++) for (let j = i + 1; j < bx.length; j++) {
    const v = bx[i].reduce((s, ri, k) => s * Math.max(0, Math.min(ri[1], bx[j][k][1]) - Math.max(ri[0], bx[j][k][0])), 1);
    if (v > 1e-3 && !flagged && !squeezed) {
      // known, not from spaces (docs/SPACES.md "Known"): a TANDEMBOX drawer's height is chosen from its front, not from the free
      // height of the opening, so in a low opening its back reaches into the board above — test/engine/box_fronts_check.js shows the
      // same 8 times in 2500 constructions without spaces (drawer_patches.py / blum_patches.py)
      if (/TANDEMBOX/.test(JSON.stringify(c.box.space)) && /STALC\d+_GALAS\b/.test(ps[i].name + '|' + ps[j].name)) { K.known = (K.known || 0) + 1; continue; }
      B('OVERLAP ' + ps[i].name + ' ' + ps[j].name); } }   // a squeezed tree (warned: parts skipped, spaces too small) is the user's to fix   // a squeezed tree (warned: parts skipped, spaces too small) is the user's to fix
  bx.forEach((b, i) => { if (b[0][0] < -0.01 || b[0][1] > W + 0.01 || b[1][0] < -18.01 || b[1][1] > D + 0.01 || b[2][0] < -0.01 || b[2][1] > H + 0.01) B('OUTSIDE ' + ps[i].name); });
  // 4. connectors: every edge bore meets its face hole and the other way round; seam points drilled
  const faceHoles = []; ps.forEach(p => p.holes.forEach(h => {
    if ((h.x < -0.01 || h.x > p.L + 0.01 || h.y < -0.01 || h.y > p.W + 0.01) && !squeezed) B('HOLE OUTSIDE PART ' + p.name);
    if (h.mark || h.op || h.d === 15 || p.drawerOf) return; const n = p.place.n;
    (h.through ? ['A', 'B'] : [h.face]).forEach(f => faceHoles.push({ p, h, pt:f === 'A' ? P(p, h.x, h.y, 0) : P(p, h.x, h.y, p.T), n:f === 'A' ? n : n.map(v => -v), used:false })); }));
  ps.filter(p => !p.drawerOf).forEach(p => p.edges.forEach(e => { nb++; let a2, b2, out; const u = p.place.u, v = p.place.v;
    if (e.edge === 'x0') { a2 = 0; b2 = e.pos; out = u.map(x => -x); } else if (e.edge === 'x1') { a2 = p.L; b2 = e.pos; out = u; } else if (e.edge === 'y0') { a2 = e.pos; b2 = 0; out = v.map(x => -x); } else { a2 = e.pos; b2 = p.W; out = v; }
    const pt = P(p, a2, b2, p.T / 2), m = faceHoles.find(f => f.p !== p && dist(f.pt, pt) < 0.6 && f.n.every((x, i) => Math.abs(x + out[i]) < 1e-6));
    if (!m) B('EDGE BORE MEETS NOTHING ' + p.name + ' ' + e.edge); else m.used = true; }));
  faceHoles.filter(f => !f.used && !(f.h.through && faceHoles.some(g => g !== f && g.h === f.h && g.used))).forEach(f => B('FACE HOLE WITHOUT EDGE BORE ' + f.p.name));
  const spots = []; ps.forEach(s => s.edges.forEach(e => { let a2, b2; if (e.edge === 'x0') { a2 = 0; b2 = e.pos; } else if (e.edge === 'x1') { a2 = s.L; b2 = e.pos; } else if (e.edge === 'y0') { a2 = e.pos; b2 = 0; } else { a2 = e.pos; b2 = s.W; } spots.push(P(s, a2, b2, s.T / 2)); }));
  r.seams.forEach(sm => { const j = r.joints.find(x => x.key === sm.key); if (!j) { B('SEAM WITHOUT JOINT'); return; }
    j.pos.concat(j.dowels || []).forEach(a2 => { pts++; const q = sm.o.map((v, i) => v + a2 * sm.d[i]); if (!spots.some(s => dist(s, q) < 0.6)) B('SEAM POINT NOT DRILLED ' + sm.key); }); });
  // 5. hardware marks: runners level on both sides, hinge plates by their cups
  const vert = ps.filter(p => !p.drawerOf && /KAIRE|DESINE|PERTVARA/.test(p.role));
  const marksW = vert.flatMap(p => p.holes.filter(h => h.mark && h.d === 5).map(h => ({ p, w:P(p, h.x, h.y, h.face === 'A' ? 0 : p.T), op:h.op })));
  (r.visual.drawers || []).forEach(f => { const rt = E.R.runner[f.hw]; if (!rt || fWarn) return;
    const near = marksW.filter(m => !m.op && m.w[2] > f.bottom - 60 && m.w[2] < f.bottom + f.h);
    const lft = near.filter(m => Math.abs(m.w[0] - f.ox0) < 0.05), rgt = near.filter(m => Math.abs(m.w[0] - f.ox1) < 0.05);
    if (lft.length < 2 || rgt.length < 2) B('FEW RUNNER MARKS ' + f.hw + ' ' + lft.length + '/' + rgt.length);
    const key = m => Math.round(m.w[1]) + ':' + Math.round(m.w[2]), ks = new Set(lft.map(key));
    if (rgt.some(m => !ks.has(key(m)))) B('RUNNER MARKS NOT LEVEL ' + f.hw); });
  (r.visual.doors || []).forEach(d => { if (!d.hinged || fWarn) return;
    d.ys.forEach(y => { const z = d.z + y, pl = marksW.filter(m => m.op === 'hinge' && Math.abs(m.w[0] - d.hx) < 0.05 && Math.abs(Math.abs(m.w[2] - z) - E.R.hinge.plateSpacing / 2) < 0.05);
      if (pl.length < 2) B('HINGE PLATE MARKS ' + pl.length); }); });
  // every divider the drawing knows is a board, with the type asked
  sp.nodes.forEach(n => (n.divs || []).forEach(d => { const b = r.box.boards.find(x => x.id === d.id); if (!b && !squeezed) B('DIVIDER WITHOUT BOARD ' + d.id); if (b && !!b.adj !== !!d.adj) B('DIVIDER TYPE ' + d.id); }));
  // rails: one per rail space, inside it, in the pictures and in the hardware list
  const railSp = leaves.filter(n => n.fill && n.fill.in === 'rail' && n.fill.front !== 'drawers' && n.x1 - n.x0 >= 60 && n.z1 - n.z0 >= 60), vr = (r.visual.rails || []);
  if (vr.length !== railSp.length) B('RAILS ' + vr.length + ' / ' + railSp.length);
  vr.forEach(q => { const n = railSp.find(x => x.id === q.sp); if (!n || q.z <= n.z0 || q.z >= n.z1 || q.x0 !== n.x0 || q.x1 !== n.x1 || !(q.y > 0 && q.y < D)) B('RAIL OUT OF ITS SPACE'); });
  const nTube = r.hardware.filter(h => /^Pakabos vamzdis/.test(h.item)).reduce((s, h) => s + h.qty, 0); if (nTube !== vr.length) B('RAIL HARDWARE ' + nTube + ' / ' + vr.length);
  // 6. programs
  ps.forEach(p => { const pr = E.programs(p); pr.warnings.forEach(w => { if (/NEPROGRAMUOTA/.test(w) && !/netelpa|pasukti 90/.test(w)) B('PROGRAM ' + w); }); });
  if (new Set(ps.map(p => p.short)).size !== ps.length) B('DUPLICATE SHORT NAMES');
  // 7. parametric: 300 mm wider — the same parts, every fixed size kept, the board ids (and so the joint settings) the same
  if (!squeezed && !fWarn && !flagged) {
    const c2 = JSON.parse(JSON.stringify(c)); c2.W = W + 300; const r2 = built(c2);
    const sq2 = r2.warnings.some(w => /netelpa|per siaura|pritaikyta|sumažintos|praleista|per maža/.test(w));
    if (!sq2) {
      const ids = b => b.box.boards.map(x => x.id).sort().join(',');
      if (ids(r) !== ids(r2)) B('WIDER: OTHER BOARDS');
      const nonDoor = x => x.panels.filter(p => p.role !== 'DURYS').length;   // doors left to choose ('n' 0) go from 1 to 2 when a space gets wider than 600
      if (nonDoor(r2) !== nonDoor(r)) B('WIDER: PART COUNT ' + nonDoor(r) + ' → ' + nonDoor(r2));
      const byId = {}; r2.box.space.nodes.forEach(n => byId[n.id] = n);
      (function fixedKept(n) { if (!n.kids) return; n.kids.forEach((k, i) => { const s = String(n.sizes[i]);
        if (n.dir === 'v' && /^\(?\d+\)?$/.test(s)) { const a1 = sp.nodes.find(x => x.id === k.id), b1 = byId[k.id]; if (a1 && b1 && Math.abs((a1.x1 - a1.x0) - (b1.x1 - b1.x0)) > 0.11) B('WIDER: FIXED SIZE MOVED ' + s); }
        fixedKept(k); }); })(c.box.space);
    }
  }
}
console.log(`${K.known ? K.known + ' known TANDEMBOX-back overlaps (drawer height from the front, not from spaces), ' : ''}${cabs} constructions from spaces, ${nLeaf} spaces, ${nPart} partitions, ${nShelf} shelves, ${nFront} fronts, ${nParts} parts, ${nb} edge bores, ${pts} seam points, ${bad} problems`);
if (bad) console.log(JSON.stringify(K));
process.exit(bad ? 1 : 0);
