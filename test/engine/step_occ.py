# freecadcmd test/engine/step_occ.py   (env STEP_DIR = the out-dir of step_check.js)
# Opens the STEP file in FreeCAD (OpenCascade): every solid valid and closed, and as large as the same board cut there from its holes.
import os, json, math, Part, FreeCAD
from FreeCAD import Vector as V
D = os.environ['STEP_DIR']; raw = json.load(open(D + '/a.json')); sh = Part.Shape(); sh.read(D + '/a.step'); S = sh.Solids
n = sum(r['sol'] for r in raw); print('solids', len(S), 'expected', n, 'valid whole', sh.isValid())
bad = []; side = 0; worst = 0; cmpd = 0; i = 0; inval = 0
for r in raw:
    sol = S[i:i + r['sol']]; i += r['sol']
    for s in sol:
        if not s.isValid() or not s.isClosed() or s.Volume <= 0: inval += 1; bad.append((r['n'], 'invalid', s.isValid(), s.isClosed(), round(s.Volume)))
    q = r['place']; cs = [[r['off'][k] + q['o'][k] + a * q['u'][k] + b * q['v'][k] - t * q['n'][k] for k in range(3)] for a in (0, r['L']) for b in (0, r['W']) for t in (0, r['T'])]   # the blank where the engine puts it
    bb = [s.BoundBox for s in sol]; got = [min(x.XMin for x in bb), min(x.YMin for x in bb), min(x.ZMin for x in bb), max(x.XMax for x in bb), max(x.YMax for x in bb), max(x.ZMax for x in bb)]; want = [min(c[k] for c in cs) for k in range(3)] + [max(c[k] for c in cs) for k in range(3)]
    if not r['outline'] and not r['paths'] and max(abs(a - b) for a, b in zip(got, want)) > 0.05: bad.append((r['n'], 'place', [round(v, 1) for v in want], [round(v, 1) for v in got]))
    if r['paths'] or r['outline'] or r['left']: continue
    # every hole on the face the engine says (o + x u + y v, face A on the n side, B the other): empty there, board behind a blind one
    W = lambda x, y, t: V(*[r['off'][k] + q['o'][k] + x * q['u'][k] + y * q['v'][k] - t * q['n'][k] for k in range(3)]); IN = lambda p: any(s.isInside(p, 1e-4, False) for s in sol)
    for h in r['rawH']:
        t = .3 if h['f'] != 'B' else r['T'] - .3; u = r['T'] - t; side += 1
        other = any(g is not h and abs(g['x'] - h['x']) + abs(g['y'] - h['y']) < 40 and (g['th'] or g['f'] != h['f']) for g in r['rawH'])
        if IN(W(h['x'], h['y'], t)) or (not h['th'] and not other and not IN(W(h['x'], h['y'], u))): bad.append((r['n'], 'side', h))
    for e in r['rawE']:
        a = .5; p = {'x0': (a, e['pos']), 'x1': (r['L'] - a, e['pos']), 'y0': (e['pos'], a), 'y1': (e['pos'], r['W'] - a)}[e['edge']]; side += 1
        if IN(W(p[0], p[1], r['T'] / 2)): bad.append((r['n'], 'bore', e))
    T = r['T']; b = Part.makeBox(r['L'], r['W'], T); tools = []
    for h in r['holes']:
        t, z = h['depth'] if h['side'] != 'X' else T, 0
        if h['side'] == 'T': z = T - t
        tools.append(Part.makeCylinder(h['d'] / 2, t, V(h['x'], h['y'], z)))
    for e in r['bores']:
        p, d = {'x0': (V(0, e['pos'], T / 2), V(1, 0, 0)), 'x1': (V(r['L'], e['pos'], T / 2), V(-1, 0, 0)), 'y0': (V(e['pos'], 0, T / 2), V(0, 1, 0)), 'y1': (V(e['pos'], r['W'], T / 2), V(0, -1, 0))}[e['edge']]
        tools.append(Part.makeCylinder(e['d'] / 2, e['depth'], p, d))
    want = b.cut(tools).Volume if tools else b.Volume; got = sum(s.Volume for s in sol); dv = abs(want - got); cmpd += 1
    worst = max(worst, dv)
    if dv > 0.5 + want * 2e-7:   # rounding of the integration on big boards
        bad.append((r['n'], 'volume', round(want, 2), round(got, 2)))
bb = sh.BoundBox; print('compared', cmpd, 'worst difference mm3', round(worst, 4), 'not valid', inval, 'holes looked into', side, 'bad', len(bad), bad[:8]); print('box', round(bb.XLength), round(bb.YLength), round(bb.ZLength)); print('RESULT', 'OK' if not bad and len(S) == n else 'FAILED')
