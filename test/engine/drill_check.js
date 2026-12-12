// Every joint the app chooses can be drilled (joint_patches.py, docs/CHECKS.md "Joints the app chooses"). The machine's front/back
// spindles drill only Ø8 into a part's long edge and it cannot turn a part over 900 mm, so a confirmat's Ø5 pilot hole cannot go
// into the long edge of such a part. Random ordinary cabinets (every construction option, 3 seeds × 3000), a 3-D construction
// (pBox) 1200 wide and 1728 tall, blind corner cabinets 1872 / 1728 tall — with no joint chosen, no part may get a hole the machine
// cannot drill ("pasukti 90° negalima"). Confirmats chosen by hand stay, and keep their error. Short cabinets keep confirmats.
// usage: node test/engine/drill_check.js engine.js
const E = require(process.argv[2]);
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const undrillable = r => { const w = []; r.panels.forEach(p => { let pw; try { pw = E.programs(p).warnings; } catch (e) { pw = ['PROGRAM CRASH ' + e]; }
  pw.filter(x => /pasukti 90° negalima|PROGRAM CRASH/.test(x)).forEach(x => w.push(x)); }); return w; };
const BACK = /nugaros (konfirmatų|viduje) Ø5 skylės .*negali būti gręžiamos/;
const jt = (r, k) => { const j = r.joints.filter(q => q.key === k)[0]; return j ? j.type : null; };
const cl = o => JSON.parse(JSON.stringify(o));

// 1. random ordinary cabinets
let N = 0, BAD = 0;
for (const s0 of [7, 11, 23]) {
  let seed = s0; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; const pick = a => a[Math.floor(rnd() * a.length)];
  const K = {}, EX = {}; let n = 0, bad = 0, crash = 0;
  for (let run = 0; run < 3000; run++) {
    const cols = pick([1, 1, 2, 3]), H = pick([400, 720, 900, 1200, 1872, 2100, 2400]), W = pick([300, 400, 600, 800, 900, 1200]), secs = [];
    for (let k = 0; k < cols; k++) { const m = Math.floor(rnd() * 3) + 1; for (let i = 0; i < m; i++) secs.push(Object.assign(E.newSection(pick(['drawers', 'doors', 'open', 'doors'])), { col:k, fill:i === 0 })); }
    const ty = pick(['PASTATOMOS', 'PAKABINAMOS', 'ŪKINĖ']), c = { id:'x', name:'', type:ty, W, H, D:pick([300, 330, 560, 600, 650]), thick:pick([18, 18, 16]), cols, colW:[], legH:100,
      mat:{ carc:'M', facade:'F', back:'M' }, edge:{ carc:'E', facade:'E' }, sections:secs,
      cnc:{ joinery:'confirmat', backFix:ty === 'ŪKINĖ' ? 'cam' : 'confirmat', top:pick(['rails', 'full']), topOverFacade:rnd() < 0.3, legs:rnd() < 0.6, bottom:pick(['under', 'under', 'inside']), facadeT:18,
        back:'top', backs:Array.from({ length:cols }, () => pick(['none', 'hdf', 'solid'])), backMount:pick(['top', 'inside']), rails:{ front:pick(['h', 'v']), back:pick(['h', 'v', 'hv']), bottom:rnd() < 0.3 }, hinges:true, joints:{} } };
    let r; try { r = E.buildCabinet(c, 0, 'P'); } catch (e) { crash++; continue; } n++;
    if (r.warnings.some(w => /didesnė už fasadų zoną/.test(w))) continue;   // production-blocking anyway (geo_check)
    let hit = false;
    r.panels.forEach(p => { let pw; try { pw = E.programs(p).warnings; } catch (e) { pw = ['PROGRAM CRASH ' + e]; }
      pw.filter(w => /pasukti 90° negalima|PROGRAM CRASH/.test(w)).forEach(w => { hit = true; const k = p.name.replace(/^P_\d+_/, '').replace(/\d+$/, ''); K[k] = (K[k] || 0) + 1; EX[k] = EX[k] || [H, W, c.D, c.thick, cols, JSON.stringify(c.cnc.rails), c.cnc.top, c.cnc.bottom, w.slice(0, 120)]; }); });
    if (hit) bad++;
  }
  
  ok(!crash, 'seed ' + s0 + ': ' + crash + ' cabinets crashed');
  ok(!bad, 'seed ' + s0 + ': ' + bad + ' cabinets with holes the machine cannot drill ' + JSON.stringify(K) + ' ' + JSON.stringify(EX).slice(0, 600));
  N += n; BAD += bad;
}

// 2. a solid back on 2100 mm sides: the app's choice is drillable, confirmats by hand keep the error; a 720 mm cabinet keeps confirmats
const tall = (thick, mount, J, H, ty) => ({ id:'x', name:'', type:ty || 'PASTATOMOS', W:600, H:H || 2100, D:560, thick, cols:2, colW:[], legH:100, mat:{ carc:'M', facade:'F', back:'M' }, edge:{ carc:'E', facade:'E' },
  sections:[Object.assign(E.newSection('doors'), { col:0, fill:true }), Object.assign(E.newSection('doors'), { col:1, fill:true })],
  cnc:{ joinery:'confirmat', top:'full', backFix:ty === 'ŪKINĖ' ? 'cam' : 'confirmat', legs:true, back:'top', backs:['solid', 'solid'], backMount:mount, facadeT:18, hinges:true, joints:J || {} } });
for (const [th, m, want] of [[18, 'top', 'cam'], [16, 'top', 'dowel'], [18, 'inside', 'dowel'], [16, 'inside', 'dowel']]) {
  let r = E.buildCabinet(tall(th, m), 0, 'P');
  ok(jt(r, 'back') === want && !r.warnings.some(w => BACK.test(w)) && !undrillable(r).length, th + ' mm back ' + m + ', nothing chosen: ' + want + ' (got ' + jt(r, 'back') + ')');
  if (m === 'top') ok(jt(r, 'backP1') === want, th + ' mm back on the sides: the partition joint follows the back (' + jt(r, 'backP1') + ')');
  r = E.buildCabinet(tall(th, m, { back:{ type:'confirmat' }, backP1:{ type:'confirmat' } }), 0, 'P');
  ok(jt(r, 'back') === 'confirmat' && r.warnings.some(w => BACK.test(w)), th + ' mm back ' + m + ', confirmats by hand: kept, and the error says so');
}
let r = E.buildCabinet(tall(18, 'top', null, 720), 0, 'P');
ok(jt(r, 'back') === 'confirmat' && jt(r, 'backP1') === 'confirmat', '720 mm: confirmats as before (' + jt(r, 'back') + ')');
r = E.buildCabinet(tall(16, 'top', null, 720, 'ŪKINĖ'), 0, 'P');
ok(jt(r, 'back') === 'confirmat', 'ŪKINĖ (cam-locked back) on 16 mm: no cam locks in a board too thin for them (' + jt(r, 'back') + ')');
r = E.buildCabinet(tall(18, 'top', null, 720, 'ŪKINĖ'), 0, 'P');
ok(jt(r, 'back') === 'cam', 'ŪKINĖ on 18 mm: its cam locks as before (' + jt(r, 'back') + ')');

// 3. a 3-D construction (pBox as the app makes it) 1200 wide, and 1728 tall
const BOX = {"id": "qoc0fmd", "name": "", "type": "PASTATOMOS", "W": 1200, "H": 720, "D": 560, "thick": 18, "cols": 1, "colW": [], "dishwasher": false, "dishWidth": 600, "legH": 100, "mat": {"carc": "LMDP balta 18 mm", "facade": "LMDP pilka 18 mm", "back": "LMDP balta 18 mm"}, "edge": {"carc": "ABS", "facade": "ABS"}, "cnc": {"joinery": "confirmat", "top": "rails", "back": "none", "backFix": "confirmat", "topOverFacade": false, "legs": false, "facadeT": 18, "rails": {"front": "h", "back": "h", "bottom": false}, "railW": 100, "joints": {}, "runnerMarks": true, "tbFront": "mark", "hinges": true, "hingeFix": "screw", "pins": "shelf", "backs": ["none"], "backMount": "top", "feet": false}, "sections": [], "extras": [], "worktop": {"on": false, "mat": "", "T": 38, "over": 20, "left": 0, "right": 0, "edge": ""}, "shelfSb": 3, "kind": "box", "box": {"boards": {"bottom": {"on": true, "inset": 0, "T": ""}, "top": {"on": true, "inset": 0, "T": ""}, "left": {"on": true, "inset": 0, "T": ""}, "right": {"on": true, "inset": 0, "T": ""}, "back": {"on": true, "inset": 0, "T": ""}, "front": {"on": false, "inset": 0, "T": ""}}, "cover": {}, "inner": [], "fronts": [], "space": {"id": "qmhbhefxuo", "fill": {}}, "vars": []}};
for (const [W, H, keys] of [[1200, 720, ['b_back_bottom', 'b_back_top']], [600, 1728, ['b_back_left', 'b_back_right']]]) {
  const b = cl(BOX); b.W = W; b.H = H; let r = E.buildCabinet(b, 0, 'P');
  ok(!undrillable(r).length && keys.every(k => jt(r, k) === 'cam'), 'construction ' + W + '×' + H + ', nothing chosen: cam locks on ' + keys + ' (' + keys.map(k => jt(r, k)) + ') ' + undrillable(r));
  ok(r.joints.filter(j => keys.indexOf(j.key) >= 0).every(j => j.dflt === 'cam' && !j.custom), 'construction ' + W + '×' + H + ': the joints panel shows cam as the default');
  const b16 = cl(BOX); b16.W = W; b16.H = H; b16.thick = 16; r = E.buildCabinet(b16, 0, 'P');
  ok(!undrillable(r).length && keys.every(k => jt(r, k) === 'dowel'), 'construction ' + W + '×' + H + ' in 16 mm: dowels (' + keys.map(k => jt(r, k)) + ')');
  const bh = cl(BOX); bh.W = W; bh.H = H; bh.cnc.joints = {}; keys.forEach(k => bh.cnc.joints[k] = { type:'confirmat' }); r = E.buildCabinet(bh, 0, 'P');
  ok(undrillable(r).length > 0, 'construction ' + W + '×' + H + ', confirmats by hand: kept, and the machine program says it cannot drill them');
}
r = E.buildCabinet(cl(BOX), 0, 'P'); const b0 = cl(BOX); b0.W = 600; b0.H = 720;
ok(E.buildCabinet(b0, 0, 'P').joints.filter(j => j.box).every(j => j.type === 'confirmat'), 'construction 600×720: confirmats as before');

// 4. blind corner cabinets as the app makes them (pCornerL 1872 tall, pWallCornerL 1728 tall)
const COR = [{"id": "vqje231", "name": "Kampinė", "type": "PASTATOMOS", "W": 1200, "H": 1872, "D": 555, "thick": 18, "cols": 1, "colW": [], "dishwasher": false, "dishWidth": 1200, "legH": 100, "mat": {"carc": "LMDP balta 18 mm", "facade": "LMDP pilka 18 mm", "back": "LMDP balta 18 mm"}, "edge": {"carc": "ABS", "facade": "ABS"}, "cnc": {"joinery": "confirmat", "top": "rails", "back": "none", "backFix": "confirmat", "topOverFacade": false, "legs": true, "facadeT": 18, "rails": {"front": "h", "back": "h", "bottom": false}, "railW": 100, "joints": {}, "runnerMarks": true, "tbFront": "mark", "hinges": true, "hingeFix": "screw", "pins": "shelf", "backs": ["none"], "backMount": "top"}, "sections": [{"id": "tb8bwsr", "kind": "doors", "col": 0, "fill": true, "height": 400, "cargoHw": "CARGO DTC PURE PRO", "nDrawers": 3, "hw": "BLUM TANDEMBOX", "rail": 500, "nDoors": 1, "hinge": "BLUM LANKSTAI", "doorSplit": "v", "hingeSide": "auto", "shelves": 1, "shelfAdj": true, "shelfMode": "even", "shelfPos": [], "divider": false, "blindSide": "L", "blindW": 597, "blindFix": 200, "blindTop": 100}], "extras": [], "worktop": {"on": false, "mat": "", "T": 38, "over": 20, "left": 0, "right": 0, "edge": ""}, "shelfSb": 3}, {"id": "1raeezd", "name": "Kampinė", "type": "PAKABINAMOS", "W": 900, "H": 1728, "D": 312, "thick": 18, "cols": 1, "colW": [], "dishwasher": false, "dishWidth": 900, "legH": 100, "mat": {"carc": "LMDP balta 18 mm", "facade": "LMDP pilka 18 mm", "back": "LMDP balta 18 mm"}, "edge": {"carc": "ABS", "facade": "ABS"}, "cnc": {"joinery": "confirmat", "top": "full", "back": "top", "backFix": "confirmat", "topOverFacade": false, "legs": false, "facadeT": 18, "rails": {"front": "h", "back": "h", "bottom": false}, "railW": 100, "joints": {}, "runnerMarks": true, "tbFront": "mark", "hinges": true, "hingeFix": "screw", "pins": "shelf", "backs": ["solid"], "backMount": "top"}, "sections": [{"id": "0yt5dz7", "kind": "doors", "col": 0, "fill": true, "height": 400, "cargoHw": "CARGO DTC PURE PRO", "nDrawers": 3, "hw": "BLUM TANDEMBOX", "rail": 500, "nDoors": 1, "hinge": "BLUM LANKSTAI", "doorSplit": "v", "hingeSide": "auto", "shelves": 2, "shelfAdj": true, "shelfMode": "even", "shelfPos": [], "divider": false, "blindSide": "L", "blindW": 327, "blindFix": 200}], "extras": [], "worktop": {"on": false, "mat": "", "T": 38, "over": 20, "left": 0, "right": 0, "edge": ""}, "shelfSb": 3}];
COR.forEach(c => { const r = E.buildCabinet(cl(c), 0, 'P');
  ok(!undrillable(r).length && jt(r, 'blindS') === 'cam', 'blind corner ' + c.W + '×' + c.H + ': the blind front ↔ side joint is drillable (' + jt(r, 'blindS') + ') ' + undrillable(r));
  const s = cl(c); s.H = 720; ok(jt(E.buildCabinet(s, 0, 'P'), 'blindS') === 'confirmat', 'blind corner 720 high: confirmats as before'); });

console.log(N + ' random cabinets, ' + BAD + ' with holes the machine cannot drill; backs, constructions, blind corners checked; ' + (fails ? fails + ' FAILED' : 'all drillable'));
process.exit(fails ? 1 : 0);
