# Extra boards with joints (Dec 2026, from the customer's SolidWorks DALIUS_KAB: shelves and a back beside the cabinet, a set-back plinth):
# c.extras kind 'board' — placed in the cabinet's frame (x from the carcass' left face, y from its front, z from its bottom, before legs),
# lying (H), upright like a side (V) or like a back (F); where its edge meets another board's face (a cabinet part or another extra board)
# the joint is drilled with the board's connection type: confirmats, dowels, cams (Minifix + dowels) or none. They are parts of the
# cabinet (list, programs, 3D, drawings), so the app leaves them out of the loose extras.
ENGINE_BLOCK = r'''  /* ---- extra boards with joints (c.extras kind 'board'): a board in the cabinet's frame (x from the carcass' left face, y from its front,
     z from its bottom — before legs / plinth), lying (H), upright as a side (V) or as a back (F); where its edge meets another board's face
     (a cabinet part or another extra board) the joint is drilled with the board's connection: confirmats, dowels, cams or none */
  (function () {
    var xs = (c.extras || []).map(function (x, i) { return { x:x, i:i }; }).filter(function (q) { return q.x && q.x.kind === 'board'; });
    if (!xs.length) return;
    var AXK = { V:0, F:1, H:2 }, OR_LT = { V:'stati kaip šonas', F:'stati kaip nugara', H:'gulsčia' }, JT_LT = { confirmat:'konfirmatai', dowel:'kaiščiai', cam:'ekscentrikai', none:'be jungčių' };
    var dot = function (a, b) { return a[0]*b[0] + a[1]*b[1] + a[2]*b[2]; };
    var extOf = function (p) { var pl = p.place, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
      [0, p.L].forEach(function (a) { [0, p.W].forEach(function (b) { [0, -p.T].forEach(function (e) { for (var i = 0; i < 3; i++) { var q3 = pl.o[i] + pl.u[i]*a + pl.v[i]*b + pl.n[i]*e; mn[i] = Math.min(mn[i], q3); mx[i] = Math.max(mx[i], q3); } }); }); });
      return [[mn[0], mx[0]], [mn[1], mx[1]], [mn[2], mx[2]]]; };
    var axOf = function (p) { var n = p.place.n; return Math.abs(n[0]) > 0.5 ? 0 : Math.abs(n[1]) > 0.5 ? 1 : 2; };
    var locOf = function (p, pt) { var o3 = p.place.o, d3 = [pt[0] - o3[0], pt[1] - o3[1], pt[2] - o3[2]]; return { x:dot(d3, p.place.u), y:dot(d3, p.place.v), n:dot(d3, p.place.n) }; };
    var made = [], usedNm = {};
    xs.forEach(function (q, k) {
      var x = q.x, T = +x.T > 0 ? +x.T : t, L = +x.L, Wd = +x.W, ax = AXK[x.or] != null ? AXK[x.or] : 2, lbl = 'papildoma plokštė „' + (x.name || 'PLOKSTE') + '“';
      if (!(L > 0 && Wd > 0)) { warnOnce(lbl + ': be ilgio ar pločio — nepridėta'); return; }
      var x0 = +x.x || 0, y0 = +x.y || 0, z0 = +x.z || 0;
      var ext = ax === 2 ? [[x0, x0 + L], [y0, y0 + Wd], [z0, z0 + T]] : ax === 0 ? [[x0, x0 + T], [y0, y0 + Wd], [z0, z0 + L]] : [[x0, x0 + L], [y0, y0 + T], [z0, z0 + Wd]];
      var fr = boxFrame(ax, 1), oo = [0, 0, 0]; oo[fr.u] = ext[fr.u][0]; oo[fr.v] = ext[fr.v][0]; oo[ax] = ext[ax][1];
      var base3 = 'PAPILD_' + safeName(x.name || 'PLOKSTE').toUpperCase(), nm3 = base3; usedNm[base3] = (usedNm[base3] || 0) + 1; if (usedNm[base3] > 1) nm3 = base3 + usedNm[base3];
      var type = JT_LT[x.join] ? x.join : (o.joinery === 'cam' ? 'cam' : 'confirmat');
      var p = panel(nm(nm3), ax === 2 ? 'LENTYNA' : 'PERTVARA', ext[fr.u][1] - ext[fr.u][0], ext[fr.v][1] - ext[fr.v][0], T,
        'papildoma plokštė (' + OR_LT[x.or in AXK ? x.or : 'H'] + '), jungtys: ' + JT_LT[type] + '; vidinė pusė viršuje');
      place(p, oo, fr.U, fr.V, fr.n);
      var fac = x.mat && x.mat === mFac, em = x.edgeMat || (fac ? eFac : eCarc);
      p.mat = x.mat || mCarc;
            /* edges by where they face: H e1 front, e2 back, e3 left, e4 right; V e1 front, e2 back, e3 bottom, e4 top; F e1 left, e2 right, e3 bottom, e4 top */
      var ebK = ax === 0 ? ['x0', 'x1', 'y0', 'y1'] : ['y0', 'y1', 'x0', 'x1'];
      p.eb = p.eb || {}; ['e1', 'e2', 'e3', 'e4'].forEach(function (e, j) { p.eb[ebK[j]] = x[e] ? em : ''; });
      p.xi = q.i;   // the 3D drags it by this index
      out.push(p); made.push({ p:p, x:x, ax:ax, ext:ext, fr:fr, type:type, lbl:lbl, T:T });
    });
    var others = out.filter(function (p) { return p.place && !p.drawerOf && p.frontOf == null && !/^(FASADAS|DURYS)$/.test(p.role); });
    made.forEach(function (M) {
      var P = M.p, Pe = M.ext, Pax = M.ax, fr = M.fr, nJ = 0, tol = 0.5;
      others.forEach(function (Q) {
        if (Q === P) return;
        var a = axOf(Q); if (a === Pax) return;
        var Qe = extOf(Q);
        /* boards running through each other */
        if ([0, 1, 2].every(function (i) { return Math.min(Pe[i][1], Qe[i][1]) - Math.max(Pe[i][0], Qe[i][0]) > tol; })) { warnOnce(M.lbl + ': kertasi su ' + Q.name.split('_').pop() + ' — patikrinkite padėtį'); return; }
        var dir = Math.abs(Pe[a][1] - Qe[a][0]) < tol ? 1 : Math.abs(Pe[a][0] - Qe[a][1]) < tol ? -1 : 0; if (!dir) return;
        if (Pe[Pax][0] < Qe[Pax][0] - tol || Pe[Pax][1] > Qe[Pax][1] + tol) return;   // its edge must lie on the other board's face
        var b = 3 - a - Pax, lo = Math.max(Pe[b][0], Qe[b][0]), hi = Math.min(Pe[b][1], Qe[b][1]); if (hi - lo < 30) return;
        if (M.type === 'none') return;
        if (Q.T < 12) { warnOnce(M.lbl + ': prie plonos plokštės (' + num(Q.T) + ' mm) jungčių negręžiama'); return; }
        var w = hi - lo, plane = dir > 0 ? Qe[a][0] : Qe[a][1], mid = (Pe[Pax][0] + Pe[Pax][1]) / 2, edgeK = a === fr.u ? (dir > 0 ? 'x1' : 'x0') : (dir > 0 ? 'y1' : 'y0');
        var bs = boxSpots(w, M.type), ptAt = function (s) { var pt = [0, 0, 0]; pt[a] = plane; pt[Pax] = mid; pt[b] = lo + s; return pt; };
        var qFace = Math.abs(locOf(Q, ptAt(0)).n) < tol ? 'A' : 'B';
        var free = function (s, d) { var l = locOf(Q, ptAt(s)); return !Q.holes.some(function (h) { return (h.through || h.face === qFace || M.type === 'confirmat') && Math.hypot(h.x - l.x, h.y - l.y) < (h.d + d) / 2 + 2; }); };
        var shiftOf = function (s, ds) { var tries = [0, 16, -16, 32, -32, 48, -48]; for (var i = 0; i < tries.length; i++) { var s2 = s + tries[i]; if (s2 < 9 || s2 > w - 9) continue; if (ds.every(function (dd) { return free(s2 + dd[0], dd[1]); })) return tries[i]; } return null; };
        var put = function (s, kind, d, depth, th) { var pt = ptAt(s), lp = locOf(P, pt), lq = locOf(Q, pt);
          if (kind === 'edge') edge(P, edgeK, edgeK[0] === 'x' ? lp.y : lp.x, d, depth);
          else if (kind === 'cam') { var ce = cm.cam.fromEdge, hx = edgeK === 'x0' ? ce : edgeK === 'x1' ? P.L - ce : lp.x, hy = edgeK === 'y0' ? ce : edgeK === 'y1' ? P.W - ce : lp.y; hole(P, M.x.camFace === 'B' ? 'B' : 'A', hx, hy, d, depth); }
          else hole(Q, qFace, lq.x, lq.y, d, depth, th ? { through:true } : null); };
        bs.pos.forEach(function (s, i) {
          var dws = M.type === 'cam' && bs.dowels[i] != null ? [[bs.dowels[i] - s, cm.dowel.d]] : [];
          var sh = shiftOf(s, [[0, M.type === 'cam' ? cm.bolt.d : M.type === 'dowel' ? cm.dowel.d : cf.d]].concat(dws));
          if (sh == null) { warnOnce(M.lbl + ' – ' + Q.name.split('_').pop() + ': jungtis ' + num(s) + ' mm kliūna kitas skyles — praleista'); return; }
          var s2 = s + sh; nJ++;
          if (M.type === 'confirmat') { put(s2, 'edge', cf.pilot.d, cf.pilot.depth); put(s2, 'face', cf.d, 0, true); }
          else if (M.type === 'dowel') { put(s2, 'edge', cm.dowel.d, cm.dowel.depthEdge); put(s2, 'face', cm.dowel.d, cm.dowel.depthFace); }
          else { put(s2, 'cam', cm.cam.d, cm.cam.depth); put(s2, 'edge', cm.bolt.d, cm.bolt.depthEdge); put(s2, 'face', cm.bolt.d, cm.bolt.depthFace);
            dws.forEach(function (dd) { put(s2 + dd[0], 'edge', cm.dowel.d, cm.dowel.depthEdge); put(s2 + dd[0], 'face', cm.dowel.d, cm.dowel.depthFace); }); }
        });
        var qn = Q.name.indexOf('PAPILD_') >= 0 ? Q.name.slice(Q.name.indexOf('PAPILD_') + 7) : Q.name.split('_').pop(); P.note += '; jungtis su ' + qn; Q._xHit = true;
        if (Q.note.indexOf(P.name) < 0) Q.note += '; prie jos ' + P.name.slice(P.name.indexOf('PAPILD_') + 7) + ' (' + JT_LT[M.type] + ')';
      });
      M.nJ = nJ;
    });
    made.forEach(function (M) { if (!M.nJ && !M.p._xHit && M.type !== 'none') warnOnce(M.lbl + ': nesiremia į jokią plokštę — jungčių nėra; patikrinkite X / Y / Z'); delete M.p._xHit; });
    others.forEach(function (Q) { delete Q._xHit; });
    if (made.length) warnOnce('papildomos plokštės su jungtimis — naujos jungtys, patikrinkite pirmą gaminį');
  })();

'''
ANCH = "  if (hb) {   // lift the carcass: the sides' bottom edges stand at z = 0"
UI_BRD = r'''    var LLb = function (a, b2) { return S.lang === 'en' ? b2 : a; };
    var brd = x.kind === 'board' ? '<tr class="xside"><td colspan="8"><div class="row" style="gap:10px;align-items:flex-end;flex-wrap:wrap">' +
      '<div class="f"><span>' + LLb('Padėtis', 'Lies') + '</span>' + seg(b + 'or', x.or === 'V' || x.or === 'F' ? x.or : 'H', [['H', LLb('Gulsčia', 'Flat')], ['V', LLb('Kaip šonas', 'As a side')], ['F', LLb('Kaip nugara', 'As a back')]]) + '</div>' +
      fN('X', b + 'x', x.x == null ? 0 : x.x, 's') + fN('Y', b + 'y', x.y == null ? 0 : x.y, 's') + fN('Z', b + 'z', x.z == null ? 0 : x.z, 's') +
      '<div class="f"><span>' + LLb('Jungtys', 'Joints') + '</span>' + seg(b + 'join', ['confirmat', 'dowel', 'cam', 'none'].indexOf(x.join) >= 0 ? x.join : 'confirmat', [['confirmat', LLb('Konfirmatai', 'Confirmats')], ['dowel', LLb('Kaiščiai', 'Dowels')], ['cam', LLb('Ekscentrikai', 'Cams')], ['none', LLb('Be jungčių', 'None')]]) + '</div>' +
      '</div><p class="note" style="margin:6px 0 0">' + LLb('X, Y, Z — plokštės kampas arčiausiai kairės, priekio ir apačios: X nuo korpuso kairės pusės (į kairę — minusas), Y nuo korpuso priekio gilyn, Z nuo korpuso apačios (be kojelių; žemiau — minusas). Gulsčia: ilgis į šoną, plotis gilyn. Kaip šonas: ilgis aukštyn, plotis gilyn. Kaip nugara: ilgis į šoną, plotis aukštyn. Kur plokštės kraštas remiasi į spintelės ar kitos papildomos plokštės plokštumą, jungtis gręžiama abiejose (žr. 3D ir programas).',
        'X, Y, Z — the board\'s corner nearest the left, front and bottom: X from the carcass\' left face (minus to the left), Y from its front backwards, Z from its bottom (without legs; minus below). Flat: length sideways, width backwards. As a side: length up, width backwards. As a back: length sideways, width up. Where its edge rests on a face of the cabinet or of another extra board, the joint is drilled in both.') + '</p></td></tr>' : '';
'''
PATCHES = [
    ('engine', ANCH, ENGINE_BLOCK + ANCH),
    ('engine', "(c.extras || []).filter(function (x) { return x && (x.kind === 'plinth' || /cokol|plint/i.test(x.name || ''))",
               "(c.extras || []).filter(function (x) { return x && x.kind !== 'board' && (x.kind === 'plinth' || /cokol|plint/i.test(x.name || ''))"),
    ('app', "if (x && (x.kind === 'plinth' || /cokol|plint/i.test(x.name || '')))", "if (x && x.kind !== 'board' && (x.kind === 'plinth' || /cokol|plint/i.test(x.name || '')))"),
    ('app', "    var xn = '„' + (i + 1) + '-' + (x.name || 'DETALE') + '“';", "    if (x.kind === 'board') return;   // a board with joints: a part of the cabinet (engine)\n    var xn = '„' + (i + 1) + '-' + (x.name || 'DETALE') + '“';"),
    ('app', "    return a + (c.extras || []).filter(function (x) { return num(x.L) > 0", "    return a + (c.extras || []).filter(function (x) { return x.kind !== 'board' && num(x.L) > 0"),
    ('app', "    var L0 = num(x.L), W0 = num(x.W), q = Math.max(1, Math.round(num(x.qty) || 1)); if (!(L0 > 0 && W0 > 0)",
            "    if (x.kind === 'board') return;   // among the cabinet's parts\n    var L0 = num(x.L), W0 = num(x.W), q = Math.max(1, Math.round(num(x.qty) || 1)); if (!(L0 > 0 && W0 > 0)"),
    ('app', "    var plin = x.kind === 'plinth' ?", UI_BRD + "    var plin = x.kind === 'plinth' ?"),
    ('app', "</td></tr>' + side + plin;", "</td></tr>' + side + plin + brd;"),
    ('app', "    return '<tr' + (x.kind === 'side' ? ' class=\"xsidehead\"' : '') + '>'", "    return '<tr' + (x.kind === 'side' || x.kind === 'board' ? ' class=\"xsidehead\"' : '') + '>'"),
    ('app', "<button class=\"btn\" data-act=\"addx\" data-v=\"side\">＋ ' + t('exSideAdd') + '</button></div>'",
            "<button class=\"btn\" data-act=\"addx\" data-v=\"side\">＋ ' + t('exSideAdd') + '</button><button class=\"btn\" data-act=\"addx\" data-v=\"board\">＋ ' + (S.lang === 'en' ? 'Board with joints' : 'Plokštė su jungtimis') + '</button></div>'"),
    ('app', "      cc.extras.push(v === 'plinth' ?",
            "      if (v === 'board') { cc.extras.push({ kind:'board', name:(S.lang === 'en' ? 'BOARD' : 'PLOKSTE'), or:'H', x:num(cc.W), y:0, z:Math.round(num(cc.H) / 2), L:300, W:Math.max(100, num(cc.D) - 20), T:num(cc.thick) || 18, qty:1, mat:cc.mat.carc, join:'confirmat', e1:true }); save(); break; }   // a shelf against the right side, outside\n      cc.extras.push(v === 'plinth' ?"),
    ('app', "['L1', 'L2', 'W1', 'W2'][j]", "(x.kind === 'board' ? (S.lang === 'en' ? (x.or === 'V' ? ['Front', 'Back', 'Bottom', 'Top'] : x.or === 'F' ? ['Left', 'Right', 'Bottom', 'Top'] : ['Front', 'Back', 'Left', 'Right']) : (x.or === 'V' ? ['Priekis', 'Galas', 'Apačia', 'Viršus'] : x.or === 'F' ? ['Kairė', 'Dešinė', 'Apačia', 'Viršus'] : ['Priekis', 'Galas', 'Kairė', 'Dešinė'])) : ['L1', 'L2', 'W1', 'W2'])[j]"),
]
