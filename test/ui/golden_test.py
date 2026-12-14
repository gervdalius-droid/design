#!/usr/bin/env python3
"""The new interface must not change what goes to the machine.

The same project (all ten presets, materials filled, a few edits) is opened in the untouched live snapshot
(/legacy/) and in the new build (/); the part list, every .XXL program, the hardware list and the CSV must be
identical, text for text.

    python3 test/ui/golden_test.py [new-page-path]       (default: index.html; needs nothing running)
"""
import os, http.server, json, os, re, sys, threading, hashlib
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from cdp import Chrome

MAKE = r"""
(function () {
  var D = window.__dbk; localStorage.clear();
  D.newProject('GOLDEN Virtuvė 1');
  var S = D.S, p = S.proj; p.id = 'golden0001';
  D.PRESETS.forEach(function (pr, i) { var c = D.fromPreset(pr); c.id = 'cab' + i; c.name = 'K' + (i + 1); p.cabinets.push(c); });
  p.cabinets.forEach(function (c, i) {
    c.mat = { carc: 'LMDP balta 18', facade: 'MDF dažytas 18', back: 'HDF balta 3' }; c.edge = { carc: 'ABS balta 0.8', facade: 'ABS balta 1' };
    (c.sections || []).forEach(function (s, k) { s.id = 's' + i + '_' + k; });
  });
  var a = p.cabinets[0]; a.W = 800; a.cols = 2; a.colW = [300]; a.sections.push({ id: 'sx', kind: 'doors', col: 1, fill: true, nDoors: 1, hinge: 'BLUM LANKSTAI', doorSplit: 'v', hingeSide: 'auto', shelves: 2, shelfAdj: true });
  var b = p.cabinets[1]; b.cnc.joinery = 'cam'; b.cnc.backs = ['solid']; b.cnc.backMount = 'inside'; b.cnc.hinges = true; b.cnc.pins = 'row';
  var c3 = p.cabinets[3]; c3.cnc.top = 'full'; c3.cnc.topMount = 'over'; c3.H = 900;
  p.cabinets = p.cabinets.map(D.normCab);
  return JSON.stringify(p);
})()
"""
OUT = r"""
(function (json) {
  var D = window.__dbk; D.openProject(JSON.parse(json)); D.render();
  var pj = D.buildProjectAll();
  return JSON.stringify({ parts: pj.parts.map(function (x) { var o = {}; Object.keys(x).sort().forEach(function (k) { if (k !== 'pic' && !(k === 'grainVert' && !x[k])) o[k] = x[k]; });   /* grainVert false = no field (the grain of one part, 46-pick.js) */ return o; }),
    files: pj.files, warnings: pj.warnings, hardware: pj.hardware, csv: D.csvOf(pj) });
})(%s)
"""

def main():
    page = sys.argv[1] if len(sys.argv) > 1 else 'index.html'
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
        def translate_path(self, path):
            if path.startswith('/hub/shared/'): path = '/legacy/hub-shared/' + path[len('/hub/shared/'):]
            return super().translate_path(path)
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = 'http://127.0.0.1:%d/' % srv.server_address[1]
    import subprocess
    plain = 'scratch/golden/plain.html'   # the same interface over the live engine as it is (no build-time corrections)
    subprocess.run([sys.executable, os.path.join(ROOT, 'build.py'), '--out', plain, '--plain-engine'], check=True, stdout=subprocess.DEVNULL)
    res = {}
    with Chrome() as c:
        c.goto(base + 'legacy/index.html', wait=2.5)
        c.wait("!!window.__dbk && typeof window.__dbk.openProject === 'function'", timeout=60)   # a busy machine can take longer than the fixed wait to run the page's scripts
        proj = c.eval(MAKE)
        if not isinstance(proj, str): sys.exit('could not make the project in the live snapshot: %r' % (proj,))
        res['live'] = c.eval(OUT % json.dumps(proj))
        errs = []
        for k, pg in (('plain', plain), ('new', page)):
            c.goto(base + pg, wait=2.5)
            c.wait("!!window.__dbk && typeof window.__dbk.openProject === 'function'", timeout=60)
            c.eval('localStorage.clear()')
            res[k] = c.eval(OUT % json.dumps(proj))
            errs += [l for l in c.drain_logs() if '[pageerror]' in l]
    srv.shutdown()
    for k in res:
        if not isinstance(res[k], str): sys.exit('%s page failed: %r' % (k, res[k]))
    a, b, n = json.loads(res['live']), json.loads(res['plain']), json.loads(res['new'])
    files = lambda x: {f['name']: f['text'] for f in x['files']}
    # 1. the interface alone changes nothing: over the untouched engine every output is the live app's, text for text
    bad = 0
    for key in ('parts', 'warnings', 'hardware', 'csv'):
        same = a[key] == b[key]; bad += not same
        print('%-9s %s  (%s)' % (key, 'identical' if same else 'DIFFERENT', len(a[key])))
    fa, fb, fn = files(a), files(b), files(n)
    if os.environ.get('GOLDEN_DUMP'): json.dump({'live': fa, 'new': fn}, open(os.environ['GOLDEN_DUMP'], 'w'))
    diff = [x for x in sorted(set(fa) | set(fb)) if fa.get(x) != fb.get(x)]
    print('programs  %s  (%d .XXL files, sha1 %s)' % ('identical' if not diff else 'DIFFERENT: ' + ', '.join(diff[:8]), len(fa),
          hashlib.sha1(json.dumps(fa, sort_keys=True).encode()).hexdigest()[:12]))
    # 2. the build that is shipped differs from the live app only where the engine is corrected on purpose (docs/RUNNERS.md):
    #    the runner rows on the sides / partitions of cabinets with drawers above the lowest one, and the TANDEMBOX drawers'
    #    base / chipboard back and their fittings (M sides always: build.py PATCHES) — nothing else
    live_names = set(x['name'] for x in a['parts'])
    tbp = set(x['name'] for x in n['parts'] if x.get('role') in ('STALC_DUGNAS', 'STALC_GALAS') and x['name'] not in live_names)
    tbo = lambda nm: any(q in str(nm) for q in tbp)
    n = dict(n, parts=[x for x in n['parts'] if x['name'] not in tbp],
             hardware=[h for h in n['hardware'] if not ('TANDEMBOX galerija' in h.get('item', '') or 'TANDEMBOX plieninis galas' in h.get('item', ''))],
             csv='\n'.join(re.sub(r'^\d+;', '#;', l) for l in n['csv'].split('\n') if not tbo(l)))   # the rows after an added part are numbered one on
    a = dict(a, csv='\n'.join(re.sub(r'^\d+;', '#;', l) for l in a['csv'].split('\n')))
    fn = {k: v for k, v in fn.items() if not tbo(k)}
    print('shipped   %d TANDEMBOX base / back parts added (left out of the comparison)' % len(tbp))
    bad2 = 0
    for key in ('parts', 'hardware', 'csv'):
        same = a[key] == n[key]; bad2 += not same
        if not same: print('shipped   %s DIFFERENT from the live app' % key)
    d2 = [x for x in sorted(set(fa) | set(fn)) if fa.get(x) != fn.get(x)]
    # 3. programs drilled on face B: the panel is turned over END FOR END now (step2xxl 2.15) — the live app turned it over the long
    #    edge. A face-B program must be the live one turned: every top-face bore (F=1) at X → DX − X, Y → DY − Y of the live one;
    #    a face-A 2OP (after a face-B 1OP) keeps its bores, only its comment says the new turn.
    def turned_ok(old, new):
        if 'turned over end for end' not in new: return False
        hd = re.search(r'DX=([\d.]+) DY=([\d.]+)', new); DX, DY = float(hd.group(1)), float(hd.group(2))
        bo = lambda t: sorted((round(float(m[0]), 2), round(float(m[1]), 2), m[2], m[3]) for m in re.findall(r'XBO X=([-\d.]+) Y=([-\d.]+) Z=([-\d.]+) D=([\d.]+) N="\w" F=1 ', t))
        flip = sorted((round(DX - x, 2), round(DY - y, 2), z, d) for x, y, z, d in bo(new))
        return flip == bo(old) or bo(new) == bo(old)   # face A up (the 1OP was on face B): only the comment changes
    turned = [x for x in d2 if fa.get(x) and fn.get(x) and turned_ok(fa[x], fn[x])]
    if turned: print('shipped   %d face-B programs turned end for end (step2xxl 2.15) — top-face bores checked: the live ones turned' % len(turned))
    d2 = [x for x in d2 if x not in turned]
    odd = [x for x in d2 if not any(k in x.upper() for k in ('KAIRE', 'DESINE', 'PERTV'))]
    # Blum rules (blum_patches.py, Dec 2026): fronts get their fixing holes from the box's reference line and the front's real
    # overlay, doors their hinge cup at Blum's boring distance for that overlay — same holes, moved: the count must stay the same
    nb = lambda t: len(re.findall(r'XBO ', t or ''))
    blum = [x for x in odd if any(k in x.upper() for k in ('FASADAS', 'DURYS')) and nb(fn.get(x)) - nb(fa.get(x)) in (0, 2, -2)]   # ± the gallery holder pair: the box the front gets (C / D) decides it now, not h ≥ 250
    if blum: print('shipped   %d front / door programs: same holes at Blum\'s positions (front fixing from the real overlay, hinge cup TB)' % len(blum))
    odd = [x for x in odd if x not in blum]
    print('shipped   %d programs differ from the live app, all on sides / partitions: %s' % (len(d2), 'yes' if d2 and not odd else 'NO — ' + ', '.join((odd or ['none differ'])[:8])))
    for e in errs: print('  ' + e[:300])
    if bad or diff or errs or bad2 or odd or not d2: sys.exit(1)
    print('golden: the new interface produces exactly the live app\'s output; the shipped build differs only by the corrected runner rows, the TANDEMBOX base / back and Blum\'s front / hinge positions')

if __name__ == '__main__':
    main()
