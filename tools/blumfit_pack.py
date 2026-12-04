# STEP → the builder's fittings format: per part {r: base64(u16 nv, u16 nt, i16 v*10…, u16 t…), d:[{p:[[x,y]…], z:[z0,z1]}]}
import sys, json, base64, struct
from OCP.STEPControl import STEPControl_Reader
from OCP.BRepMesh import BRepMesh_IncrementalMesh
from OCP.TopExp import TopExp_Explorer
from OCP.TopAbs import TopAbs_FACE, TopAbs_SOLID
from OCP.BRep import BRep_Tool
from OCP.TopLoc import TopLoc_Location
from OCP.TopoDS import TopoDS
from shapely.geometry import Polygon
from shapely.ops import unary_union
def solids(path, defl):
    r = STEPControl_Reader(); r.ReadFile(path); r.TransferRoots(); shp = r.OneShape()
    BRepMesh_IncrementalMesh(shp, defl, False, 0.6, True)
    out = []; ex = TopExp_Explorer(shp, TopAbs_SOLID)
    while ex.More():
        sol = ex.Current(); V = []; T = []; fe = TopExp_Explorer(sol, TopAbs_FACE)
        while fe.More():
            f = TopoDS.Face(fe.Current()); loc = TopLoc_Location(); tri = BRep_Tool.Triangulation_s(f, loc)
            if tri:
                tr = loc.Transformation(); o = len(V)
                for i in range(1, tri.NbNodes()+1):
                    p = tri.Node(i).Transformed(tr); V.append((p.X(), p.Y(), p.Z()))
                rev = f.Orientation() == 1
                for i in range(1, tri.NbTriangles()+1):
                    a, b, c = tri.Triangle(i).Get(); T.append((o+a-1, o+c-1, o+b-1) if rev else (o+a-1, o+b-1, o+c-1))
            fe.Next()
        if V: out.append((V, T))
        ex.Next()
    return out
def enc(V, T):
    key = {}; nv = []; idx = []
    for p in V:
        q = tuple(int(round(c * 10)) for c in p)
        if q not in key: key[q] = len(nv); nv.append(q)
        idx.append(key[q])
    tris = [(idx[a], idx[b], idx[c]) for a, b, c in T]; tris = [t for t in tris if len(set(t)) == 3]
    b = struct.pack('<HH', len(nv), len(tris)) + b''.join(struct.pack('<hhh', *q) for q in nv) + b''.join(struct.pack('<HHH', *t) for t in tris)
    return base64.b64encode(b).decode(), len(nv), len(tris)
def prism(V, T):
    polys = []
    for a, b, c in T:
        pg = Polygon([V[a][:2], V[b][:2], V[c][:2]])
        if pg.area > 0.01: polys.append(pg.buffer(0.05))
    if not polys: return None
    u = unary_union(polys).buffer(-0.05).simplify(0.4)
    if u.geom_type == 'MultiPolygon': u = max(u.geoms, key=lambda g: g.area)
    if u.is_empty or u.area < 4: return None
    zs = [p[2] for p in V]
    return {'p': [[round(x, 1), round(y, 1)] for x, y in list(u.exterior.coords)[:-1]], 'z': [round(min(zs), 1), round(max(zs), 1)]}
spec = json.load(open(sys.argv[1])); res = {}
for name, s in spec.items():
    sols = solids(s['file'], s.get('defl', 0.8)); parts = {}
    mx = -1 if s.get('mirror') else 1
    for V, T in sols:
        V = [(mx * x, y, z) for x, y, z in V]
        if mx < 0: T = [(a, c, b) for a, b, c in T]
        zs = [p[2] for p in V]; k = 1 if (s.get('split') and min(zs) > s['split']) else 0
        P = parts.setdefault(k, ([], [], [])); o = len(P[0]); P[0].extend(V); P[1].extend((a+o, b+o, c+o) for a, b, c in T)
        pr = prism(V, T)
        if pr: P[2].append(pr)
    lst = []
    for k in sorted(parts):
        V, T, D = parts[k]; r, nv, nt = enc(V, T)
        D.sort(key=lambda d: -Polygon(d['p']).area * (d['z'][1] - d['z'][0])); D = D[:s.get('maxPr', 12)]
        lst.append({'r': r, 'd': D}); print(name, k, nv, 'v', nt, 't', len(D), 'prisms', len(r)//1024, 'KB')
    res[name] = lst
json.dump(res, open(sys.argv[2], 'w'), separators=(',', ':'))
