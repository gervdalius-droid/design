/* 42-wallsketch.js — a wall drawn like a CAD sketch (Išdėstymas → a wall's "✏️ Eskizas").
   The wall's outline is a polygon you shape on the wall itself: drag a corner (snaps to millimetres and to the other corners),
   click a line and type its length, double-click a line to add a corner, Delete removes one; draw obstacles (beam, boxing, pipe…)
   by dragging a box on the wall, then move them or pull their corners. Doors / windows and the cabinets on the wall are shown for
   reference. Saved as layout.walls[k].m.poly (41-survey.js reads every size and check from it) and layout.obst. */
(function () {
  var R = window.DBRoomM; if (!R) return;
  var Lx = R.L_, fm = R.fm, SVGNS = 'http://www.w3.org/2000/svg';
  var K = null;   // the open sketch: { wi, P:[[x,z]…], obs:[…], sel, view:{s,tx,ty}, hist:[], ... }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function layout() { var C = R.st(); return C && C.o.proj && C.o.proj.layout; }
  function open(wi) {
    var Ly = layout(); if (!Ly || !Ly.walls[wi]) return;
    var w = Ly.walls[wi], m = w.m || {};
    K = { wi:wi, P:R.outline(Ly, wi).map(function (p) { return [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]; }),
      obs:clone(R.obsOf(Ly).filter(function (o) { return o.wall === wi; })), pS:m.pS == null ? '' : m.pS, pE:m.pE == null ? '' : m.pE, ang:m.ang == null ? '' : m.ang,
      sel:null, tool:'sel', obType:'beam', hist:[], view:null, dirty:false };
    K.ops = (Ly.openings || []).filter(function (o) { return o.wall === wi; });
    K.boxes = (R._boxes && R._boxes[wi]) || [];
    K.H = +Ly.roomH > 0 ? +Ly.roomH : 2600;
    build(); fit(); draw(); side();
  }
  function close(save) {
    if (save && K) {
      var wi = K.wi, P = K.P.map(function (p) { return [p[0], p[1]]; }), lo = Math.min.apply(null, P.map(function (p) { return p[1]; })), r = R.cutH(P, lo + 1) || [0, 0];
      P = P.map(function (p) { return [Math.round((p[0] - r[0]) * 10) / 10, Math.round(p[1] * 10) / 10]; });   // x 0 = the wall's start at the floor
      var H0 = K.H, len = Math.round((r[1] - r[0]) * 10) / 10, obs = K.obs.map(function (o) { var q = clone(o); q.x = Math.round((q.x - r[0]) * 10) / 10; return q; }), pS = K.pS, pE = K.pE, ang = K.ang;
      R.apply(function (Ly) {
        var w = Ly.walls[wi]; if (!w) return; var m = {};
        if (w.m && w.m.ang != null) m.ang = w.m.ang;
        if (ang !== '' && ang != null) m.ang = +ang; else if (ang === '') delete m.ang;
        if (pS !== '' && pS != null) m.pS = +pS; if (pE !== '' && pE != null) m.pE = +pE;
        var rect = P.length === 4 && P.every(function (p) { return (Math.abs(p[0]) < 0.05 || Math.abs(p[0] - len) < 0.05) && (Math.abs(p[1]) < 0.05 || Math.abs(p[1] - H0) < 0.05); });
        if (!rect) m.poly = P;
        if (Object.keys(m).length) w.m = m; else delete w.m;
        if (len > 50) w.len = len;
        Ly.obst = R.obsOf(Ly).filter(function (o) { return o.wall !== wi; }).concat(obs);
      });
    }
    var el = document.getElementById('wsk'); if (el) el.remove(); K = null; document.body.classList.remove('wsk-on');
  }
  function push() { K.hist.push(JSON.stringify({ P:K.P, obs:K.obs })); if (K.hist.length > 80) K.hist.shift(); K.dirty = true; }
  function undo() { var h = K.hist.pop(); if (!h) return; var o = JSON.parse(h); K.P = o.P; K.obs = o.obs; K.sel = null; draw(); side(); }

  /* ------------------------------------------------------------------ the screen */
  function build() {
    var el = document.createElement('div'); el.id = 'wsk'; el.className = 'wsk';
    var LET = 'ABCDEFGH', tb = function (t, lab, tip) { return '<button type="button" class="wsk-b" data-wsk="' + t + '" title="' + esc(tip || lab) + '">' + lab + '</button>'; };
    el.innerHTML = '<div class="wsk-top"><b>✏️ ' + Lx('Siena ', 'Wall ') + LET[K.wi] + ' · ' + Lx('eskizas', 'sketch') + '</b>' +
      '<span class="wsk-tools">' + tb('t:sel', '↖ ' + Lx('Rodyklė', 'Select'), Lx('Tempkite kampus, spauskite liniją ir įveskite ilgį', 'Drag corners, click a line and type its length')) +
      tb('t:pt', '＋ ' + Lx('Kampas', 'Corner'), Lx('Spauskite ant linijos — atsiras naujas kampas', 'Click on a line to add a corner')) +
      '<span class="wsk-ob">' + tb('t:ob', '▭ ' + Lx('Kliūtis', 'Obstacle'), Lx('Nupieškite stačiakampį ant sienos', 'Drag a box on the wall')) +
      '<select data-wsk="obtype">' + Object.keys(R.OB).map(function (t) { return '<option value="' + t + '">' + esc(Lx(R.OB[t].lt, R.OB[t].en)) + '</option>'; }).join('') + '</select></span>' +
      tb('undo', '↶', Lx('Atšaukti (Ctrl+Z)', 'Undo (Ctrl+Z)')) + tb('fit', '⤢', Lx('Visa siena', 'Fit the wall')) + tb('rect', '▢ ' + Lx('Stačiakampis', 'Rectangle'), Lx('Grąžinti tiesią stačiakampę sieną', 'Back to a straight rectangular wall')) + '</span>' +
      '<span class="wsk-end"><button type="button" class="btn ghost" data-wsk="cancel">' + Lx('Atšaukti', 'Cancel') + '</button><button type="button" class="btn primary" data-wsk="save">' + Lx('Išsaugoti', 'Save') + '</button></span></div>' +
      '<div class="wsk-main"><svg class="wsk-svg" id="wsk-svg"></svg><input id="wsk-in" class="wsk-in" type="text" inputmode="decimal" hidden><aside class="wsk-side" id="wsk-side"></aside></div>';
    document.body.appendChild(el); document.body.classList.add('wsk-on');
    var svg = el.querySelector('svg');
    svg.addEventListener('pointerdown', down); svg.addEventListener('pointermove', move); svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    svg.addEventListener('dblclick', dbl); svg.addEventListener('wheel', wheel, { passive:false });
    el.addEventListener('click', click); el.addEventListener('change', change);
    var inp = el.querySelector('#wsk-in');
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); typed(inp.value); } else if (e.key === 'Escape') { inp.hidden = true; } e.stopPropagation(); });
    inp.addEventListener('blur', function () { setTimeout(function () { if (inp && !inp.hidden && document.activeElement !== inp) inp.hidden = true; }, 150); });
  }
  function fit() {
    var svg = document.getElementById('wsk-svg'), W = svg.clientWidth || 900, H = svg.clientHeight || 600, b = R.polyBox(K.P);
    K.obs.forEach(function (o) { b[3] = Math.max(b[3], +o.z + (+o.h || 0)); });
    var mw = b[2] - b[0] || 1000, mh = b[3] - b[1] || 1000, s = Math.min((W - 160) / mw, (H - 130) / mh);
    K.view = { s:s, tx:(W - mw * s) / 2 - b[0] * s, ty:(H + mh * s) / 2 + b[1] * s };
  }
  function sx(x) { return x * K.view.s + K.view.tx; }
  function sy(z) { return -z * K.view.s + K.view.ty; }
  function wx(px) { return (px - K.view.tx) / K.view.s; }
  function wz(py) { return -(py - K.view.ty) / K.view.s; }
  function el(tag, a, txt) { var e = document.createElementNS(SVGNS, tag); for (var k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; return e; }
  function edgeLen(i) { var a = K.P[i], b = K.P[(i + 1) % K.P.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]); }
  function draw() {
    var svg = document.getElementById('wsk-svg'); if (!svg) return; svg.innerHTML = '';
    var W = svg.clientWidth || 900, H = svg.clientHeight || 600, s = K.view.s;
    /* the grid: 100 mm, 1 m stronger */
    var g = el('g', { class:'wsk-grid' }), step = s * 100 < 8 ? 1000 : 100, x0 = Math.floor(wx(0) / step) * step, x1 = wx(W), z0 = Math.floor(wz(H) / step) * step, z1 = wz(0);
    for (var x = x0; x <= x1; x += step) g.appendChild(el('line', { x1:sx(x), y1:0, x2:sx(x), y2:H, class:x % 1000 === 0 ? 'm' : '' }));
    for (var z = z0; z <= z1; z += step) g.appendChild(el('line', { x1:0, y1:sy(z), x2:W, y2:sy(z), class:z % 1000 === 0 ? 'm' : '' }));
    svg.appendChild(g);
    svg.appendChild(el('line', { x1:0, y1:sy(0), x2:W, y2:sy(0), class:'wsk-floor' }));
    /* the wall */
    svg.appendChild(el('polygon', { points:K.P.map(function (p) { return sx(p[0]) + ',' + sy(p[1]); }).join(' '), class:'wsk-wall' }));
    /* reference: openings and cabinets */
    K.ops.forEach(function (o) { var z0 = +o.z || 0, h = +o.h || 2070; svg.appendChild(el('rect', { x:sx(o.x), y:sy(z0 + h), width:o.w * s, height:h * s, class:'wsk-op' }));
      svg.appendChild(el('text', { x:sx(o.x + o.w / 2), y:sy(z0 + h / 2), class:'wsk-opt', 'text-anchor':'middle' }, o.type === 'window' ? Lx('Langas', 'Window') : o.type === 'door' ? Lx('Durys', 'Door') : Lx('Anga', 'Opening'))); });
    K.boxes.forEach(function (b) { svg.appendChild(el('rect', { x:sx(b.x0), y:sy(b.z1), width:(b.x1 - b.x0) * s, height:(b.z1 - b.z0) * s, class:'wsk-cab' }));
      svg.appendChild(el('text', { x:sx((b.x0 + b.x1) / 2), y:sy((b.z0 + b.z1) / 2), class:'wsk-cabt', 'text-anchor':'middle' }, String(b.n))); });
    /* obstacles */
    K.obs.forEach(function (o, i) { var z0 = obZ(o), h = obHt(o), on = K.sel && K.sel.t === 'o' && K.sel.i === i, gg = el('g', { class:'wsk-obg' + (on ? ' on' : '') });
      gg.appendChild(el('rect', { x:sx(o.x), y:sy(z0 + h), width:o.w * s, height:h * s, class:'wsk-obr', 'data-o':i }));
      if (o.w * s > 50 && h * s > 16) gg.appendChild(el('text', { x:sx(o.x + o.w / 2), y:sy(z0 + h / 2) + 4, 'text-anchor':'middle', class:'wsk-obt' }, Lx(R.OB[o.type].lt, R.OB[o.type].en) + ' · ' + Lx('gylis ', 'depth ') + fm(o.d)));
      if (on) [[o.x, z0], [o.x + o.w, z0], [o.x, z0 + h], [o.x + o.w, z0 + h]].forEach(function (c, k) { gg.appendChild(el('rect', { x:sx(c[0]) - 5, y:sy(c[1]) - 5, width:10, height:10, class:'wsk-oh', 'data-oh':k })); });
      svg.appendChild(gg);
      if (on) dimsO(svg, o, z0, h); });
    /* the outline's lines with their lengths, and its corners */
    var n = K.P.length;
    for (var i = 0; i < n; i++) {
      var a = K.P[i], b = K.P[(i + 1) % n], on2 = K.sel && K.sel.t === 'e' && K.sel.i === i, L0 = edgeLen(i);
      svg.appendChild(el('line', { x1:sx(a[0]), y1:sy(a[1]), x2:sx(b[0]), y2:sy(b[1]), class:'wsk-e' + (on2 ? ' on' : ''), 'data-e':i }));
      var mx = (sx(a[0]) + sx(b[0])) / 2, my = (sy(a[1]) + sy(b[1])) / 2, dx = sx(b[0]) - sx(a[0]), dy = sy(b[1]) - sy(a[1]), dl = Math.hypot(dx, dy) || 1, nx = dy / dl, ny = -dx / dl;
      var cx = sx(cent()[0]), cy = sy(cent()[1]); if ((mx + nx * 10 - cx) * nx + (my + ny * 10 - cy) * ny < 0) { nx = -nx; ny = -ny; }   // label outside the wall
      var lab = fm(Math.round(L0 * 2) / 2), dxW = Math.abs(b[0] - a[0]), dzW = Math.abs(b[1] - a[1]);
      if (dzW > dxW && dxW >= 0.5) lab += '  ↔' + fm(Math.round(dxW * 10) / 10); else if (dxW >= dzW && dzW >= 0.5) lab += '  ↕' + fm(Math.round(dzW * 10) / 10);
      if (dl > 26) svg.appendChild(el('text', { x:mx + nx * 18, y:my + ny * 18 + 4, 'text-anchor':'middle', class:'wsk-lab' + (on2 ? ' on' : ''), 'data-e':i }, lab));
    }
    K.P.forEach(function (p, i) { var on3 = K.sel && K.sel.t === 'v' && K.sel.i === i; svg.appendChild(el('circle', { cx:sx(p[0]), cy:sy(p[1]), r:on3 ? 7 : 5.5, class:'wsk-v' + (on3 ? ' on' : ''), 'data-v':i })); });
    if (K.guide) K.guide.forEach(function (gl) { svg.appendChild(el('line', gl.v ? { x1:sx(gl.v), y1:0, x2:sx(gl.v), y2:H, class:'wsk-guide' } : { x1:0, y1:sy(gl.h), x2:W, y2:sy(gl.h), class:'wsk-guide' })); });
    if (K.rub) { var r = K.rub; svg.appendChild(el('rect', { x:sx(Math.min(r[0], r[2])), y:sy(Math.max(r[1], r[3])), width:Math.abs(r[2] - r[0]) * s, height:Math.abs(r[3] - r[1]) * s, class:'wsk-rub' })); }
    svg.style.cursor = K.tool === 'ob' ? 'crosshair' : K.tool === 'pt' ? 'copy' : '';
  }
  function dimsO(svg, o, z0, h) {   // an obstacle's position: from the wall's start and from the floor
    var y = sy(z0) + 16; svg.appendChild(el('line', { x1:sx(0), y1:y, x2:sx(o.x), y2:y, class:'wsk-dl' })); svg.appendChild(el('text', { x:(sx(0) + sx(o.x)) / 2, y:y - 4, 'text-anchor':'middle', class:'wsk-dt' }, fm(o.x)));
    var x = sx(o.x + o.w) + 14; svg.appendChild(el('line', { x1:x, y1:sy(0), x2:x, y2:sy(z0), class:'wsk-dl' })); svg.appendChild(el('text', { x:x + 4, y:(sy(0) + sy(z0)) / 2, class:'wsk-dt' }, fm(z0)));
  }
  function cent() { var b = R.polyBox(K.P); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; }
  function topAt(x) { var c = R.cutV(K.P, x); return c ? c[1] : K.H; }
  function obZ(o) { var t = R.OB[o.type] || {}; return t.top && (o.z === '' || o.z == null) ? topAt(o.x + o.w / 2) - (+o.h || t.h) : (+o.z || 0); }
  function obHt(o) { var h = +o.h; return h > 0 ? h : topAt(o.x + o.w / 2) - obZ(o); }

  /* ------------------------------------------------------------------ the side panel: what is selected, the wall's sizes */
  function side() {
    var sd = document.getElementById('wsk-side'); if (!sd) return;
    var lo = Math.min.apply(null, K.P.map(function (p) { return p[1]; })), hi = Math.max.apply(null, K.P.map(function (p) { return p[1]; }));
    var rf = R.cutH(K.P, lo + 1), rm = R.cutH(K.P, 1200), rt = rf ? R.cutH(K.P, Math.min(topAt(rf[0] + 0.5), topAt(rf[1] - 0.5)) - 1) : R.cutH(K.P, hi - 1);   // at the ceiling: just under its lower corner
    var row = function (a, b) { return '<div class="wsk-r"><span>' + a + '</span><b>' + b + '</b></div>'; };
    var h = '<div class="lbl">' + Lx('Siena', 'The wall') + '</div>' +
      row(Lx('Plotis prie grindų', 'Width at the floor'), rf ? fm(rf[1] - rf[0]) : '—') + row(Lx('Plotis 1200 aukštyje', 'Width at 1200'), rm ? fm(rm[1] - rm[0]) : '—') + row(Lx('Plotis prie lubų', 'Width at the ceiling'), rt ? fm(rt[1] - rt[0]) : '—') +
      row(Lx('Aukštis kairėje', 'Height at the left'), rf ? fm(topAt(rf[0] + 0.5)) : '—') + row(Lx('Aukštis dešinėje', 'Height at the right'), rf ? fm(topAt(rf[1] - 0.5)) : '—');
    var S2 = K.sel, num = function (k, lab, v, ph) { return '<label class="wsk-f"><span>' + lab + '</span><input type="text" inputmode="decimal" data-wsk="f:' + k + '" value="' + (v === '' || v == null ? '' : fm(v)) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '></label>'; };
    if (S2 && S2.t === 'v') { var p = K.P[S2.i]; h += '<div class="lbl">' + Lx('Kampas ', 'Corner ') + (S2.i + 1) + '</div>' + num('vx', 'X', p[0]) + num('vz', 'Z (' + Lx('aukštis', 'height') + ')', p[1]) +
      (K.P.length > 3 ? '<button type="button" class="btn ghost" data-wsk="vdel">' + Lx('Ištrinti kampą', 'Delete the corner') + ' (Del)</button>' : ''); }
    if (S2 && S2.t === 'e') h += '<div class="lbl">' + Lx('Linija ', 'Line ') + (S2.i + 1) + '</div>' + num('elen', Lx('Ilgis', 'Length'), Math.round(edgeLen(S2.i) * 10) / 10) +
      '<p class="note">' + Lx('Pakeitus ilgį, juda linijos galas (kartu su tiesia gretima linija).', 'Changing the length moves the line\'s end (and a straight line after it).') + '</p><button type="button" class="btn ghost" data-wsk="split">' + Lx('Įterpti kampą per vidurį', 'Add a corner in the middle') + '</button>';
    if (S2 && S2.t === 'o') { var o = K.obs[S2.i]; h += '<div class="lbl">' + esc(Lx(R.OB[o.type].lt, R.OB[o.type].en)) + '</div>' +
      '<label class="wsk-f"><span>' + Lx('Tipas', 'Type') + '</span><select data-wsk="f:otype">' + Object.keys(R.OB).map(function (t) { return '<option value="' + t + '"' + (t === o.type ? ' selected' : '') + '>' + esc(Lx(R.OB[t].lt, R.OB[t].en)) + '</option>'; }).join('') + '</select></label>' +
      num('ox', Lx('Nuo sienos pradžios', 'From the wall start'), o.x) + num('ow', Lx('Plotis', 'Width'), o.w) + num('oz', Lx('Apačia nuo grindų', 'Bottom from the floor'), o.z, (R.OB[o.type] || {}).top ? Lx('po lubomis', 'under the ceiling') : '0') +
      num('oh', Lx('Aukštis', 'Height'), o.h, Lx('iki lubų', 'to the ceiling')) + num('od', Lx('Gylis nuo sienos', 'Depth from the wall'), o.d) +
      '<button type="button" class="btn ghost" data-wsk="odel">' + Lx('Ištrinti kliūtį', 'Delete the obstacle') + ' (Del)</button>'; }
    h += '<div class="lbl">' + Lx('Ko nematyti brėžinyje', 'Not seen in the drawing') + '</div>' +
      num('pS', Lx('Nuokrypis kairėje (viršus į patalpą +)', 'Plumb at the left (top into the room +)'), K.pS, '0') + num('pE', Lx('Nuokrypis dešinėje', 'Plumb at the right'), K.pE, '0') +
      (K.wi > 0 ? num('ang', Lx('Kampas su ankstesne siena, °', 'Angle with the previous wall, °'), K.ang, '90') : '') +
      '<p class="note wsk-help">' + Lx('Tempkite kampus (Shift — tik tiesiai) · spauskite liniją ar jos skaičių ir įveskite ilgį · dukart spauskite liniją — naujas kampas · Del — ištrinti · ratukas — mastelis, tempimas tuščioje vietoje — slinkti · Ctrl+Z — atšaukti.',
        'Drag corners (Shift: straight only) · click a line or its number and type the length · double-click a line for a new corner · Del deletes · wheel zooms, drag on empty space pans · Ctrl+Z undoes.') + '</p>';
    sd.innerHTML = h;
  }

  /* ------------------------------------------------------------------ typing a length straight on the drawing */
  function ask(i) {
    var inp = document.getElementById('wsk-in'), a = K.P[i], b = K.P[(i + 1) % K.P.length], svg = document.getElementById('wsk-svg'), r = svg.getBoundingClientRect(), host = svg.parentNode.getBoundingClientRect();
    inp.hidden = false; inp.value = fm(Math.round(edgeLen(i) * 10) / 10); inp.style.left = ((sx(a[0]) + sx(b[0])) / 2 + r.left - host.left - 45) + 'px'; inp.style.top = ((sy(a[1]) + sy(b[1])) / 2 + r.top - host.top - 16) + 'px';
    inp.dataset.e = i; setTimeout(function () { inp.focus(); inp.select(); }, 0);
  }
  function typed(v) { var inp = document.getElementById('wsk-in'), x = parseNum(v); inp.hidden = true; if (x == null || x <= 0) return; setLen(+inp.dataset.e, x); }
  function parseNum(v) { if (v == null || String(v).trim() === '') return null; var x = +String(v).replace(',', '.').replace(/\s/g, ''); return isFinite(x) ? x : null; }
  function setLen(i, Lnew) {
    var n = K.P.length, j = (i + 1) % n, a = K.P[i], b = K.P[j], L0 = edgeLen(i); if (L0 < 0.01) return; push();
    var d = [(b[0] - a[0]) / L0, (b[1] - a[1]) / L0], nb = [a[0] + d[0] * Lnew, a[1] + d[1] * Lnew], mv = [nb[0] - b[0], nb[1] - b[1]];
    K.P[j] = [r1(nb[0]), r1(nb[1])];
    var k = (j + 1) % n, c = K.P[k], flat = Math.abs(b[1] - a[1]) < Math.abs(b[0] - a[0]) * 0.05, ax = Math.abs(c[0] - b[0]) < 0.05;   // a width typed: the upright line after it stays upright; a height typed: only its corner moves
    if (flat && ax && k !== i) K.P[k] = [r1(c[0] + mv[0]), r1(c[1] + mv[1])];
    draw(); side();
  }
  function r1(v) { return Math.round(v * 10) / 10; }

  /* ------------------------------------------------------------------ the mouse */
  var drag = null;
  function pt(e) { var r = document.getElementById('wsk-svg').getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function hit(p) {
    var best = null, d2 = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    K.P.forEach(function (v, i) { var d = d2(p, [sx(v[0]), sy(v[1])]); if (d < 10 && (!best || d < best.d)) best = { t:'v', i:i, d:d }; }); if (best) return best;
    if (K.sel && K.sel.t === 'o') { var o = K.obs[K.sel.i], z0 = obZ(o), h = obHt(o); [[o.x, z0], [o.x + o.w, z0], [o.x, z0 + h], [o.x + o.w, z0 + h]].forEach(function (c, k) { if (d2(p, [sx(c[0]), sy(c[1])]) < 9) best = { t:'oh', i:K.sel.i, k:k }; }); if (best) return best; }
    for (var i = 0; i < K.P.length; i++) { var a = K.P[i], b = K.P[(i + 1) % K.P.length], A = [sx(a[0]), sy(a[1])], B = [sx(b[0]), sy(b[1])], ab = [B[0] - A[0], B[1] - A[1]], l2 = ab[0] * ab[0] + ab[1] * ab[1] || 1, t = Math.max(0, Math.min(1, ((p[0] - A[0]) * ab[0] + (p[1] - A[1]) * ab[1]) / l2)), q = [A[0] + ab[0] * t, A[1] + ab[1] * t], d = d2(p, q);
      if (d < 8 && (!best || d < best.d)) best = { t:'e', i:i, d:d, at:t }; }
    if (best) return best;
    var lab = document.elementFromPoint && null; void lab;
    for (var j = K.obs.length - 1; j >= 0; j--) { var o2 = K.obs[j], zz = obZ(o2), hh = obHt(o2), X = wx(p[0]), Z = wz(p[1]); if (X >= o2.x && X <= o2.x + o2.w && Z >= zz && Z <= zz + hh) return { t:'o', i:j }; }
    return null;
  }
  function snap(X, Z, self, shift, from) {
    var step = K.view.s < 0.12 ? 5 : 1; X = Math.round(X / step) * step; Z = Math.round(Z / step) * step; K.guide = [];
    var tol = 4 / K.view.s, bx = null, bz = null;
    K.P.forEach(function (v, i) { if (i === self) return; if (Math.abs(v[0] - X) < tol && (bx == null || Math.abs(v[0] - X) < Math.abs(bx - X))) bx = v[0]; if (Math.abs(v[1] - Z) < tol && (bz == null || Math.abs(v[1] - Z) < Math.abs(bz - Z))) bz = v[1]; });
    if (Math.abs(Z) < tol) bz = 0;
    if (bx != null) { X = bx; K.guide.push({ v:bx }); } if (bz != null) { Z = bz; K.guide.push({ h:bz }); }
    if (shift && from) { if (Math.abs(X - from[0]) > Math.abs(Z - from[1])) Z = from[1]; else X = from[0]; }
    return [r1(X), r1(Z)];
  }
  function down(e) {
    if (!K) return; var p = pt(e), svg = document.getElementById('wsk-svg'); svg.setPointerCapture(e.pointerId); document.getElementById('wsk-in').hidden = true;
    var tgt = e.target, eIdx = tgt.getAttribute && tgt.getAttribute('data-e');
    if (K.tool === 'ob') { push(); var X = r1(wx(p[0])), Z = r1(wz(p[1])); drag = { t:'new', a:[X, Z] }; K.rub = [X, Z, X, Z]; return; }
    var h = hit(p);
    if (K.tool === 'pt') { if (h && h.t === 'e') { push(); var a = K.P[h.i], b = K.P[(h.i + 1) % K.P.length]; K.P.splice(h.i + 1, 0, [r1(a[0] + (b[0] - a[0]) * h.at), r1(a[1] + (b[1] - a[1]) * h.at)]); K.sel = { t:'v', i:h.i + 1 }; K.tool = 'sel'; draw(); side(); } return; }
    if (eIdx != null && tgt.tagName === 'text') { K.sel = { t:'e', i:+eIdx }; draw(); side(); ask(+eIdx); return; }
    if (h && h.t === 'v') { push(); K.sel = { t:'v', i:h.i }; drag = { t:'v', i:h.i, from:K.P[h.i].slice(), moved:false }; draw(); side(); return; }
    if (h && h.t === 'oh') { push(); var o = K.obs[h.i]; drag = { t:'oh', i:h.i, k:h.k, o:clone(o), z0:obZ(o), h:obHt(o) }; return; }
    if (h && h.t === 'e') { var now = Date.now(), dbl2 = K.lastE && K.lastE.i === h.i && now - K.lastE.t < 400; K.lastE = { i:h.i, t:now };
      if (dbl2) { K.lastE = null; push(); var a2 = K.P[h.i], b2 = K.P[(h.i + 1) % K.P.length]; K.P.splice(h.i + 1, 0, [r1(a2[0] + (b2[0] - a2[0]) * h.at), r1(a2[1] + (b2[1] - a2[1]) * h.at)]); K.sel = { t:'v', i:h.i + 1 }; document.getElementById('wsk-in').hidden = true; draw(); side(); return; }   // a double click (the drawing is redrawn between the clicks, so the browser's dblclick does not come)
      K.sel = { t:'e', i:h.i }; draw(); side(); ask(h.i); return; }
    if (h && h.t === 'o') { push(); K.sel = { t:'o', i:h.i }; var o3 = K.obs[h.i]; drag = { t:'o', i:h.i, p0:[wx(p[0]), wz(p[1])], o:clone(o3), z0:obZ(o3) }; draw(); side(); return; }
    K.sel = null; drag = { t:'pan', p0:p, v0:{ tx:K.view.tx, ty:K.view.ty } }; draw(); side();
  }
  function move(e) {
    if (!K || !drag) return; var p = pt(e);
    if (drag.t === 'pan') { K.view.tx = drag.v0.tx + p[0] - drag.p0[0]; K.view.ty = drag.v0.ty + p[1] - drag.p0[1]; draw(); return; }
    if (drag.t === 'v') { K.P[drag.i] = snap(wx(p[0]), wz(p[1]), drag.i, e.shiftKey, drag.from); drag.moved = true; draw(); return; }
    if (drag.t === 'new') { K.rub[2] = r1(wx(p[0])); K.rub[3] = r1(wz(p[1])); draw(); return; }
    if (drag.t === 'o') { var o = K.obs[drag.i], dX = Math.round(wx(p[0]) - drag.p0[0]), dZ = Math.round(wz(p[1]) - drag.p0[1]); o.x = r1(drag.o.x + dX); if (o.z !== '' && o.z != null) o.z = r1(Math.max(0, drag.z0 + dZ)); draw(); return; }
    if (drag.t === 'oh') { var o2 = K.obs[drag.i], X = Math.round(wx(p[0])), Z = Math.round(wz(p[1])), x0 = drag.o.x, x1 = drag.o.x + drag.o.w, z0 = drag.z0, z1 = drag.z0 + drag.h;
      if (drag.k === 0 || drag.k === 2) x0 = Math.min(X, x1 - 10); else x1 = Math.max(X, x0 + 10);
      if (drag.k === 0 || drag.k === 1) z0 = Math.min(Z, z1 - 10); else z1 = Math.max(Z, z0 + 10);
      o2.x = x0; o2.w = x1 - x0; o2.z = Math.max(0, z0); o2.h = z1 - Math.max(0, z0); draw(); return; }
  }
  function up(e) {
    if (!K || !drag) return; var d = drag; drag = null; K.guide = null;
    if (d.t === 'new') { var r = K.rub; K.rub = null; var x0 = Math.min(r[0], r[2]), x1 = Math.max(r[0], r[2]), z0 = Math.min(r[1], r[3]), z1 = Math.max(r[1], r[3]);
      z0 = Math.max(0, z0); if (x1 - x0 < 10 || z1 - z0 < 10) { K.hist.pop(); draw(); return; }   // nothing under the floor
      var t = K.obType, D = R.OB[t] || R.OB.other; K.obs.push({ id:'b' + Math.random().toString(36).slice(2, 9), type:t, wall:K.wi, x:Math.round(x0), w:Math.round(x1 - x0), z:Math.max(0, Math.round(z0)), h:Math.round(z1 - Math.max(0, z0)), d:D.d });
      K.sel = { t:'o', i:K.obs.length - 1 }; K.tool = 'sel'; toolBtns(); }
    if (d.t === 'v' && !d.moved) K.hist.pop();
    draw(); side();
  }
  function dbl(e) { if (!K) return; var h = hit(pt(e)); if (h && h.t === 'e') { push(); var a = K.P[h.i], b = K.P[(h.i + 1) % K.P.length]; K.P.splice(h.i + 1, 0, [r1(a[0] + (b[0] - a[0]) * h.at), r1(a[1] + (b[1] - a[1]) * h.at)]); K.sel = { t:'v', i:h.i + 1 }; document.getElementById('wsk-in').hidden = true; draw(); side(); } }
  function wheel(e) { if (!K) return; e.preventDefault(); var p = pt(e), X = wx(p[0]), Z = wz(p[1]), f = e.deltaY < 0 ? 1.15 : 1 / 1.15; K.view.s *= f; K.view.tx = p[0] - X * K.view.s; K.view.ty = p[1] + Z * K.view.s; draw(); }
  function toolBtns() { var top = document.querySelector('#wsk .wsk-tools'); if (!top) return; top.querySelectorAll('[data-wsk^="t:"]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-wsk') === 't:' + K.tool); }); }

  function click(e) {
    var b = e.target.closest('[data-wsk]'); if (!b || !K || b.tagName === 'INPUT' || b.tagName === 'SELECT') return; var a = b.getAttribute('data-wsk');
    if (a.indexOf('t:') === 0) { K.tool = a.slice(2); toolBtns(); draw(); return; }
    if (a === 'save') return close(true);
    if (a === 'cancel') { if (!K.dirty || window.confirm(Lx('Išeiti neišsaugojus eskizo pakeitimų?', 'Leave without saving the sketch?'))) close(false); return; }
    if (a === 'undo') return undo();
    if (a === 'fit') { fit(); draw(); return; }
    if (a === 'rect') { push(); var bb = R.polyBox(K.P), lo = R.cutH(K.P, bb[1] + 1) || [bb[0], bb[2]]; K.P = [[lo[0], 0], [lo[1], 0], [lo[1], K.H], [lo[0], K.H]]; K.sel = null; draw(); side(); return; }
    if (a === 'vdel') return delSel();
    if (a === 'odel') return delSel();
    if (a === 'split' && K.sel && K.sel.t === 'e') { push(); var i = K.sel.i, p0 = K.P[i], p1 = K.P[(i + 1) % K.P.length]; K.P.splice(i + 1, 0, [r1((p0[0] + p1[0]) / 2), r1((p0[1] + p1[1]) / 2)]); K.sel = { t:'v', i:i + 1 }; draw(); side(); return; }
  }
  function change(e) {
    var t = e.target, a = t.getAttribute && t.getAttribute('data-wsk'); if (!a || !K) return;
    if (a === 'obtype') { K.obType = t.value; K.tool = 'ob'; toolBtns(); draw(); return; }
    if (a.indexOf('f:') !== 0) return; var k = a.slice(2), v = t.value, x = parseNum(v);
    if (k === 'pS' || k === 'pE' || k === 'ang') { K[k] = x == null ? '' : x; K.dirty = true; return; }
    if (k === 'elen' && K.sel && K.sel.t === 'e') { if (x > 0) setLen(K.sel.i, x); return; }
    if ((k === 'vx' || k === 'vz') && K.sel && K.sel.t === 'v' && x != null) { push(); K.P[K.sel.i][k === 'vx' ? 0 : 1] = r1(x); draw(); side(); return; }
    if (K.sel && K.sel.t === 'o') { var o = K.obs[K.sel.i]; push();
      if (k === 'otype') o.type = v; else if (k === 'ox' && x != null) o.x = x; else if (k === 'ow' && x > 0) o.w = x; else if (k === 'oz') o.z = x == null ? '' : x; else if (k === 'oh') o.h = x == null || x <= 0 ? '' : x; else if (k === 'od' && x > 0) o.d = x;
      draw(); side(); }
  }
  function delSel() { if (!K.sel) return; push(); if (K.sel.t === 'v' && K.P.length > 3) K.P.splice(K.sel.i, 1); else if (K.sel.t === 'o') K.obs.splice(K.sel.i, 1); else K.hist.pop(); K.sel = null; draw(); side(); }
  document.addEventListener('keydown', function (e) {
    if (!K) return; var tag = (e.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); delSel(); }
    else if (e.key === 'Escape') { if (K.tool !== 'sel') { K.tool = 'sel'; toolBtns(); draw(); } else { K.sel = null; draw(); side(); } }
  });
  window.addEventListener('resize', function () { if (K) draw(); });
  /* the wall row's ✏️ button (41-survey.js rowBtn) */
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-rmm="sketch"]'); if (!b) return; e.preventDefault(); e.stopPropagation(); open(+b.getAttribute('data-v')); }, true);
  R.sketch = open;
})();
