"""Connectors follow the board they join (Dec 2026): where a board stands deeper than the cabinet's front (the front tie rail
2 mm back, behind a VELLO profile, a shelf set back), each joint is drilled where the two boards really meet — the hole in
one board opposite the bore in the other; where they no longer meet, no joint (said on the part)."""

PATCHES = [
    # a blind corner's carcass front: its top edge under the full top, or under the front rail — the rail's holes opposite the
    # board's mid-thickness (t/2 from the cabinet's front; the rail starts rSb behind it). A rail set back past it, or nothing above
    # (a VELLO channel from the board): no joint
    ('engine', "    if (topFull || rl.front === 'h') { var jT = joint('blindT'",
     "    var rTop = topFull ? 'top' : rl.front === 'h' && pF ? (t / 2 - rSb >= cf.d / 2 + 2 ? 'rail' : 'back') : rl.front === 'v' ? 'v' : 'none';\n"
     "    if (rTop === 'back') pk.note += '; viršuje — priekinė juosta atitraukta už jos (be jungties)';\n"
     "    if (rTop === 'none') pk.note += '; viršuje — nėra į ką tvirtinti (be jungties)';\n"
     "    if (rTop === 'top' || rTop === 'rail') { var jT = joint('blindT'"),
    ('engine', "if (!topFull && pF) hole(pF, 'B', xa + x - t, t / 2, dd, dp, th ? { through:true } : null);",
     "if (rTop === 'rail') hole(pF, 'B', xa + x - t, t / 2 - rSb, dd, dp, th ? { through:true } : null);"),
    ('engine', "    else pk.note += '; viršuje — prie stačios priekinės juostos (be jungties)';",
     "    else if (rTop === 'v') pk.note += '; viršuje — prie stačios priekinės juostos (be jungties)';"),
]
