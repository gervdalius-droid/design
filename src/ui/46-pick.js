/* 46-pick.js — click a board in the 3-D picture and change it right there: its material, and what makes sense for
   that kind of board (remove a back or a rail, make a side visible, jump to its settings, check its edges).
   The 3-D widget already knows which part is under a point (DBAssembly.pickAt, used for dropping materials);
   this adds a small card at the click. Not in the joints / boards modes, which have their own clicks.
   An extra board with joints (Priedai) has a card of its own: its name, how it is moved and sized in the picture, a way to its
   card in Priedai and to remove it; that card in turn shows it here ("Rodyti 3D vaizde"). */
var nvpS = { down: null, part: null, el: null };
/* an extra board with joints (c.extras kind 'board', the engine's PAPILD_… part): its place in c.extras, else -1.
   Its card is its own: its name, how to move and size it in the picture, its settings in Priedai, removing it. */
function nvpXi(part) {
  if (!part || part.kind !== 'panel' || !/PAPILD_/.test(part.name || '')) return -1;
  var c = cur(), inf = S._info && S._info[S.sel], p = inf && inf.r ? inf.r.panels.filter(function (q) { return q.name === part.name; })[0] : null;
  return p && p.xi != null && c && c.extras && c.extras[p.xi] && c.extras[p.xi].kind === 'board' ? p.xi : -1;
}
/* its length × width × thickness as its settings name them (flat: length sideways, width in depth; as a side: length up;
   as a back: length sideways, width up), from the built part — a flat board that fills its column has a length too */
function nvpXsize(x, p) {
  var e = typeof nv3dExt === 'function' && p && p.place ? nv3dExt(p) : null; if (!e) return [num(x.L), num(x.W), num(x.T)];
  var d = e.map(function (q) { return Math.round((q[1] - q[0]) * 10) / 10; }), or = x.or === 'V' || x.or === 'F' ? x.or : 'H';
  return or === 'V' ? [d[2], d[1], d[0]] : or === 'F' ? [d[0], d[2], d[1]] : [d[0], d[1], d[2]];
}
var NVP_ICO = {   // drawn, one stroke: move, an edge pulled out, Shift, two boards joined
  move: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.5v15M2.5 10h15M7.6 4.9 10 2.5l2.4 2.4M7.6 15.1 10 17.5l2.4-2.4M4.9 7.6 2.5 10l2.4 2.4M15.1 7.6l2.4 2.4-2.4 2.4"/></svg>',
  edge: '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.5" y="5" width="8.5" height="10" rx="1.2"/><path d="M13.5 10h4.5M15.9 7.9 18 10l-2.1 2.1"/></svg>',
  shift: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.8 3.2 10H7v6.5h6V10h3.8z"/></svg>',
  joint: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 2.5h4v11h10.5v4H3z"/><path d="M5 15.5h.01"/></svg>'
};
/* how to use the board: in the picture it is dragged (moved, sized by an edge, Shift for no snapping); where it meets
   another board it is joined. Short, once the person has dragged one (48-view3drag.js keeps that). */
function nvpHow(c, x, short) {
  var j = ['confirmat', 'dowel', 'cam', 'none'].indexOf(x.join) >= 0 ? x.join : (c.cnc && c.cnc.joinery === 'cam' ? 'cam' : 'confirmat');
  var row = function (ico, html) { return '<li>' + ico + '<span>' + html + '</span></li>'; };
  var joints = row(NVP_ICO.joint, j === 'none' ? L('<b>Be jungčių</b> — plokštė tik išpjaunama', '<b>No joints</b> — the board is only cut')
    : L('<b>Jungtys</b> ten, kur ji remiasi į plokštę: ', '<b>Joints</b> where it meets a board: ') +
      { confirmat: L('konfirmatai', 'confirmats'), dowel: L('kaiščiai', 'dowels'), cam: L('ekscentrikai', 'cams') }[j]);
  if (short) return '<ul class="nvp-how short">' + row(NVP_ICO.move, L('Tempkite — perkelti · už krašto — dydis · <kbd>Shift</kbd> — be prilipimo', 'Drag to move · an edge to resize · <kbd>Shift</kbd> — no snapping')) + joints + '</ul>';
  return '<ul class="nvp-how">' + row(NVP_ICO.move, L('<b>Tempkite</b> — perkelsite; prilimpa prie plokščių šalia', '<b>Drag it</b> to move — it snaps to boards beside it')) +
    row(NVP_ICO.edge, L('<b>Tempkite už krašto</b> — pailginsite ar sutrumpinsite', '<b>Drag an edge</b> to make it longer or shorter')) +
    row(NVP_ICO.shift, L('<b>Laikykite <kbd>Shift</kbd></b> tempdami — be prilipimo', '<b>Hold <kbd>Shift</kbd></b> while dragging — no snapping')) + joints + '</ul>';
}
function nvpXused() { try { return localStorage.getItem('dbKurejas.xdragUsed') === '1'; } catch (e) { return false; } }
/* the board's first piece in the 3-D picture: { p: the built part, m: its mesh }, when the picture is up */
function nvpXmesh(xi) {
  var inf = S._info && S._info[S.sel], p = inf && inf.r ? inf.r.panels.filter(function (q) { return q.xi === xi && !q.xrep; })[0] : null;
  var m = p && typeof nv3On === 'function' && nv3On() && NV3.root && NV3.cam && NV3.R ? (NV3.pick || []).filter(function (o) { return o.userData.key === p.key && o.userData.part; })[0] : null;
  return m ? { p: p, m: m } : null;
}
/* Priedai with this board's card in view and lit, and the board lit in the picture as long (an expanded 3-D view steps back so
   the card is seen) */
function nvpXset(xi) {
  if (typeof NV3 !== 'undefined') NV3.full = false;
  nvGo({ topic: 'addons' });
  var el = document.getElementById('nvt-x-' + xi); if (!el) return;
  try { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { el.scrollIntoView(); }
  el.classList.add('nv-flash'); setTimeout(function () { el.classList.remove('nv-flash'); }, 1800);
  var hit = nvpXmesh(xi); if (!hit) return;
  nv3Mark(hit.m); setTimeout(function () { if (!nvpS.el && NV3.mark && NV3.markKey === hit.p.key) nv3Mark(null); }, 1800);
}
function nvpXrm(xi) {   // the live command: it removes the part and offers to bring it back
  var bt = document.createElement('button'); bt.hidden = true; bt.setAttribute('data-act', 'rmx'); bt.setAttribute('data-i', String(xi));
  app.appendChild(bt); bt.click(); if (bt.parentNode) bt.remove();
}
/* from its card in Priedai: the 3-D picture, the board marked and its card open beside it */
function nvpShowX(xi) {
  var c0 = cur(); if (!c0 || !c0.extras || !c0.extras[xi]) return;
  NV.view = '3d'; render();
  var tries = 0;
  (function find() {
    var hit = nvpXmesh(xi), p = hit && hit.p, m = hit && hit.m;
    if (!m) { if (++tries < 60 && cur() === c0) setTimeout(find, 50); return; }
    NV3.root.updateMatrixWorld(true);
    var e = nv3dExt(p), s = nv3dScr(e.map(function (q) { return (q[0] + q[1]) / 2; })), rc = NV3.R.domElement.getBoundingClientRect();
    var x = Math.max(rc.left + 4, Math.min(rc.right - 4, rc.left + s[0])), y = Math.max(rc.top + 4, Math.min(rc.bottom - 4, rc.top + s[1]));
    nvpOpen(m.userData.part, x, y); nv3Mark(m);
  })();
}
document.addEventListener('click', function (e) { var bt = e.target.closest ? e.target.closest('[data-nvx3]') : null; if (bt) { e.preventDefault(); nvpShowX(+bt.getAttribute('data-nvx3')); } });
function nvpName(part, p) {
  var xi = nvpXi(part); if (xi >= 0) return String(cur().extras[xi].name || '').trim() || L('Papildoma plokštė', 'Extra board');
  if (part.kind === 'worktop') return L('Stalviršis', 'Worktop');
  if (part.kind === 'plinth') return L('Cokolis', 'Plinth');
  var r = part.role || '', m = [[/^KAIRE/, 'Kairys šonas', 'Left side'], [/^DESINE/, 'Dešinys šonas', 'Right side'], [/^DUGNAS/, 'Dugnas', 'Bottom'], [/^VIRSUS/, 'Viršus', 'Top'],
    [/^NUGARA/, 'Nugara (kieta)', 'Back (solid)'], [/^PLAUSAS/, 'Nugara (plaušas)', 'Back (fibreboard)'], [/^JUOSTA_PRIEKIS/, 'Priekinė surišimo juosta', 'Front rail'], [/^JUOSTA/, 'Galinė surišimo juosta', 'Back rail'],
    [/^LENTYNA/, 'Lentyna', 'Shelf'], [/^FASADAS/, 'Stalčiaus fasadas', 'Drawer front'], [/^DURYS/, 'Durys', 'Door'], [/^PERTVARA/, 'Pertvara', 'Partition']];
  for (var i = 0; i < m.length; i++) if (m[i][0].test(r)) return L(m[i][1], m[i][2]);
  return (p && p.short) || r;
}
function nvpClose() { if (nvpS.el) { nvpS.el.remove(); nvpS.el = null; } nvpS.part = null; if (typeof nv3Mark === 'function' && typeof NV3 !== 'undefined' && (NV3.mark || NV3.markKey || NV3.markPart)) nv3Mark(null); }
function nvpOpen(part, x, y) {
  nvpClose();
  var c = cur(), inf = S._info && S._info[S.sel]; if (!c || !inf || !inf.r) return;
  var p = part.kind === 'panel' ? inf.r.panels.filter(function (q) { return q.name === part.name; })[0] : null, role = part.role || '';
  var tg = matTarget(c, part), wt = inf.r.worktop, pi = plinthIdx(c);
  var matNow = part.kind === 'worktop' ? (c.worktop && c.worktop.mat) || '' : part.kind === 'plinth' ? (pi >= 0 ? c.extras[pi].mat : '') || '' : (p && p.mat) || '';
  var size = p ? fmt(p.L) + ' × ' + fmt(p.W) + ' × ' + fmt(p.T) + ' mm' : part.kind === 'worktop' && wt ? fmt(wt.L) + ' × ' + fmt(wt.y1 - wt.y0) + ' × ' + fmt(wt.T) + ' mm' : '';
  var xi = nvpXi(part), xb = xi >= 0 ? c.extras[xi] : null, foot = '';
  if (xb) { var nn = Math.max(1, Math.round(+xb.n) || 1);   // an extra board: what it is, in its settings' own words and order
    size = L('Papildoma plokštė', 'Extra board') + ' · ' + nvpXsize(xb, p).map(fmt).join(' × ') + ' mm' + (nn > 1 ? ' · ' + L(nn + ' vienodos', nn + ' alike') : ''); }
  var b = function (k, label, cls) { return '<button type="button" class="nv-btn sm ' + (cls || '') + '" data-nvp="' + k + '">' + label + '</button>'; }, acts = '';
  var scope = tg ? (tg[0] === 'carc' || /^side/.test(tg[0]) ? L('keičia visą karkasą', 'changes the whole carcass') : tg[0] === 'facade' ? L('keičia visus fasadus', 'changes all fronts') : tg[0] === 'back' ? L('keičia nugarą', 'changes the back') : /^x:/.test(tg[0]) ? L('tik ši plokštė', 'this board only') : '') : '';
  if (/^(NUGARA|PLAUSAS)/.test(role)) acts += b('backswap', /^NUGARA/.test(role) ? L('Keisti į plaušą', 'Make it fibreboard') : L('Keisti į kietą 18 mm', 'Make it solid 18 mm')) + b('backoff', L('Pašalinti nugarą', 'Remove the back'), 'danger');
  if (/^JUOSTA/.test(role)) acts += b('railoff', L('Pašalinti juostą', 'Remove this rail'), 'danger');
  if (/^(KAIRE|DESINE)/.test(role)) { var sd = /^KAIRE/.test(role) ? 'L' : 'R', on = !!(c.vis && c.vis[sd]); acts += b('vis' + sd, on ? L('Nebe matomas šonas', 'Not a visible side') : L('Matomas šonas (fasadų medžiaga)', 'Visible side (front material)')); }
  if (part.kind === 'worktop') acts += b('wtoff', L('Pašalinti stalviršį', 'Remove the worktop'), 'danger');
  if (part.kind === 'plinth') acts += b('ploff', L('Pašalinti cokolį', 'Remove the plinth'), 'danger');
  var grain = '';
  if (p && p.key && !(p.T < 8)) { var gv = !!p.grainVert, gb = function (dir, on, arrow, label) { return '<button type="button" class="nvp-gb' + (on ? ' on' : '') + '" data-nvp="grain:' + dir + '" aria-pressed="' + on + '"><i>' + arrow + '</i><span>' + label + '</span></button>'; };
    grain = '<div class="nvp-grain"><span>' + L('Tekstūros kryptis', 'Grain direction') + ' <i>· ' + L('rodyklė ant detalės — spauskite ją', 'the arrow on the part — click it') + '</i></span><div class="nvp-gseg">' +
      gb('L', !gv, '⟷', L('Išilgai', 'Along') + ' <small>' + fmt(p.L) + '</small>') + gb('W', gv, '↕', L('Skersai', 'Across') + ' <small>' + fmt(p.W) + '</small>') + '</div></div>'; }
  if (p) acts += b('edges', L('Kraštų laminavimas', 'Edge banding'));
  if (p && p.key && !cur().dishwasher) acts += b('sketch', L('Braižyti ant detalės: išpjovos, frezavimas', 'Draw on the part: cutouts, routing'));
  var topic = part.kind === 'worktop' ? 'addons' : /^(FASADAS|DURYS|LENTYNA|PERTVARA)/.test(role) ? 'inside' : 'body';
  if (xb) foot = '<div class="nvp-foot">' + b('xset', L('Plokštės nustatymai →', 'Board settings →'), 'pri') + b('xrm', L('Pašalinti', 'Remove'), 'danger') + '</div>';
  else acts += b('go:' + topic + (p && p.sec != null && /^DURYS/.test(role) ? ':' + p.sec : ''), L('Visi nustatymai →', 'All settings →'), 'ghost');
  var d = document.createElement('div'); d.className = 'nvp-card nv-card' + (xb ? ' nvp-x' : ''); d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', nvpName(part, p));
  d.innerHTML = '<div class="nvp-h"><div><b>' + esc(nvpName(part, p)) + '</b>' + (size ? '<small>' + size + '</small>' : '') + '</div><button type="button" class="nv-ic" data-nvp="close" aria-label="' + esc(t('close')) + '">✕</button></div>' +
    (xb ? nvpHow(c, xb, nvpXused()) : '') +
    (tg ? '<label class="nvp-mat"><span>' + L('Medžiaga', 'Material') + (scope ? ' <i>· ' + scope + '</i>' : '') + '</span><input type="text" list="' + (part.kind === 'worktop' ? 'dl-wt' : 'dl-mat') + '" value="' + esc(matNow) + '" data-nvp-mat="1" autocomplete="off" placeholder="' + esc(L('pasirinkite arba įrašykite', 'choose or type')) + '"></label>' : '') +
    grain + '<div class="nvp-acts">' + acts + '</div>' + foot;
  document.body.appendChild(d); nvpS.el = d; nvpS.part = part; nvpS.at = [x, y];
  var w = d.offsetWidth, h = d.offsetHeight, hit = document.elementFromPoint(x, y), stg = hit && hit.closest ? hit.closest('#nv3, .nv3-stage, .av') : null, sr = stg && stg.getBoundingClientRect();
  if (sr && sr.width >= w + 260) {   // beside the furniture, not over it: on the side of the picture away from the click, near its top
    d.style.left = Math.round(x < sr.left + sr.width / 2 ? sr.right - w - 12 : sr.left + 12) + 'px';
    d.style.top = Math.round(Math.max(8, Math.min(window.innerHeight - h - 8, Math.max(sr.top + 12, Math.min(y - 40, sr.bottom - h - 12))))) + 'px';
  } else { d.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, x + 14)) + 'px'; d.style.top = Math.max(8, Math.min(window.innerHeight - h - 8, y + 10)) + 'px'; }
  d.addEventListener('click', function (e) { var bt = e.target.closest('[data-nvp]'); if (bt) nvpDo(bt.getAttribute('data-nvp')); });
  d.addEventListener('change', function (e) { if (e.target.getAttribute('data-nvp-mat')) { var v = e.target.value.trim(), pt = nvpS.part; if (v && pt) { nvpClose(); dropMat(cur(), pt, v); } } });
  d.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.getAttribute('data-nvp-mat')) e.target.blur(); });
}
/* the grain of one part (c.grain[key] = 'W': along its width; the engine marks p.grainVert): the card stays, the arrow on the board turns */
function nvpGrain(part, dir) {
  var c = cur(), inf = S._info && S._info[S.sel], p = inf && inf.r ? inf.r.panels.filter(function (q) { return q.name === part.name; })[0] : null; if (!c || !p || !p.key) return;
  if (dir === 'flip') dir = p.grainVert ? 'L' : 'W';
  c.grain = Object.assign({}, c.grain || {}); if (dir === 'W') c.grain[p.key] = 'W'; else if (+c.std >= 1) c.grain[p.key] = 'L'; else delete c.grain[p.key];
  var at = nvpS.at || [window.innerWidth / 2, 200], el = nvpS.el, keep = el ? [el.style.left, el.style.top] : null;
  save(); render();
  nvpOpen(part, at[0], at[1]); if (nvpS.el && keep) { nvpS.el.style.left = keep[0]; nvpS.el.style.top = keep[1]; }
  if (typeof nv3Remark === 'function' && typeof NV3 !== 'undefined' && !NV3.mark) { NV3.markKey = p.key; nv3Remark(); }
}
function nvpDo(k) {
  var c = cur(), part = nvpS.part, role = (part && part.role) || ''; if (!c || !part) return nvpClose();
  if (k.indexOf('grain:') === 0) return nvpGrain(part, k.slice(6));
  if (k === 'xset' || k === 'xrm') { var xi = nvpXi(part); nvpClose(); if (xi >= 0) (k === 'xset' ? nvpXset : nvpXrm)(xi); return; }
  nvpClose();
  if (k === 'close') return;
  if (k === 'sketch') { var ski = S._info && S._info[S.sel], skp = ski && ski.r ? ski.r.panels.filter(function (q) { return q.name === part.name; })[0] : null; S.sk = { cab: S.sel, key: skp ? skp.key : null, tool: 'sel', sel: null, side: 'A', grid: (S.sk && S.sk.grid) || 5 }; S.jcheck = false; S.echeck = false; render(); return; }
  if (k.indexOf('go:') === 0) { var a = k.split(':'); nvGo({ topic: a[1], sec: a[2] != null ? +a[2] : null }); return; }
  if (k === 'edges') {   // this board alone, pulled out of the cabinet, its edges clickable (45-edges.js)
    var inf = S._info && S._info[S.sel], pp = inf && inf.r ? inf.r.panels.filter(function (q) { return q.name === part.name; })[0] : null; if (!pp) return;
    if (typeof nv3On === 'function' && nv3On()) { if (typeof nvkOpen === 'function') nvkOpen(pp.key); else { NV3.edges = true; NV3.focus = pp.key; } render(); return; }   // in the same picture: the board comes out, its edges are clickable
    NV.ecFocus = { key: pp.key, cab: c.id, name: nvpName(part, pp), x: nvpS.at ? nvpS.at[0] : window.innerWidth / 2, y: nvpS.at ? nvpS.at[1] : 200 };
    S.ecView = Object.assign(S.ecView || { zoom: 1, exp: false, fronts: false }, { th: 0.62, ph: 0.42, zoom: 1 });
    render(); return; }
  var n = colsOf(c), said = '';
  if (k === 'backoff') { c.cnc.backs = Array.from({ length: n }, function () { return 'none'; }); said = L('Nugara pašalinta', 'Back removed'); }
  else if (k === 'backswap') { var to = /^NUGARA/.test(role) ? 'hdf' : 'solid'; c.cnc.backs = Array.from({ length: n }, function (_, i) { var v = (c.cnc.backs || [])[i]; return v && v !== 'none' ? to : (n === 1 ? to : 'none'); }); said = to === 'hdf' ? L('Nugara — plaušas', 'Back — fibreboard') : L('Nugara — kieta 18 mm', 'Back — solid 18 mm'); }
  else if (k === 'railoff') { c.cnc.rails = c.cnc.rails || {};
    if (/^JUOSTA_PRIEKIS/.test(role)) c.cnc.rails.front = 'none';
    else if (/APA|BOT/.test(role)) c.cnc.rails.bottom = false;
    else if (c.cnc.rails.back === 'hv') c.cnc.rails.back = /_V/.test(role) ? 'h' : 'v';
    else c.cnc.rails.back = 'none';
    said = L('Juosta pašalinta', 'Rail removed'); }
  else if (k === 'visL' || k === 'visR') { c.vis = Object.assign({}, c.vis || {}); c.vis[k.slice(3)] = !c.vis[k.slice(3)]; }
  else if (k === 'wtoff') { c.worktop = c.worktop || {}; c.worktop.on = false; said = L('Stalviršis pašalintas', 'Worktop removed'); }
  else if (k === 'ploff') { var pi = plinthIdx(c); if (pi >= 0) c.extras.splice(pi, 1); said = L('Cokolis pašalintas', 'Plinth removed'); }
  save(); render();
  if (said) toast(said + ' · ' + L('Ctrl+Z grąžina', 'Ctrl+Z brings it back'));
}
document.addEventListener('pointerdown', function (e) {
  if (nvpS.el && !nvpS.el.contains(e.target) && !(typeof nv3GrainAt === 'function' && nv3GrainAt(e))) nvpClose();
  if (NV.ecFocus && e.target.closest && !e.target.closest('.nve-fcard')) { NV.ecFocus = null; var fc0 = document.querySelector('.nve-fcard'); if (fc0) fc0.remove(); }
  var cv = e.target && e.target.tagName === 'CANVAS' && e.target.closest && e.target.closest('#assembly-preview') ? e.target : null;
  nvpS.down = cv && e.button === 0 ? { x: e.clientX, y: e.clientY } : null;
}, true);
document.addEventListener('pointerup', function (e) {
  var d = nvpS.down; nvpS.down = null; if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 4) return;   // a drag turns the model
  var av = e.target.closest ? e.target.closest('.av') : null, V = window.DBAssembly && window.DBAssembly.view;
  if (!av || av.classList.contains('connector-mode') || (V && (V.edit || V.boards)) || S.home || S.tab !== 'cab') return;
  var part = window.DBAssembly.pickAt ? window.DBAssembly.pickAt(e.clientX, e.clientY) : null; if (!part) return;
  var x = e.clientX, y = e.clientY; setTimeout(function () { nvpOpen(part, x, y); }, 0);
}, true);
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nvpS.el) nvpClose(); });
window.addEventListener('scroll', function () { if (nvpS.el) nvpClose(); }, { passive: true });
