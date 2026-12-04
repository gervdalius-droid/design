/* 48-view3fs.js — front styles in the 3-D preview (picture only: parts, programs and drawings are not touched).
   Patterns as in milled MDF front collections (e.g. Gerdexa "Moderna"): flutes (reeds) narrow / medium / wide, V-grooves,
   a milled frame, a frame with grooves, diamonds, a square grid, a classic frame with a recessed panel; finishes: the
   front's own colour (painted) or a wood veneer look (oak, walnut, ash). Stored on the cabinet: c.fstyle, c.ffin.
   Each front gets a colour map and a normal map drawn for its real size in mm, so a reed is the same width on every front. */
var NV3FS = {
  styles: [
    ['plain', 'Lygus', 'Plain'],
    ['flute12', 'Rifliuotas siauras (12 mm)', 'Fluted narrow (12 mm)'],
    ['flute20', 'Rifliuotas vidutinis (20 mm)', 'Fluted medium (20 mm)'],
    ['flute32', 'Rifliuotas platus (32 mm)', 'Fluted wide (32 mm)'],
    ['vgroove', 'V grioveliai (50 mm)', 'V-grooves (50 mm)'],
    ['vgroove30', 'V grioveliai tankūs (30 mm)', 'V-grooves dense (30 mm)'],
    ['frame', 'Frezuotas rėmelis', 'Milled frame'],
    ['framegr', 'Rėmelis su grioveliais', 'Frame with grooves'],
    ['diamond', 'Rombai', 'Diamonds'],
    ['grid', 'Kvadratėliai (50 mm)', 'Squares (50 mm)'],
    ['shaker', 'Klasikinis rėmas', 'Classic frame (shaker)']
  ],
  fins: [
    ['paint', 'Dažytas (fasado spalva)', 'Painted (front colour)'],
    ['oak', 'Ąžuolo tekstūra', 'Oak texture'],
    ['walnut', 'Riešuto tekstūra', 'Walnut texture'],
    ['ash', 'Šviesaus uosio tekstūra', 'Light ash texture']
  ],
  wood: { oak: ['#c39466', '#94683f', '#d8b48a'], walnut: ['#6f4c36', '#452c1e', '#8a6248'], ash: ['#dcc8a8', '#b49c78', '#ece0c8'] },
  cache: {}
};
function nv3fsOf(c) { c = c || cur(); return { st: (c && c.fstyle) || 'plain', fin: (c && c.ffin) || 'paint' }; }

/* the height of the surface at (X, Y) mm on a front fw × fh (X across, Y up): 1 = the face, 0 = the bottom of a groove */
function nv3fsHeight(st, X, Y, fw, fh) {
  var grooveAt = function (d, w) { return Math.min(1, Math.abs(d) / (w / 2)); };   // V-shaped groove w mm wide, d mm from its axis
  var lines = function (v, P, span) { var n = Math.round(span / P), p0 = (span - n * P) / 2, k = Math.round((v - p0) / P); if (k <= 0 || k >= n) return 1e9; return v - (p0 + k * P); };
  var rr = function (m, r) {   // signed distance to a rounded rectangle inset m from the edges (negative inside)
    var qx = Math.abs(X - fw / 2) - (fw / 2 - m - r), qy = Math.abs(Y - fh / 2) - (fh / 2 - m - r);
    return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r; };
  if (/^flute/.test(st)) {   // convex reeds side by side, the whole face
    var P = +st.slice(5) || 20, n = Math.max(1, Math.round(fw / P)), pw = fw / n, f = (X % pw) / pw * 2 - 1;
    return Math.sqrt(Math.max(0, 1 - f * f)) * 0.92 + 0.08; }
  if (st === 'vgroove' || st === 'vgroove30') return grooveAt(lines(X, st === 'vgroove' ? 50 : 30, fw), 4);
  if (st === 'frame') { var m = Math.min(60, fw / 5, fh / 5); return grooveAt(rr(m, 6), 6); }
  if (st === 'framegr') { var m2 = Math.min(60, fw / 5, fh / 5), h = grooveAt(rr(m2, 6), 6);
    if (rr(m2 + 4, 6) < 0) h = Math.min(h, grooveAt(lines(X - m2, 40, fw - 2 * m2), 3)); return h; }
  if (st === 'diamond') { var P2 = 120, s2 = Math.SQRT1_2, a = (X + Y) * s2, b = (X - Y) * s2, Pd = P2 * s2;
    var da = a - Math.round(a / Pd) * Pd, db = b - Math.round(b / Pd) * Pd; return Math.min(grooveAt(da, 4), grooveAt(db, 4)); }
  if (st === 'grid') { var gx = lines(X, 50, fw), gy = lines(Y, 50, fh), g = Math.min(grooveAt(gx, 3.5), grooveAt(gy, 3.5));
    var px = ((X % 50) / 50 - 0.5) * 2, py = ((Y % 50) / 50 - 0.5) * 2; return Math.min(g, 0.88 + 0.12 * (1 - Math.max(px * px, py * py))); }
  if (st === 'shaker') { var fwid = Math.min(70, fw / 4, fh / 4), d = rr(fwid, 2);   // the frame stands, the panel lies 4 mm lower, a 12 mm bevel between
    if (d > 0) return 1; if (d > -12) return 0.55 + 0.45 * (1 + d / 12); return 0.55; }
  return 1;
}
function nv3fsDepth(st) { return /^flute/.test(st) ? 7 : st === 'shaker' ? 9 : 2.5; }

/* the colour map and the normal map of a front L × W mm (u along L, v along W); vert: L runs up the cabinet */
function nv3fsMaps(st, fin, color, L, W, vert) {
  var key = [st, fin, color, Math.round(L), Math.round(W), vert ? 1 : 0].join('|'); if (NV3FS.cache[key]) return NV3FS.cache[key];
  var T = NV3.T, s = Math.min(1.25, 1100 / Math.max(L, W)), cw = Math.max(8, Math.round(L * s)), ch = Math.max(8, Math.round(W * s));
  var fw = vert ? W : L, fh = vert ? L : W, H = new Float32Array(cw * ch), i, j;
  for (j = 0; j < ch; j++) for (i = 0; i < cw; i++) { var u = (i + 0.5) / s, v = (ch - j - 0.5) / s; H[j * cw + i] = st === 'plain' ? 1 : nv3fsHeight(st, vert ? v : u, vert ? u : v, fw, fh); }
  /* colour: the front's colour or wood with its grain running up the front, shaded a little in the grooves */
  var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; var cx = cv.getContext('2d'), img = cx.createImageData(cw, ch), D = img.data;
  var base = new T.Color(color), wd = NV3FS.wood[fin], c0 = wd && new T.Color(wd[0]), c1 = wd && new T.Color(wd[1]), c2 = wd && new T.Color(wd[2]);
  var noise = (function () { var n = 512, a = new Float32Array(n), seed = 7; for (var k = 0; k < n; k++) { seed = (seed * 16807) % 2147483647; a[k] = seed / 2147483647; }
    return function (x) { x = ((x % n) + n) % n; var k0 = Math.floor(x), f = x - k0, t = f * f * (3 - 2 * f); return a[k0] * (1 - t) + a[(k0 + 1) % n] * t; }; })();
  for (j = 0; j < ch; j++) for (i = 0; i < cw; i++) {
    var hh = H[j * cw + i], r, g, b, o = (j * cw + i) * 4;
    if (wd) { var uu = (i + 0.5) / s, vv = (ch - j - 0.5) / s, X = vert ? vv : uu, Y = vert ? uu : vv;
      var w = X + 9 * Math.sin(Y / 210 + noise(X / 60) * 6) + 4 * noise(Y / 40 + X / 7);   // the grain: wavy lines along Y
      var ring = Math.pow(Math.abs(Math.sin(w / 5.5 + noise(w / 23) * 3)), 6), fleck = noise(X * 1.7 + Y / 300) * noise(Y / 9 + X), band = noise(X / 35);
      var k1 = Math.min(1, ring * 0.55 + band * 0.35), k2 = fleck * 0.25;
      r = c0.r * (1 - k1) + c1.r * k1 + (c2.r - c0.r) * k2; g = c0.g * (1 - k1) + c1.g * k1 + (c2.g - c0.g) * k2; b = c0.b * (1 - k1) + c1.b * k1 + (c2.b - c0.b) * k2; }
    else { r = base.r; g = base.g; b = base.b; }
    var sh = (/^flute/.test(st) ? 0.7 : 0.8) + (/^flute/.test(st) ? 0.3 : 0.2) * hh; D[o] = Math.round(Math.min(1, r * sh) * 255); D[o + 1] = Math.round(Math.min(1, g * sh) * 255); D[o + 2] = Math.round(Math.min(1, b * sh) * 255); D[o + 3] = 255; }
  cx.putImageData(img, 0, 0);
  var map = new T.CanvasTexture(cv); map.colorSpace = T.LinearSRGBColorSpace; map.anisotropy = 8;
  /* normal map from the heights (tangent space: x along u, y along v) */
  var nm = null;
  if (st !== 'plain') {
    var nc = document.createElement('canvas'); nc.width = cw; nc.height = ch; var nx2 = nc.getContext('2d'), ni = nx2.createImageData(cw, ch), N = ni.data, dpt = nv3fsDepth(st) * s;
    for (j = 0; j < ch; j++) for (i = 0; i < cw; i++) {
      var hl = H[j * cw + Math.max(0, i - 1)], hr = H[j * cw + Math.min(cw - 1, i + 1)], hu = H[Math.max(0, j - 1) * cw + i], hd = H[Math.min(ch - 1, j + 1) * cw + i];
      var dx = (hr - hl) / 2 * dpt, dy = (hu - hd) / 2 * dpt, l = Math.hypot(dx, dy, 1), o2 = (j * cw + i) * 4;
      N[o2] = Math.round((-dx / l * 0.5 + 0.5) * 255); N[o2 + 1] = Math.round((-dy / l * 0.5 + 0.5) * 255); N[o2 + 2] = Math.round((1 / l * 0.5 + 0.5) * 255); N[o2 + 3] = 255; }
    nx2.putImageData(ni, 0, 0); nm = new T.CanvasTexture(nc); nm.colorSpace = T.NoColorSpace; nm.anisotropy = 8; }
  return (NV3FS.cache[key] = { map: map, nm: nm });
}

/* a front's board gets the style on its outer face */
function nv3fsApply(mesh, p, color) {
  var c = cur(), o = nv3fsOf(c); if (o.st === 'plain' && o.fin === 'paint') return mesh;
  var T = NV3.T, q = p.place; if (!q || !mesh || !mesh.geometry || mesh.geometry.type !== 'BoxGeometry') return mesh;
  var u = new T.Vector3().fromArray(q.u).normalize(), v = new T.Vector3().fromArray(q.v).normalize(), z = new T.Vector3().crossVectors(u, v);
  var vert = Math.abs(u.z) > Math.abs(v.z), out = z.y < 0 ? 4 : 5;   // cabinet axes: y into the cabinet, z up — the outer face looks to −y
  var mx = nv3fsMaps(o.st, o.fin, color, p.L, p.W, vert);
  var key = 'fs|' + [o.st, o.fin, color, Math.round(p.L), Math.round(p.W), vert ? 1 : 0].join('|');
  var face = NV3.mats[key] || (NV3.mats[key] = new T.MeshStandardMaterial({ color: 0xffffff, map: mx.map, normalMap: mx.nm, normalScale: new T.Vector2(1, 1), roughness: o.fin === 'paint' ? 0.5 : 0.58, metalness: 0 }));
  var mats = Array.isArray(mesh.material) ? mesh.material.slice() : [0, 1, 2, 3, 4, 5].map(function () { return mesh.material; });
  var side = NV3FS.wood[o.fin] ? nv3Mat(NV3FS.wood[o.fin][0]) : mats[0];   // a wood front's edges as its veneer
  mats[0] = mats[1] = mats[2] = mats[3] = side; mats[out] = face; mesh.material = mats;
  return mesh;
}
var nv3fsBoard0 = nv3Board;
nv3Board = function (p, color, opt) {
  var m = nv3fsBoard0.apply(this, arguments);
  try { if (p && (p.role === 'FASADAS' || p.role === 'DURYS') && !(opt && opt.dim) && !(NV3.edges && p.key) && NV3.T) nv3fsApply(m, p, color); }
  catch (e) { if (window.console) console.warn('[front style]', e); }
  return m;
};

/* the toolbar: pattern and finish of this cabinet's fronts, and "to all cabinets" */
var nv3fsHtml0 = nv3Html;
nv3Html = function () {
  var h = nv3fsHtml0.apply(this, arguments), c = cur(); if (h == null || !c || c.kind === 'panel') return h;
  var o = nv3fsOf(c), opt = function (list, v) { return list.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === v ? ' selected' : '') + '>' + esc(L(x[1], x[2])) + '</option>'; }).join(''); };
  var ui = '<span class="nv3-sep"></span><label class="nv3-fs" title="' + esc(L('Fasadų stilius peržiūroje (tik vaizdas: detalės ir programos nekinta)', 'Front style in the preview (picture only: parts and programs stay as they are)')) + '"><span>' + L('Fasadai', 'Fronts') + '</span>' +
    '<select id="nv3-fst">' + opt(NV3FS.styles, o.st) + '</select><select id="nv3-ffin">' + opt(NV3FS.fins, o.fin) + '</select></label>' +
    ((S.proj && S.proj.cabinets.length > 1) ? '<button type="button" class="nv3-b" data-nv="nv3" data-v="fs:all" title="' + esc(L('Taikyti šį fasadų stilių visoms projekto spintelėms', 'Use this front style on every cabinet of the project')) + '">' + L('Visoms', 'To all') + '</button>' : '');
  var at = h.indexOf('<span class="nv3-sep"></span>'); return at < 0 ? h : h.slice(0, at) + ui + h.slice(at);
};
app.addEventListener('change', function (e) {
  var id = e.target && e.target.id; if (id !== 'nv3-fst' && id !== 'nv3-ffin') return;
  var c = cur(); if (!c) return;
  if (id === 'nv3-fst') { if (e.target.value === 'plain') delete c.fstyle; else c.fstyle = e.target.value; }
  else { if (e.target.value === 'paint') delete c.ffin; else c.ffin = e.target.value; }
  save(); nv3Build();
});
var nv3fsNVA0 = NVA.nv3;
NVA.nv3 = function (el, v) {
  if (v === 'fs:all') { var c = cur(); if (!c || !S.proj) return; S.proj.cabinets.forEach(function (k) { if (c.fstyle) k.fstyle = c.fstyle; else delete k.fstyle; if (c.ffin) k.ffin = c.ffin; else delete k.ffin; }); save(); return; }
  return nv3fsNVA0.apply(this, arguments);
};
