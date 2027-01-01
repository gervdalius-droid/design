// Rankiniai darbai (hand_patches.py): designer extras made by hand never become CNC programs, but are listed.
//  - c.hand rows: a "Rankinis darbas: …" hardware row, a note on the named part, a warning when the part is not found
//  - c.grip 'wood': 20 mm between fronts, one L profile per front (drawers full width, tall doors 900), notes, no marks, no extra programs
//  - glass / mirror fronts: no program, an order row, a note; the rest of the cabinet keeps its programs
//  - c.hang on a floor unit: mounting angles (2, or 3 over 900 mm); wall units (PAKABINAMOS) get none
// usage: node test/engine/hand_check.js engine.js
global.window = global.window || {};
const E = require(process.argv[2]);
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
const base = (o) => Object.assign(E.newCabinet ? E.newCabinet('PASTATOMOS') : {}, o);
const mk = o => { const c = JSON.parse(JSON.stringify(base(o))); return c; };
const progs = r => r.panels.reduce((a, p) => a + E.programs(p).files.length, 0);
const hwOf = (r, re) => r.hardware.filter(h => re.test(h.item));

// 1. drawers with the wooden L handle
const drw = mk({ W: 800, H: 720, D: 560, sections: [Object.assign(E.newSection('drawers'), { nDrawers: 3 })] });
const r0 = E.buildCabinet(drw, 0, 'T');
drw.grip = { type: 'wood' };
const r1 = E.buildCabinet(drw, 0, 'T');
const fr1 = r1.panels.filter(p => p.role === 'FASADAS' && p.drawer);
ok(fr1.length === 3, 'wood: 3 drawer fronts, got ' + fr1.length);
ok(r1.fgaps ? (r1.fgaps.mid === 20) : true, 'wood: mid gap 20, got ' + (r1.fgaps && r1.fgaps.mid));
const z = fr1.map(p => p.place.o[2]).sort((a, b) => a - b);
ok(fr1.every(p => /masyvo L rankena 30×20×10 L=/.test(p.note)), 'wood: every front has the handle note');
const wh = hwOf(r1, /^Rankinis darbas: masyvo L rankena/);
ok(wh.reduce((a, h) => a + h.qty, 0) === 3, 'wood: 3 handle rows, got ' + JSON.stringify(wh));
ok(progs(r1) === progs(r0), 'wood: no extra CNC programs (' + progs(r0) + ' → ' + progs(r1) + ')');
ok(r1.panels.every(p => !p.holes.some(h => h.op === 'grip')), 'wood: no handle marks drilled');
const gv = (r1.visual.grips || []).filter(q => q.wood);
ok(gv.length === 3 && gv.every(q => q.edge === 'top'), 'wood: 3 profiles drawn on the top edges');
const h0 = r0.panels.filter(p => p.role === 'FASADAS' && p.drawer).map(p => p.W).reduce((a, b) => a + b, 0), h1 = fr1.map(p => p.W).reduce((a, b) => a + b, 0);
ok(Math.abs((h0 - h1) - 3 * (20 - 3)) < 0.6, 'wood: each of the 3 fronts loses 17 mm to the 20 mm gaps (' + h0 + ' → ' + h1 + ')');

// 2. a tall door: 900 mm on the opening edge; a base door: the full height
const tall = mk({ W: 600, H: 2100, D: 580, type: 'ŪKINĖ', grip: { type: 'wood' }, sections: [E.newSection('doors')] });
const rt = E.buildCabinet(tall, 0, 'T');
ok(hwOf(rt, /L=900$/).length === 1, 'wood: tall door handle L=900 — ' + JSON.stringify(hwOf(rt, /L rankena/)));
const g2 = (rt.visual.grips || []).filter(q => q.wood);
ok(g2.length >= 1 && g2.every(q => q.edge === 'side'), 'wood: tall door profile on the opening edge');

// 3. hand jobs
const hj = mk({ W: 600, H: 720, D: 560, sections: [E.newSection('doors')], hand: [{ what: '45° nuožula galinėje briaunoje', part: 'KAIRE' }, { what: 'Išpjova rozetei Ø68', qty: 2 }, { what: 'x', part: 'NERA' }, { what: '  ' }] });
const rh = E.buildCabinet(hj, 0, 'T');
ok(hwOf(rh, /^Rankinis darbas: 45° nuožula/).length === 1, 'hand: row for the bevel');
ok(hwOf(rh, /^Rankinis darbas: Išpjova rozetei Ø68$/)[0].qty === 2, 'hand: qty 2 for the socket');
ok(rh.panels.some(p => /RANKINIS DARBAS: 45° nuožula/.test(p.note)), 'hand: note on the left side');
ok(rh.warnings.some(w => /detalės „NERA“ nerasta/.test(w)), 'hand: warning for a part not found');
ok(hwOf(rh, /^Rankinis darbas: *$/).length === 0, 'hand: blank job ignored');
ok(progs(rh) === progs(E.buildCabinet(Object.assign({}, hj, { hand: [] }), 0, 'T')), 'hand: no programs added');

// 4. a mirror door
const mir = mk({ W: 500, H: 720, D: 560, sections: [E.newSection('doors')], mat: { carc: 'W980 ST7', facade: 'VEIDRODIS 4 mm', back: '' } });
const rm = E.buildCabinet(mir, 0, 'T');
const doors = rm.panels.filter(p => p.role === 'DURYS' || p.role === 'FASADAS');
ok(doors.length && doors.every(p => p.noCnc && E.programs(p).files.length === 0), 'mirror: doors without programs');
ok(rm.panels.some(p => !p.noCnc && E.programs(p).files.length > 0), 'mirror: the carcass keeps its programs');
ok(hwOf(rm, /^Užsakyti: VEIDRODIS 4 mm fasadas rėmelyje /).length >= 1, 'mirror: order row');
ok(rm.warnings.some(w => /Stiklo \/ veidrodžio durys/.test(w)), 'mirror: hinge warning');

// 5. wall-hung floor units
const vb = E.buildCabinet(mk({ W: 1350, H: 330, D: 450, hang: true, sections: [Object.assign(E.newSection('drawers'), { nDrawers: 1 })] }), 0, 'T');
ok(hwOf(vb, /^Tvirtinimo kampai/)[0] && hwOf(vb, /^Tvirtinimo kampai/)[0].qty === 3, 'hang: 3 angles on 1350');
const vs = E.buildCabinet(mk({ W: 700, H: 330, D: 450, hang: true, sections: [E.newSection('open')] }), 0, 'T');
ok(hwOf(vs, /^Tvirtinimo kampai/)[0].qty === 2, 'hang: 2 angles on 700');
const wu = E.buildCabinet(mk({ W: 600, H: 720, D: 320, type: 'PAKABINAMOS', sections: [E.newSection('doors')] }), 0, 'T');
ok(!hwOf(wu, /^Tvirtinimo kampai/).length, 'hang: none on a kitchen wall unit');

// 6. a bought item through c.hand, and the wooden handle on a construction's fronts
const rb = E.buildCabinet(mk({ W: 600, H: 720, D: 560, sections: [E.newSection('doors')], hand: [{ what: 'Pakabos strypas ovalus L=560', buy: true, qty: 2 }] }), 0, 'T');
ok(hwOf(rb, /^Pakabos strypas ovalus L=560$/)[0] && hwOf(rb, /^Pakabos strypas/)[0].qty === 2 && !hwOf(rb, /^Rankinis darbas: Pakabos/).length, 'buy: a plain hardware row');
if (E.newCabinet) {
  const bx = { kind: 'box', name: 'BX', W: 1200, H: 2400, D: 600, thick: 18, box: { model: { items: [], fronts: [] } } };
  try {
    const nb = JSON.parse(JSON.stringify(E.buildCabinet(Object.assign({}, bx), 0, 'T')));
    // only check that a construction without fronts and the handle builds; with fronts the 3-D model test covers it
    ok(nb && nb.panels, 'box: builds');
  } catch (e) { ok(false, 'box: ' + e.message); }
}

// 7. part 'FASADAS' means every front: doors get the note too
const rf = E.buildCabinet(mk({ W: 600, H: 720, D: 560, sections: [E.newSection('doors')], hand: [{ what: 'Frezuota rankena', part: 'FASADAS' }] }), 0, 'T');
ok(rf.panels.some(p => p.role === 'DURYS' && /RANKINIS DARBAS: Frezuota rankena/.test(p.note || '')) && !rf.warnings.some(w => /nerasta/.test(w)), 'FASADAS: doors get the note');

// 8. skydų siena: panels in a grid, glued, cut-outs drawn, no programs
const pw = E.panelWall({ W: 2400, H: 1200, cols: 3, rows: [400, 780], mat: 'MDF', mitre: { L: true, R: true }, cuts: [{ what: 'rozetė', x: 150, z: 500, w: 70, h: 70 }, { what: 'šviestuvas', x: 780, z: 700, w: 60, h: 60 }] });
const rp = E.buildCabinet(pw, 0, 'T');
ok(rp.panels.length === 6 && rp.panels.every(p => p.noCnc && E.programs(p).files.length === 0), 'panel wall: 6 panels, no programs');
ok(rp.panels.every(p => p.T === 18) && rp.panels.filter(p => Math.round(p.W) === 400).length === 3 && rp.panels.filter(p => Math.round(p.W) === 780).length === 3, 'panel wall: rows 400 + 780 (+20 joint = 1200)');
ok(hwOf(rp, /^Rankinis darbas: 45° nuožula/)[0].qty === 4 && hwOf(rp, /išpjova — rozetė 70×70/).length === 1 && hwOf(rp, /^Montažiniai klijai/).length === 1, 'panel wall: mitre, cut-out and glue rows');
ok(rp.warnings.some(w => /šviestuvas.*kerta skydų sandūrą/.test(w)) && !rp.warnings.some(w => /rozetė.*kerta/.test(w)), 'panel wall: a cut-out over a joint is warned about, one inside a panel is not');
ok(pw.box.model.items[3].ops.length === 1 && pw.box.model.items[3].ops[0].k === 'cut', 'panel wall: the socket is drawn on its panel');
const pw2 = E.panelWall({ W: 2000, H: 1000, cols: [500, 500, 900], rows: 1, joint: 0 });
ok(pw2.panelWall.cols.join() === '500,500,1000', 'panel wall: the last column takes what is left — ' + pw2.panelWall.cols);


// loose boards (name_patches.py): called by their own name; boards with joints and every program as before; "SIENELĖ" finds its board
const lb = mk({ W: 800, H: 720, D: 560, extras: [
  { kind: 'board', or: 'F', name: 'COKOLIS', L: 2400, W: 95, T: 18, x: 0, y: 50, z: -100, qty: 1, join: 'none' },
  { kind: 'board', or: 'F', name: 'SIENELĖ', L: 2400, W: 550, T: 10, x: 0, y: 550, z: 800, qty: 1, join: 'none' },
  { kind: 'board', or: 'V', name: 'VIDURYS', L: 600, W: 500, T: 18, x: 391, y: 20, z: 18, qty: 1, join: 'confirmat' }],
  hand: [{ what: 'Sienelė prie sienos', part: 'SIENELĖ', qty: 1 }] });
const rl = E.buildCabinet(lb, 2, 'T'), px = rl.panels.filter(p => /PAPILD_/.test(p.name)), sh = px.map(p => p.short).join();
ok(sh === '3-COKOLIS,3-SIENELE,3-PERTVARA', 'loose boards: labels ' + sh);
ok(px[0].free && px[1].free && !px[2].free, 'loose boards: only those without joints are loose');
ok(px.every(p => p.role === 'PERTVARA'), 'loose boards: the kind of board is unchanged');
ok(/RANKINIS DARBAS: Sienelė/.test(px[1].note) && !rl.warnings.some(w => /nerasta/.test(w)), 'hand work finds „SIENELĖ“ — ' + px[1].note);

console.log(bad ? bad + ' failed' : 'hand_check: all passed');
process.exit(bad ? 1 : 0);
