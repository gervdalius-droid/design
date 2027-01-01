/* The STEP file (src/lib/step.js): boards of generated and ready-made cabinets, sketched cuts and grooves.
     node test/engine/step_check.js <index.html or engine module> [out-dir] [n]
   Every board must be a closed solid with every hole in it. With out-dir also writes a.step + a.json (the engine's raw parts) for
   test/engine/step_occ.py, which opens the file in FreeCAD and compares each solid with one cut there from the raw parts. */
const fs = require('fs'), path = require('path'), ST = require('../../src/lib/step.js');
let f = process.argv[2], E; if (/\.html$/.test(f)) { const h = fs.readFileSync(f, 'utf8'), a = h.indexOf('function buildCabinet'), b = h.lastIndexOf('(function (root)', a), c = h.indexOf('\n', h.indexOf('})(', h.indexOf('DBEngine = ', a))), m = { exports: {} }; new Function('module', 'exports', h.slice(b, c + 1))(m, m.exports); E = m.exports; } else E = require(path.resolve(f));
const OUT = process.argv[3], N = +process.argv[4] || 300; let seed = +process.argv[5] || 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
const P = JSON.parse(fs.readFileSync(path.join(__dirname, 'presets.json'))), cabs = Object.values(P);
for (let i = 0; i < N; i++) { const type = pick(['PASTATOMOS', 'PAKABINAMOS', 'ŪKINĖ']), hung = type === 'PAKABINAMOS', c = E.newCabinet();
  Object.assign(c, { type, W: pick([300, 400, 600, 800, 900]), H: hung ? pick([720, 780, 900]) : type === 'ŪKINĖ' ? 2100 : pick([720, 780]), D: hung ? pick([300, 330, 350]) : pick([560, 580]), thick: pick([18, 16]) });
  c.cnc = Object.assign(E.cncDefaults(c), { joinery: pick(['cam', 'confirmat']), bottom: pick(['under', 'inside']), top: pick(['full', 'rails']), legs: !hung, back: pick(['none', 'top', 'groove', 'inside']), hinges: true, runnerMarks: true }); c.mat = { carc: 'K', facade: 'F' }; c.edge = { carc: 'E' };
  c.sections = [Object.assign(E.newSection(pick(['doors', 'drawers', 'open'])), { fill: true, nDoors: pick([1, 2]), shelves: pick([0, 1, 2]), shelfAdj: rnd() < 0.6, nDrawers: pick([2, 3]), hw: pick(['BLUM TANDEMBOX', 'BLUM MERIVOBOX', 'GTV KULKINIAI H45', 'BLUM TANDEM']) })];
  if (i % 3 === 0) { const s = []; for (let k = 0; k < 2; k++) s.push(pick([{ t: 'rect', x: 120 + 40 * k, y: 90, w: 97, h: 61, op: 'in', through: true }, { t: 'circle', x: 210, y: 170 + 60 * k, r: 31, op: 'in', through: true }, { t: 'rect', x: -6, y: 200, w: 60, h: 50, op: 'pocket', depth: 7 }, { t: 'poly', pts: [[60, 60], [150, 130], [230, 90]], op: 'on', depth: 5 },
      { t: 'circle', x: 150, y: 150, r: 40, op: 'on', depth: 6, face: 'B' }, { t: 'rect', x: 80, y: 100, w: 70, h: 60, op: 'pocket', depth: 4, face: 'B' }, { t: 'circle', x: 77, y: 133, r: 4, op: 'drill', depth: 9 }])); c.sketch = { KAIRE: s, DESINE: s.slice(0, 1) }; }
  cabs.push(c); }
let nB = 0, nH = 0, left = 0, plain = [], bad = [], raw = [], sketched = 0, t0 = Date.now(); const groups = [];
const dist = (p) => { let v = p.L * p.W * p.T; return v; };
cabs.forEach((c, i) => { let r; try { r = E.buildCabinet(c, i, 'T' + i); } catch (e) { return; } const parts = [];
  r.panels.forEach(p => { if (!p.place) return; const s = ST.panelSpec(p, E), b = ST.board(s.spec); nB++; nH += s.spec.holes.length + s.spec.bores.length; left += b.left; if (b.left && left < 12) console.log('  left', b.left, p.name, JSON.stringify(c.sketch && c.sketch[p.key] || '').slice(0, 200)); if (b.plain) plain.push(p.name); if (!b.solid.every(x => x.sound())) bad.push(p.name); if ((p.paths || []).length) sketched++;
    parts.push({ name: p.short || p.name, note: p.mat, color: '#c8b090', at: s.at, solid: b.solid }); raw.push({ n: p.name, L: p.L, W: p.W, T: p.T, outline: p.outline || null, paths: (p.paths || []).length, place: p.place, off: [i % 20 * 1200, -Math.floor(i / 20) * 1500, 0], sol: b.solid.length, holes: s.spec.holes, bores: s.spec.bores, rawH: p.noCnc ? [] : p.holes.map(h => ({ f: h.face, x: h.x, y: h.y, t: h.mark ? 2 : h.depth, th: !!h.through })), rawE: p.noCnc ? [] : p.edges, left: b.left }); });
  groups.push({ name: (i + 1) + ' ' + (c.name || 'Spintelė'), note: '', at: { o: [i % 20 * 1200, -Math.floor(i / 20) * 1500, 0], z: [0, 0, 1], x: [1, 0, 0] }, parts }); });
// by hand: a window, a groove from the edge, a pocket, a counterbore from both faces, a ring groove, a board cut in two
const V = (b, want, n, what) => { const r = ST.board(b), v = ST.volume(r.solid); if (Math.abs(v - want) > 0.5 + want * 2e-6 || r.solid.length !== n || r.plain || !r.solid.every(x => x.sound())) bad.push(what + ' ' + v.toFixed(1) + ' / ' + want.toFixed(1) + ' solids ' + r.solid.length); };
const B0 = { L: 500, W: 300, T: 18 }, V0 = 500 * 300 * 18, rc = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], PI = Math.PI;
V({ ...B0, cuts: [{ poly: rc(100, 100, 97, 61), side: 'X' }] }, V0 - 97 * 61 * 18, 1, 'window');
V({ ...B0, cuts: [{ poly: rc(-5, 280, 600, 4), side: 'T', depth: 8 }] }, V0 - 500 * 4 * 8, 1, 'groove');
V({ ...B0, cuts: [{ poly: rc(-6, 200, 60, 50), side: 'B', depth: 7 }, { poly: rc(40, 100, 30, 120), side: 'T', depth: 5 }] }, V0 - 54 * 50 * 7 - 30 * 120 * 5, 1, 'pockets on both faces');
V({ ...B0, cuts: [], holes: [{ side: 'T', x: 100, y: 100, d: 35, depth: 12 }, { side: 'X', x: 100, y: 100, d: 7 }, { side: 'B', x: 100, y: 100, d: 12, depth: 3 }] }, V0 - PI * (17.5 * 17.5 * 12 + 3.5 * 3.5 * 3 + 6 * 6 * 3), 1, 'counterbore');
V({ ...B0, cuts: [{ poly: rc(100, 50, 200, 200), isle: rc(110, 60, 180, 180), side: 'T', depth: 6 }] }, V0 - (200 * 200 - 180 * 180) * 6, 1, 'ring groove');
V({ ...B0, cuts: [{ poly: rc(240, -5, 20, 400), side: 'X' }] }, V0 - 20 * 300 * 18, 2, 'cut in two');
V({ ...B0, cuts: [{ poly: rc(0, 0, 50, 50), side: 'X' }], holes: [{ side: 'X', x: 200, y: 200, d: 10 }] }, V0 - 2500 * 18 - PI * 25 * 18, 1, 'corner notch');
const txt = ST.file({ name: 'Bandymas „ąčę“', note: '', groups }, { file: 'a.step', date: '2027-01-01T00:00:00' });
const ids = new Set(), refs = []; txt.split('\n').forEach(l => { const m = /^#(\d+)=(.*)$/.exec(l); if (m) { ids.add(m[1]); (m[2].replace(/'[^']*'/g, '').match(/#\d+/g) || []).forEach(x => refs.push(x.slice(1))); } });
const dead = refs.filter(x => !ids.has(x)).length, nan = /NaN|undefined|Infinity/.test(txt);
console.log(`step_check: ${nB} boards (${sketched} sketched), ${nH} holes, ${left} left out, ${plain.length} blank only, ${bad.length} open, ${dead} dead references, ${nan ? 'NaN!' : 'no NaN'}, ${(txt.length / 1e6).toFixed(1)} MB, ${Date.now() - t0} ms`, plain.slice(0, 5), bad.slice(0, 5));
if (OUT) { fs.writeFileSync(path.join(OUT, 'a.step'), txt); fs.writeFileSync(path.join(OUT, 'a.json'), JSON.stringify(raw)); }
process.exit(plain.length || bad.length || dead || nan ? 1 : 0);
