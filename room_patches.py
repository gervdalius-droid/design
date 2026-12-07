# The measured room (src/ui/41-survey.js, window.DBRoomM): hooks into the live layout editor (room.js), the wall sheet
# (drawings.js). Each hook only calls DBRoomM when it is there, so the library still works on its own (node tests).
PATCHES = [
    ('room', "var LETTER = 'ABCDEFGH';",
             "var LETTER = 'ABCDEFGH';\nfunction RMM() { return typeof window !== 'undefined' && window.DBRoomM ? window.DBRoomM : null; }   // the measured room (41-survey.js)"),
    # walls at any inside angle (90° unless measured otherwise), up to 8 of them
    ('room', "function geo(L) {   // wall start points, direction along the wall, normal into the room (plan coords: x right, y down)\n",
             "function geo(L) {   // wall start points, direction along the wall, normal into the room (plan coords: x right, y down)\n  if (RMM()) return RMM().geo(L);   // with the measured inside angles\n"),
    ('room', "  var G = geo(L); if (G.length < 4) return false; var lg = G[G.length - 1]",
             "  var G = geo(L); if (G.length < 3) return false; var lg = G[G.length - 1]"),
    ('room', ".slice(0, 4); L.items = L.items || {};", ".slice(0, 8); L.items = L.items || {};"),
    ('room', "  if (normPts(L)) changed = true;\n  return changed;",
             "  if (normPts(L)) changed = true;\n  if (RMM() && RMM().norm(L)) changed = true;\n  return changed;"),
    # the checks against the measured walls and the obstacles
    ('room', "  return { list:out, bad:bad, badOp:badOp, badPt:badPt };",
             "  if (RMM()) RMM().problems(proj, L, G, ps, out, bad, { fx0:fx0, fx1:fx1, vRange:vRange, depthF:depthF, level:level });\n  return { list:out, bad:bad, badOp:badOp, badPt:badPt };"),
    ('room', "esc(p.kind === 'out' ? T('rmProbOut')", "esc(p.msg ? p.msg : p.kind === 'out' ? T('rmProbOut')"),
    # the panel: a wall's measurements, the diagonal check, up to 8 walls
    ('room', "  if (psel) return ptInspector(psel, L, pr);\n",
             "  if (psel) return ptInspector(psel, L, pr);\n  if (!c && V.wsel != null && RMM()) { var wsv = RMM().inspector(proj, L, G, V.wsel); if (wsv) return wsv; }\n"),
    ('room', "esc(T('rmUsed').replace('{u}', fm(used))) + '</small>'",
             "esc(T('rmUsed').replace('{u}', fm(used))) + (RMM() ? RMM().rowBtn(k, L) : '') + '</small>'"),
    ('room', "(G.length < 4 ? '<button type=\"button\" class=\"btn\" data-rm=\"wadd\">＋ ' + esc(T('rmWallAdd')) + '</button>' : '') +",
             "(G.length < 8 ? '<button type=\"button\" class=\"btn\" data-rm=\"wadd\">＋ ' + esc(T('rmWallAdd')) + '</button>' : '') + (RMM() ? RMM().roomBlock(L, G) : '') +"),
    # the elevation: the wall as measured, the obstacles over the cabinets; as tall as the highest measured ceiling
    ('room', "  var roomH = +L.roomH > 0 ? +L.roomH : 2600, top = 0;",
             "  var roomH = +L.roomH > 0 ? +L.roomH : 2600, top = 0;\n  if (RMM()) ws.forEach(function (wi) { var mm = RMM().M(L, wi); top = Math.max(top, mm.hS, mm.hE); });"),
    ('room', "    s += '<rect class=\"rm-wall\" x=\"' + x0.toFixed(1) + '\" y=\"' + fY(F.roomH).toFixed(1) + '\" width=\"' + (x1 - x0).toFixed(1) + '\" height=\"' + (F.roomH * k).toFixed(1) + '\"/>';",
             "    s += RMM() && RMM().has(L, wi) ? RMM().frontWall(L, wi, g, fX, fY, k, esc) : '<rect class=\"rm-wall\" x=\"' + x0.toFixed(1) + '\" y=\"' + fY(F.roomH).toFixed(1) + '\" width=\"' + (x1 - x0).toFixed(1) + '\" height=\"' + (F.roomH * k).toFixed(1) + '\"/>';"),
    ('room', "  });\n  if (D && D.tip) s += tip(D.tip);\n  return s;\n}",
             "  });\n  if (RMM()) s += RMM().frontObst(L, F.ws, fX, fY, k, esc);   // obstacles: seen through the cabinets\n  if (D && D.tip) s += tip(D.tip);\n  return s;\n}"),
    # the plan: corner angles, a room that does not close, the obstacles
    ('room', "  s += '<text class=\"rm-legend\" x=\"10\" y=\"' + (C.h - 6)", "  if (RMM()) s += RMM().planMarks(L, G, pX, pY, esc);\n  s += '<text class=\"rm-legend\" x=\"10\" y=\"' + (C.h - 6)"),
    # 3-D: the obstacles
    ('room', "  items3d(proj, C.o.infos).forEach(function (q) { box(q.tr,", "  if (RMM()) RMM().obst3d(L, G, box);\n  items3d(proj, C.o.infos).forEach(function (q) { box(q.tr,"),
    # the wall sheet: the measured outline, its sizes, the obstacles
    ('drawings', "  var order = solve(boxes, V); svg += drawBoxes(order, m, { lw:0.3 }) + frontMarks(order, m, V, { sizes:false });",
                 "  var order = solve(boxes, V); svg += drawBoxes(order, m, { lw:0.3 }) + frontMarks(order, m, V, { sizes:false });\n  if (typeof window !== 'undefined' && window.DBRoomM) svg += window.DBRoomM.sheetWall(Lo, wi, P, s, { txt:txt });   // the wall as measured (41-survey.js)"),
]
