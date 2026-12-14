// A rounded end (c.box.round, round_patches.py) on random 3-D constructions: sizes, thicknesses, sides, radii (empty, small, too
// big, too small), shelves fixed and loose, a partition, every board on or the open end off. Checks:
//  the plan (E.roundPlan) is convex and counter-clockwise, its curve of radius r about the back corner it should be;
//  every lying board that reaches the curve has an outline: inside its blank, convex, counter-clockwise, no point twice, inside the
//  plan, with the curve on it; one that does not reach it has none and lies inside the plan;
//  its router path (APVALINIMAS, face A, through but the skin) never cuts into the part, runs along the whole curve at the tool's
//  radius, and goes into its program; the curve is banded when the edge it replaced was; a hole in the waste is warned about;
//  a fixed shelf is joined to the back as well (the open end has no side), loose shelves on one side's pins are warned about;
//  an edge bore where the curve took the edge away is warned about;
//  an upright board sticking past the curve is warned about, one that does not is not; too big a radius is warned about and cut
//  down, too small a one is warned about and nothing is rounded;
//  the cabinet sheets and the part sheets come out without an error or a bad number, the part sheet of a rounded part with its R.
// usage: node test/engine/round_check.js engine.js room.js drawings.js partdrw.js   (as the page runs them: tools/patched_engine.py)
global.window = global.window || {};
const E = require(process.argv[2]); window.DBEngine = E;
const RM = require(process.argv[3]), DR = require(process.argv[4]); if (process.argv[5]) require(process.argv[5]);
let bad = 0, runs = 0, nRound = 0, nFlat = 0, nSheets = 0, nPart = 0; const K = {};
const B = m => { bad++; if (bad < 15) console.log(m); const k = m.split(' ').slice(0, 2).join(' '); K[k] = (K[k] || 0) + 1; };
let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; const pick = a => a[Math.floor(rnd() * a.length)];
const RT = E.R.rout.dia / 2, SKIN = E.R.rout.skin;
const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
const area = P => P.reduce((s, q, k) => { const r = P[(k + 1) % P.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0) / 2;
const segD = (q, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy; let t = l2 ? ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); };
const polyD = (q, P, closed) => { let m = Infinity; for (let k = 0; k < P.length - (closed ? 0 : 1); k++) m = Math.min(m, segD(q, P[k], P[(k + 1) % P.length])); return m; };
const inside = (q, P) => { let c = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) if ((P[a][1] > q[1]) !== (P[b][1] > q[1]) && q[0] < (P[b][0] - P[a][0]) * (q[1] - P[a][1]) / (P[b][1] - P[a][1]) + P[a][0]) c = !c; return c; };
const outBy = (q, P) => { let w = 0; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-9) continue; w = Math.max(w, -cross(a, b, q) / l); } return w; };   // how far outside a convex outline
for (let run = 0; run < 500; run++) {
  const W = pick([250, 300, 330, 450, 600]), D = pick([300, 330, 350, 560]), H = pick([400, 720, 820, 2000]), t = pick([16, 18, 18, 25]);
  const side = pick(['L', 'R']), r = pick(['', '', 100, 150, 200, 300, 2000, 10]), open = rnd() < 0.85;
  const boards = {}; E.BOX_IDS.forEach(id => { boards[id] = { on:true, inset:0, T:'' }; });
  if (open) { boards.front.on = false; boards[side === 'L' ? 'left' : 'right'].on = false; }
  const inner = []; let id = 1; const ns = Math.floor(rnd() * 4);
  for (let k = 0; k < ns; k++) inner.push({ id:id++, kind:'shelf', z:Math.round(80 + rnd() * (H - 200)), col:0, adj:rnd() < 0.4 });
  if (rnd() < 0.15 && W >= 450) inner.push({ id:id++, kind:'part', x:Math.round(W / 2) });
  const c = { id:'r' + run, kind:'box', name:'R' + run, type:pick(['PASTATOMOS', 'PAKABINAMOS']), W, H, D, thick:t, cnc:{ joinery:pick(['confirmat', 'cam']), joints:{} },
              box:{ boards, cover:{}, inner, round:{ side, r } }, mat:{ carc:'LMDP balta 18' }, edge:{ carc:pick(['ABS 0.8', '']) } };
  const res = E.buildCabinet(JSON.parse(JSON.stringify(c)), 0, 'P'); runs++;
  const tag = 'run' + run + ' ' + side + ' W' + W + ' D' + D + ' t' + t + ' r' + r + (open ? '' : ' closed');
  const warn = res.warnings.join(' | '), RP = E.roundPlan(c), mx = Math.min(W, D);
  if (+r > 0 && +r < 20) { if (RP || res.panels.some(p => p.outline)) B('SMALL ROUNDED ' + tag); if (!/per mažas/.test(warn)) B('SMALL NOT WARNED ' + tag); continue; }
  if (!RP) { B('NO PLAN ' + tag); continue; }
  if (+r > mx + 0.01 !== /didesnis už plotį ar gylį/.test(warn)) B('BIG RADIUS WARNING ' + tag + ' ' + warn);
  const R0 = +r > 0 ? Math.min(+r, mx) : mx;
  if (Math.abs(RP.r - R0) > 1e-9) B('RADIUS ' + tag + ' ' + RP.r);
  const plan = RP.pts;
  if (area(plan) <= 0 || plan.some((q, k) => cross(q, plan[(k + 1) % plan.length], plan[(k + 2) % plan.length]) < -1e-6)) B('PLAN NOT CONVEX CCW ' + tag);
  if (Math.abs(RP.cx - (side === 'L' ? R0 : W - R0)) > 1e-9 || Math.abs(RP.cy - R0) > 1e-9) B('PLAN CENTRE ' + tag);
  // a fixed shelf is held by the back too (the open end has no side); loose ones on one side's pins only are warned about
  // (the shelves as built: one too close to another is dropped)
  const built = (res.box.boards || []).filter(b => b.kind === 'shelf');
  if (open && boards.back.on && !(+boards.back.T > 0 && +boards.back.T < 12)) built.filter(b => !b.adj).forEach(b => {
    if (!res.joints.some(j => j.label === (b.lt.charAt(0).toUpperCase() + b.lt.slice(1)) + ' – nugara')) B('SHELF NOT HELD BY BACK ' + tag + ' ' + b.lt + ' | ' + res.joints.map(j => j.label).join(', ')); });
  if (open && built.some(b => b.adj) !== /reguliuojamos lentynos remtųsi/.test(warn)) B('LOOSE SHELVES WARNING ' + tag);
  const toCab = (p, q) => { const pl = p.place; return [pl.o[0] + q[0] * pl.u[0] + q[1] * pl.v[0], pl.o[1] + q[0] * pl.u[1] + q[1] * pl.v[1]]; };
  res.panels.forEach(p => {
    if (!p.place) return;
    const lying = Math.abs(p.place.n[2]) > 0.9, corners = [[0, 0], [p.L, 0], [p.L, p.W], [0, p.W]].map(q => toCab(p, q));
    if (!lying) {   // an upright board: warned exactly when it sticks out of the plan
      const out = corners.some(q => outBy(q, plan) > 2.05), say = new RegExp((p.role === 'NUGARA' ? 'nugara' : '') + '.*kyšo už apvalinimo').test(warn);
      if (out && !/kyšo už apvalinimo/.test(warn)) B('STICKS OUT NOT WARNED ' + tag + ' ' + p.role);
      if (!out && p.role === 'NUGARA' && say) B('BACK WARNED ' + tag);
      return;
    }
    if (!p.outline) {   // a lying board the curve misses: inside the plan as it is
      nFlat++; if (corners.some(q => outBy(q, plan) > 0.05)) B('FLAT BOARD OUTSIDE ' + tag + ' ' + p.role + ' ' + JSON.stringify(corners.map(q => outBy(q, plan).toFixed(2))));
      return;
    }
    nRound++; const O = p.outline;
    if (O.some(q => q[0] < -0.01 || q[1] < -0.01 || q[0] > p.L + 0.01 || q[1] > p.W + 0.01)) B('OUTLINE OUT OF BLANK ' + tag + ' ' + p.role);
    if (area(O) <= 0) B('OUTLINE NOT CCW ' + tag + ' ' + p.role);
    if (O.some((q, k) => cross(q, O[(k + 1) % O.length], O[(k + 2) % O.length]) < -0.01)) B('OUTLINE NOT CONVEX ' + tag + ' ' + p.role);
    if (O.some((q, k) => { const n2 = O[(k + 1) % O.length]; return Math.hypot(n2[0] - q[0], n2[1] - q[1]) < 0.01; })) B('POINT TWICE ' + tag + ' ' + p.role);
    if (area(O) > p.L * p.W + 0.5) B('OUTLINE BIGGER THAN BLANK ' + tag);
    if (O.map(q => toCab(p, q)).some(q => outBy(q, plan) > 0.05)) B('OUTLINE OUTSIDE PLAN ' + tag + ' ' + p.role);
    const A = p.arc, onC = O.filter(q => { const w = toCab(p, q);   // on the curve: at r from its centre, in its quarter (a corner elsewhere can be at r too)
      return Math.abs(Math.hypot(w[0] - RP.cx, w[1] - RP.cy) - RP.r) < 0.05 && (side === 'L' ? w[0] <= RP.cx + 1e-6 : w[0] >= RP.cx - 1e-6) && w[1] <= RP.cy + 1e-6; });
    if (!A || Math.abs(A.r - R0) > 1e-9 || onC.length < 2) { B('NO CURVE ' + tag + ' ' + p.role); return; }
    const pa = (p.paths || []).filter(q => q.name === 'APVALINIMAS');
    if (pa.length !== 1 || pa[0].face !== 'A' || Math.abs(pa[0].depth - (p.T - SKIN)) > 1e-9) { B('PATH ' + tag + ' ' + p.role + ' ' + JSON.stringify(pa.map(q => [q.face, q.depth]))); return; }
    const P = pa[0].pts, cut = Math.min(...P.map(q => polyD(q, O, true)));
    if (P.some(q => inside(q, O))) B('TOOL INSIDE PART ' + tag + ' ' + p.role);
    if (cut < RT - 0.02) B('TOOL CUTS PART ' + tag + ' ' + p.role + ' ' + cut.toFixed(3));
    if (Math.abs(cut - RT) > 0.05) B('TOOL MISSES CURVE ' + tag + ' ' + p.role + ' ' + cut.toFixed(3));
    const miss = Math.max(...onC.map(q => polyD(q, P, false)));
    if (miss > RT + 0.06) B('CURVE NOT ALL ROUTED ' + tag + ' ' + p.role + ' ' + miss.toFixed(3));
    const prog = E.programs(p).files.map(f => f.text).join('\n');
    if (!/APVALINIMAS/.test(prog)) B('NOT IN PROGRAM ' + tag + ' ' + p.role);
    if (/NEPROGRAMUOTA/.test(prog)) B('NEPROGRAMUOTA ' + tag + ' ' + p.role);
    if (c.edge.carc && (A.edges || []).some(k => p.eb[k]) && !A.eb) B('CURVE NOT BANDED ' + tag + ' ' + p.role);
    (p.edges || []).forEach(e2 => { const q = e2.edge === 'y0' ? [e2.pos, 0] : e2.edge === 'y1' ? [e2.pos, p.W] : e2.edge === 'x0' ? [0, e2.pos] : [p.L, e2.pos];
      if (!inside(q, O) && polyD(q, O, true) > 0.5 && !/krašto skylė .* apvalinimo vietoje/.test(warn)) B('EDGE BORE IN WASTE NOT WARNED ' + tag + ' ' + p.role); });
    (p.holes || []).forEach(h => { if (h.mark || h.face === 'E' || h.x == null) return; if (!inside([h.x, h.y], O) && !/apvalinimo vietoje/.test(warn)) B('HOLE IN WASTE NOT WARNED ' + tag + ' ' + p.role); });
  });
  if (run % 25 === 0) {   // its sheets, in a room
    const proj = { name:'R' + run, cabinets:[c], layout:{ walls:[{ len:3000 }], wallZ:1450, roomH:2600, worktop:false, items:{} } }; proj.layout.items[c.id] = { wall:0, x:0 };
    const infos = [{ r:res }];
    [false, true].forEach(parts => { DR.sheets(proj, infos, { lang:pick(['lt', 'en']), RM, parts }).forEach(sh => { nSheets++;
      if (sh.error) B('SHEET ERROR ' + tag + ' ' + sh.id + ' ' + String(sh.error).split('\n')[0]);
      if (/NaN|undefined|Infinity/.test(sh.svg || '')) B('BAD NUMBER ' + tag + ' ' + sh.id);
      if (parts && /APVALINIMAS|curve|lankas|Lenktas/.test(sh.svg || '')) { nPart++; if (!new RegExp('>R' + String(Math.round(R0 * 10) / 10) + '<').test(sh.svg)) B('PART SHEET WITHOUT R ' + tag + ' ' + sh.title); } }); });
  }
}
console.log(runs + ' constructions, ' + nRound + ' rounded boards, ' + nFlat + ' lying boards the curve misses, ' + nSheets + ' sheets (' + nPart + ' part sheets of rounded parts)');
if (bad) { console.log('FAILED ' + bad, K); process.exit(1); }
console.log('OK');
