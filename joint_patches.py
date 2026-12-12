# Joints nobody chose: the engine starts from one the machine can drill and the board can take (docs/CHECKS.md, "Joints
# the app chooses"). The live engine took the cabinet type's choice whatever the size, so:
#   - a solid back on a side over 900 mm got confirmats: their Ø5 pilot holes would be in the long edge of a part the
#     machine cannot turn (the front/back spindles take only Ø8) — every such cabinet started blocked (eng.backConf);
#   - the ŪKINĖ type's cam-locked back on a 16 mm board: the 15 mm bolt hole goes almost through (thick.cam);
#   - a 3-D construction (pBox) put confirmats into the long edge of a part over 900 mm (eng.longEdge).
# Now, when a joint has no type of its own: the type's choice if it can be made; else cam locks on a board of at least
# 17 mm (bolt hole + 2), dowels on a thinner one — both Ø8, which the spindles drill. An inside back takes dowels (cam
# locks from both ends of a narrow column's back meet). A type chosen by hand is kept: if the machine cannot drill it,
# the error stays, with its one-click fix (src/ui/10-checks.js, nvcfix backjt / boxjt).
PATCHES = [
    # one rule for every joint whose edge holes may land in a long edge (orient() later turns each part longer side first)
    ('engine', "function orient(p) {\n",
     "/* joint_patches.py — the type for a joint nobody chose whose edge holes land in its part's long edge (long: that edge is the part's\n"
     "   longer side) of more than the machine's 900 mm: Ø5 pilot holes cannot be drilled there, the front/back spindles take only Ø8 —\n"
     "   cam locks on a board that takes their 15 mm bolt hole (+2), else dowels. undefined: the usual default stays. */\n"
     "function drillDflt(o, T, eLen, long) {\n"
     "  if (o.joinery === 'cam' || o.joinery === 'dowel' || !long || !(eLen > R.machine.maxY)) return undefined;\n"
     "  return T >= R.cam.bolt.depthFace + 2 ? 'cam' : 'dowel';\n"
     "}\n"
     "function orient(p) {\n"),
    # a blind corner's carcass front (wP wide, hP high): the side joint in its ends, the bottom / top joints in its long edges
    ('engine', "var jS = joint('blindS', hP, 'carc', 'aklo priekis ↔ šonas');",
     "var jS = joint('blindS', hP, 'carc', 'aklo priekis ↔ šonas', drillDflt(o, t, hP, hP > wP));"),
    ('engine', "var jB = joint('blindB', wP, 'carc', 'aklo priekis ↔ dugnas');",
     "var jB = joint('blindB', wP, 'carc', 'aklo priekis ↔ dugnas', drillDflt(o, t, wP, wP >= hP));"),
    ('engine', "var jT = joint('blindT', wP, 'carc', 'aklo priekis ↔ viršus');",
     "var jT = joint('blindT', wP, 'carc', 'aklo priekis ↔ viršus', drillDflt(o, t, wP, wP >= hP));"),
    # a solid back on the sides' back edges, and the back ↔ partition joints: one choice for all of them
    ('engine', "var jb = joint('back', Lside, 'back', 'nugara', o.backFix === 'cam' ? 'cam' : 'confirmat');",
     "var camOK = t >= cm.bolt.depthFace + 2, backDflt = function (len) { var k = o.backFix === 'cam' && camOK ? 'cam' : 'confirmat'; return k === 'confirmat' && len > R.machine.maxY ? (camOK ? 'cam' : 'dowel') : k; };   /* joint_patches.py */\n"
     "    var jb = joint('back', Lside, 'back', 'nugara', backDflt(Lside));"),
    ('engine', "var jbp = joint('backP' + (kb + 1), Lp, 'back', 'nugara ↔ pertvara ' + (kb + 1), o.backFix === 'cam' ? 'cam' : 'confirmat');",
     "var jbp = joint('backP' + (kb + 1), Lp, 'back', 'nugara ↔ pertvara ' + (kb + 1), backDflt(Lside));"),
    # a back between the sides: a back taller than 900 mm takes dowels (the holes in its ends land in its long edges)
    ('engine', "var jbi = joint('back', Hi, 'back', 'nugara viduje');",
     "var jbi = joint('back', Hi, 'back', 'nugara viduje', o.joinery !== 'cam' && o.joinery !== 'dowel' && Hi > R.machine.maxY ? 'dowel' : undefined);   /* joint_patches.py */"),
    # 3-D constructions: a joint whose edge holes land in the long edge of a part over 900 mm
    ('engine', "  var resolveBox = function (jj, w, label) {\n    var type = TYPE_LT[jj.type] ? jj.type : o.joinery === 'cam' ? 'cam' : 'confirmat';",
     "  var resolveBox = function (jj, w, label, longE, tMin) {   /* joint_patches.py — longE: the edge holes are in the long edge of a part over the machine's 900 mm */\n"
     "    var dfl = o.joinery === 'cam' ? 'cam' : o.joinery === 'dowel' ? 'dowel' : 'confirmat';\n"
     "    if (dfl === 'confirmat' && longE) dfl = tMin >= cm.bolt.depthFace + 2 ? 'cam' : 'dowel';\n"
     "    var type = TYPE_LT[jj.type] ? jj.type : dfl;"),
    ('engine', "    return { type:type, pos:pos, dowels:dws, n:n, e:e, cust:!!cust, base:bs, minGap:minGap, minEdge:minEdge };\n  };",
     "    return { type:type, pos:pos, dowels:dws, n:n, e:e, cust:!!cust, base:bs, minGap:minGap, minEdge:minEdge, dfl:dfl };\n  };"),
    ('engine', "    var res = resolveBox(J[key] || {}, w, label);\n    var qFace = faceAt(Q, plane), Pfr = P.fr;\n    var edgeK = ct.a === Pfr.u ? (ct.dir > 0 ? 'x1' : 'x0') : (ct.dir > 0 ? 'y1' : 'y0');",
     "    var Pfr = P.fr, edgeK = ct.a === Pfr.u ? (ct.dir > 0 ? 'x1' : 'x0') : (ct.dir > 0 ? 'y1' : 'y0');\n"
     "    var eY = edgeK[0] === 'y', eLong = eY ? P.p.L >= P.p.W : P.p.W > P.p.L, eLen = eY ? P.p.L : P.p.W;   /* orient() turns the part longer side first afterwards: this edge is then its long edge */\n"
     "    var res = resolveBox(J[key] || {}, w, label, eLong && eLen > R.machine.maxY, Math.min(P.T, Q.T));\n"
     "    var qFace = faceAt(Q, plane);"),
    # the joints panel shows the default the engine used
    ('engine', "jointsInfo.push(Object.assign({ key:key, label:label, dflt:o.joinery, w:w, single:true, split:false, box:{ P:P.id, Q:Q.id } }, sd, { sides:{ L:sd, R:sd } }));",
     "jointsInfo.push(Object.assign({ key:key, label:label, dflt:res.dfl, w:w, single:true, split:false, box:{ P:P.id, Q:Q.id } }, sd, { sides:{ L:sd, R:sd } }));"),
]
