# freecadcmd: STEP_FILES=a.step:b.step — whole projects opened in FreeCAD: valid, closed, named, and no two boards inside each other
import os, Part, Import, FreeCAD
for f in os.environ['STEP_FILES'].split(':'):
    s = Part.Shape(); s.read(f); S = s.Solids; inv = [i for i, x in enumerate(S) if not x.isValid() or not x.isClosed() or x.Volume <= 0]; hit = []; BB = [x.BoundBox for x in S]
    for i in range(len(S)):
        for j in range(i):
            a, b = BB[i], BB[j]
            if min(a.XMax, b.XMax) - max(a.XMin, b.XMin) > .05 and min(a.YMax, b.YMax) - max(a.YMin, b.YMin) > .05 and min(a.ZMax, b.ZMax) - max(a.ZMin, b.ZMin) > .05:
                v = S[i].common(S[j]).Volume
                if v > 5: hit.append((i, j, round(v), [round(q) for q in (max(a.XMin, b.XMin), max(a.YMin, b.YMin), max(a.ZMin, b.ZMin))]))
    d = FreeCAD.newDocument('t'); Import.insert(f, 't'); lab = [o.Label for o in d.Objects if o.isDerivedFrom('Part::Feature')]; b = s.BoundBox
    print('OCC', os.path.basename(f), 'solids', len(S), 'invalid', len(inv), 'overlaps', len(hit), hit[:6], 'box', [round(b.XLength), round(b.YLength), round(b.ZLength)], 'from', [round(b.XMin), round(b.YMin), round(b.ZMin)], 'names', lab[:3], len(lab)); FreeCAD.closeDocument('t')
