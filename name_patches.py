"""A loose board (c.extras kind 'board', joints 'none': a plinth, the wall panel over the worktop, a side panel) is called by its own name on
labels, lists and drawings — "1-COKOLIS", "3-SIENELE" — not by the kind of board it is made as ("1-PERTVARA"). Boards with joints (a real
partition or shelf) and every program stay as they were.
Same rule as in worxmax's Cabinet Studio (p.free). The plain A4 sheets (workshop_sheets.js, asmdraw.js) already expect p.free: such a board is
listed once and, in the drawing of its cabinet, cut to that cabinet.
Hand work finds its board also by a name with Lithuanian letters ("SIENELĖ" → …_SIENELE: program names are plain ASCII)."""
SHORT = "p.name.slice(base.length + 1).replace(/_/g, '-') : p.role.replace("
FREE = "p.name.slice(base.length + 1).replace(/_/g, '-') : p.free ? p.key.replace(/^PAPILD_/, '').replace(/_/g, '-').slice(0, 24) : p.role.replace("
TAIL = "/_/g, '-') + (/\\d$/.test(p.name) ? p.name.match(/\\d+$/)[0] : '')); });\n    var skx = c.sketch || {}; out.forEach("   # the cabinets' line; constructions (c.kind 'box') have no such boards
# a joined extra board that would carry the same name as another part of the cabinet (1-LENTYNA1 twice, two sizes) is called by its own
OWN = TAIL.replace("    var skx", """    var nSh = {}; out.forEach(function (p) { nSh[p.short] = (nSh[p.short] || 0) + 1; });
    if (out.some(function (p) { return p.xi != null && !p.free && nSh[p.short] > 1; })) out.forEach(function (p) { if (p.xi == null || p.free) return; var o = String(p.key).replace(/^PAPILD_/, '').replace(/_/g, '-'); p.short = (idx + 1) + '-' + (o.length > 24 ? o.slice(0, 17) + o.slice(-7) : o); });
    var skx""")
PATCHES = [
    ('engine', SHORT + TAIL, FREE + OWN),
    ('engine', "      p.xi = q.i; ", "      p.free = type === 'none';   // a loose board (plinth, panel) is called by its own name on the label, not \"partition\" (name_patches.py)\n      p.xi = q.i; "),
    ('engine', "if (q.part) { var k = String(q.part).toUpperCase(), n = 0,", "if (q.part) { var k = String(q.part).toUpperCase(), kA = safeName(k), n = 0,"),
    ('engine', "String(p.name || '').toUpperCase().indexOf(k) >= 0 ||", "String(p.name || '').toUpperCase().indexOf(k) >= 0 || (kA !== k && String(p.name || '').toUpperCase().indexOf(kA) >= 0) ||"),
    ('drawings', "    out.push({ e:pbox(p), fill:partFill(p), p:p, front:fr,",
                 "    var eb = pbox(p), Wc = r.dims && +r.dims.W;\n    if (p.free && !o.far && Wc > 0 && (eb[0][0] < -60 || eb[0][1] > Wc + 60)) { eb[0] = [Math.max(0, eb[0][0]), Math.min(Wc, eb[0][1])]; if (eb[0][1] - eb[0][0] < 1) return; }   // a plinth or wall panel of the whole run: here only its piece at this cabinet\n    out.push({ e:eb, fill:partFill(p), p:p, front:fr,"),
    ('drawings', "inf.r.panels.length ? cabBoxes(inf.r, {}) : [];", "inf.r.panels.length ? cabBoxes(inf.r, { far:true }) : [];"),   # the whole kitchen: the board in full
]
