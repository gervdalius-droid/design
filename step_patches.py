"""The STEP download (src/lib/step.js, src/ui/61-step.js): where each worktop piece of the cutting list lies in the room.
Nothing else of the live modules is touched; the list itself is as before."""
PATCHES = [
    ('app', "  return { pieces:pieces, warnings:warnings };\n}",
            "  var spots = groups.map(function (g) { var f = g[0], tr = trim[f.nr] || { s:0, e:0 }; return f.wall == null ? null : { wall:f.wall, a0:f.a0 + tr.s, front:f.front, top:f.top }; });\n"
            "  return { pieces:pieces, warnings:warnings, spots:spots };\n}"),
]
