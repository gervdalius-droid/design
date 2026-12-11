#!/usr/bin/env python3
"""Erdvės: a 3-D construction drawn as spaces (src/ui/72-spaces.js, space_patches.py, docs/SPACES.md).

    python3 test/ui/spaces_test.py [url]        default url: the built index.html on the dev server

Lines drawn with the mouse: up and down → a partition, across → a shelf, near the middle → equal parts, past a space → through
the group (a partition it crosses becomes two), the adjustable tool → a shelf on pins, the rail tool → a hanging rail; a line too
near a board is refused. A space: doors / drawers / shelves / rail, divided by buttons, joined again; sizes as mm, %, formulas
and variables, refused when they do not read; a wider construction keeps every fixed size and every board id. Undo. The 3-D
view, the joints topic and the production build take it as it is. The presets start clean. The old inner / fronts topics are
hidden while spaces are on and come back when they are turned off; an old construction is moved into spaces.
"""
import os, sys, time, json

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from cdp import Chrome

URL = sys.argv[1] if len(sys.argv) > 1 else os.environ.get('NV_URL', 'http://127.0.0.1:8765/index.html')
SHOTS = os.path.join(ROOT, 'scratch', 'spaces')
fails, n_ok = [], 0


def ok(cond, what):
    global n_ok
    if cond:
        n_ok += 1
    else:
        fails.append(what)
        print('  FAIL  ' + what)
    return cond


def js(c, expr):
    v = c.eval(expr)
    if isinstance(v, dict) and '__error' in v:
        raise RuntimeError(expr[:80] + ' → ' + str(v['__error'])[:300])
    return v


def jv(c, expr):
    return json.loads(js(c, "JSON.stringify((function(){var S=__nv.S,c=S.proj.cabinets[S.sel],inf=__nv.info()[S.sel],r=inf&&inf.r;return (%s)})())" % expr))


def errors(c):
    return [l for l in c.drain_logs() if ('[pageerror]' in l or '[error]' in l) and 'Failed to load resource' not in l and 'favicon' not in l]


def add(c, key, W=None, H=None, D=None):
    js(c, "(function(){var P=__dbk.PRESETS,S=__nv.S,i=P.findIndex(function(p){return p.k===%s});var k=__dbk.fromPreset(P[i]);%s%s%s"
          "S.proj.cabinets.push(k);S.sel=S.proj.cabinets.length-1;__dbk.save();__nv.go({tab:'cab',sel:S.sel,topic:'bx-space'})})()" % (
              json.dumps(key), 'k.W=%d;' % W if W else '', 'k.H=%d;' % H if H else '', 'k.D=%d;' % D if D else ''))
    time.sleep(0.7)


def tool(c, v):
    c.click("[data-nv=nspTool][data-v=%s]" % v)
    time.sleep(0.25)


def line(c, a, b):
    p0 = js(c, "__nv.spScreen(%f,%f)" % tuple(a))
    p1 = js(c, "__nv.spScreen(%f,%f)" % tuple(b))
    c.drag(p0[0], p0[1], p1[0], p1[1], steps=14)
    time.sleep(0.45)


def boards(c, kind):
    return jv(c, "r.box.boards.filter(function(b){return b.kind===%s}).map(function(b){return {id:b.id,x:b.ext[0],z:b.ext[2],adj:!!b.adj}})" % json.dumps(kind))


def leaves(c):
    return jv(c, "r.box.space.nodes.filter(function(n){return n.leaf})")


def leaf_at(c, x, z):
    return [n for n in leaves(c) if n['x0'] < x < n['x1'] and n['z0'] < z < n['z1']][0]


def squeezed(c):
    return jv(c, "r.warnings.filter(function(w){return /netelpa|per siaura|pritaikyta|sumažintos|neaiški|praleista|per maža/.test(w)})")


def typ(c, sel, v):
    c.type(sel, v)
    time.sleep(0.35)


def main():
    os.makedirs(SHOTS, exist_ok=True)
    with Chrome(width=1440, height=900) as c:
        c.goto(URL, wait=2.5)
        js(c, "localStorage.clear(), true")
        c.goto(URL, wait=2.5)
        try:
            c.click_text("Dirbti be prisijungimo")
        except Exception:
            pass
        c.click_text("Atidaryti pavyzdį")
        c.wait("window.__nv && __nv.S.proj && __nv.S.proj.cabinets.length === 3")
        time.sleep(0.3)
        errors(c)

        print("1. a new free construction starts as one space")
        add(c, 'pBox', W=1200, H=2000, D=580)
        ok(jv(c, "!!(c.box.space && !c.box.space.kids)"), "pBox: one empty space")
        keys = jv(c, "__nv.topics().filter(function(t){return !t.applies||t.applies(c)}).map(function(t){return t.key})")
        ok(keys[:3] == ['bx-dims', 'bx-space', 'bx-boards'] and 'bx-inner' not in keys and 'bx-fronts' not in keys, "topics: Erdvės after Dydis, the old inside / fronts hidden: %s" % keys)
        ok(js(c, "!!document.querySelector('.nsp-svg') && !!document.querySelector('.nsp-tools') && document.querySelectorAll('.nsp-hit').length === 1"), "the drawing, its tools, one space button")
        cav = jv(c, "r.box.cavity")

        print("2. lines")
        tool(c, 'fix')
        line(c, (601, 1500), (599, 400))
        ok(jv(c, "c.box.space.dir") == 'v' and jv(c, "c.box.space.sizes") == ['*', '*'], "an up-and-down line near the middle: two equal parts")
        P = boards(c, 'part')
        ok(len(P) == 1 and abs((P[0]['x'][0] + P[0]['x'][1]) / 2 - 600) < 0.6, "one partition in the middle: %s" % P)
        line(c, (100, 702), (500, 702))
        S1 = boards(c, 'shelf')
        ok(len(S1) == 1 and S1[0]['x'][1] < 600 and not S1[0]['adj'], "a line across the left part: a fixed shelf in it only")
        lw = leaf_at(c, 300, 300)
        ok(abs((lw['z1'] - lw['z0']) - 675) < 0.6, "its space below: 702 − 9 − 18 → 675 mm (5 mm steps): %s" % (lw['z1'] - lw['z0']))
        line(c, (40, 1600), (1160, 1600))
        P = boards(c, 'part')
        S2 = boards(c, 'shelf')
        full = [s for s in S2 if s['x'][1] - s['x'][0] > 1100]
        ok(len(full) == 1 and len(P) == 2, "a line past both parts: one shelf through, the partition now two pieces: %d shelves through, %d partitions" % (len(full), len(P)))
        ok(any(p['z'][1] <= full[0]['z'][0] + 0.5 for p in P) and any(p['z'][0] >= full[0]['z'][1] - 0.5 for p in P) if full else False, "one partition under the shelf, one over it")
        ok(len([s for s in S2 if s['x'][1] < 600]) == 1, "the left shelf stays where it was, below")
        ok(not squeezed(c), "nothing squeezed: %s" % squeezed(c))
        n0 = len(boards(c, 'shelf'))
        line(c, (300, 712), (500, 712))
        ok(len(boards(c, 'shelf')) == n0, "a line 10 mm over a shelf: refused")
        ok(js(c, "!!document.querySelector('.toast') && /arti/.test(document.querySelector('.toast').innerText)"), "… and the toast says why")
        tool(c, 'adj')
        line(c, (700, 400), (1100, 400))
        ok(any(s['adj'] for s in boards(c, 'shelf')), "the adjustable tool: a shelf on pins")
        ok(jv(c, "r.panels.some(function(p){return p.holes.some(function(h){return h.d===5})})"), "… with its pin holes")
        tool(c, 'rail')
        line(c, (100, 1450), (500, 1450))
        rl = jv(c, "r.visual.rails")
        ok(len(rl) == 1 and abs(rl[0]['z'] - 1450) < 1, "the rail tool: a rail at the line's height: %s" % rl)
        ok(jv(c, "r.hardware.some(function(h){return /^Pakabos vamzdis/.test(h.item)})"), "… in the hardware list")
        js(c, "document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))")
        time.sleep(0.3)
        ok(js(c, "__nv.NV.sp.tool") == 'sel', "Esc: back to selecting")
        c.shot(os.path.join(SHOTS, 't-lines.png'))

        print("3. undo")
        before = jv(c, "c.box.space")
        tool(c, 'fix')
        lw = leaf_at(c, 900, 1000)
        line(c, ((lw['x0'] + lw['x1']) / 2 + 80, 1100), ((lw['x0'] + lw['x1']) / 2 + 80, 1300))
        changed = jv(c, "c.box.space") != before
        js(c, "__nv.undo()")
        time.sleep(0.4)
        ok(changed and jv(c, "c.box.space") == before, "Ctrl+Z takes a drawn line back")
        tool(c, 'sel')

        print("4. a space and its contents")
        lw = leaf_at(c, 300, 300)
        c.click("[data-nv=nspSel][data-v='n:%s']" % lw['id'])
        time.sleep(0.3)
        ok(js(c, "!!document.getElementById('nsp-leaf')"), "a click on a space opens it")
        c.click("#nsp-leaf [data-nv=nspFront][data-v=doors]")
        time.sleep(0.4)
        ok(jv(c, "r.panels.filter(function(p){return p.role==='DURYS'}).length") == 1, "doors: one door on a 564 mm space")
        c.click("#nsp-leaf [data-nv=nspNf][data-v='2']")
        time.sleep(0.4)
        ok(jv(c, "r.panels.filter(function(p){return p.role==='DURYS'}).length") == 2, "two doors")
        c.click("#nsp-leaf [data-nv=nspIn][data-v=shelves]")
        time.sleep(0.4)
        typ(c, "#nsp-f-n", "3")
        ok(jv(c, "r.box.boards.filter(function(b){return b.kind==='shelf'&&b.ext[2][1]<702&&b.ext[0][1]<600}).length") == 3, "three shelves behind the doors")
        c.click("#nsp-leaf [data-nv=nspFront][data-v=drawers]")
        time.sleep(0.4)
        ok(jv(c, "r.visual.drawers.length") == 3 and jv(c, "r.box.boards.filter(function(b){return b.kind==='shelf'&&b.ext[2][1]<702&&b.ext[0][1]<600}).length") == 0, "drawers: three, and no shelves among them")
        ok(js(c, "!!document.querySelector('#nsp-f-hw')"), "… with the runners to choose")
        c.click("#nsp-leaf [data-nv=nspFront][data-v='']")
        time.sleep(0.3)
        n_part = len(boards(c, 'part'))
        c.click("#nsp-leaf [data-nv=nspSplit][data-v=v3]")
        time.sleep(0.4)
        ok(len(boards(c, 'part')) == n_part + 2, "↔ 3: two more partitions")
        sel = js(c, "__nv.NV.sp.sel")
        sid = sel.split(':')[1]
        par = jv(c, "(function f(n){if(!n||!n.kids)return null;for(var i=0;i<n.kids.length;i++){if(n.kids[i].id===%s)return n.id;var q=f(n.kids[i]);if(q)return q}return null})(c.box.space)" % json.dumps(sid))
        c.click("[data-nv=nspMerge][data-v='%s:0']" % par)
        time.sleep(0.4)
        ok(len(boards(c, 'part')) == n_part + 1, "joined with the next one: one partition less")
        ok(not squeezed(c), "still nothing squeezed: %s" % squeezed(c))

        print("5. sizes, formulas, variables")
        g = jv(c, "c.box.space")
        ok(g['dir'] == 'h', "the root is levels now (the shelf through)")
        js(c, "__nv.NV.sp.sel='n:'+__nv.cur().box.space.id")
        js(c, "__nv.render()")
        time.sleep(0.3)
        ok(js(c, "!!document.getElementById('nsp-group')"), "a group: its parts in one list")
        first = "#nsp-size-" + jv(c, "c.box.space.kids[0].id")
        typ(c, first, "H*0.6")
        ok(jv(c, "c.box.space.sizes[0]") == 'H*0.6', "a formula is kept as written")
        k0 = jv(c, "r.box.space.nodes.filter(function(n){return n.id===c.box.space.kids[0].id})[0]")
        ok(abs((k0['z1'] - k0['z0']) - 1200) < 0.6, "H*0.6 → 1200 mm: %s" % (k0['z1'] - k0['z0']))
        typ(c, first, "abc")
        ok(jv(c, "c.box.space.sizes[0]") == 'H*0.6', "a size that does not read is refused")
        c.click("[data-nv=nspVarAdd]")
        time.sleep(0.35)
        nm = jv(c, "c.box.vars[0][0]")
        typ(c, ".nsp-var input[data-k='1']", "1100")
        typ(c, first, nm)
        k0 = jv(c, "r.box.space.nodes.filter(function(n){return n.id===c.box.space.kids[0].id})[0]")
        ok(abs((k0['z1'] - k0['z0']) - 1100) < 0.6, "a variable as a size: 1100 mm")
        typ(c, ".nsp-var input[data-k='0']", "apacia")
        ok(jv(c, "c.box.space.sizes[0]") == 'apacia' and jv(c, "c.box.vars[0][0]") == 'apacia', "renaming a variable renames its uses")
        typ(c, ".nsp-var input[data-k='1']", "1000")
        k0 = jv(c, "r.box.space.nodes.filter(function(n){return n.id===c.box.space.kids[0].id})[0]")
        ok(abs((k0['z1'] - k0['z0']) - 1000) < 0.6, "the variable changed: the level follows (1000 mm)")
        ids0 = sorted(b['id'] for b in jv(c, "r.box.boards"))
        fixed0 = jv(c, "r.box.space.nodes.filter(function(n){return n.leaf}).map(function(n){return [n.id, n.z1-n.z0]})")
        js(c, "(function(){var c=__nv.cur();c.W=1500;__dbk.save();__nv.render()})()")
        time.sleep(0.6)
        ok(sorted(b['id'] for b in jv(c, "r.box.boards")) == ids0, "1500 wide: the same boards (ids — and so the joint settings — kept)")
        fixed1 = dict(jv(c, "r.box.space.nodes.filter(function(n){return n.leaf}).map(function(n){return [n.id, n.z1-n.z0]})"))
        ok(all(abs(fixed1.get(i, -1) - h) < 0.6 for i, h in fixed0), "… every height the same")
        ok(abs(jv(c, "r.box.cavity[0][1]-r.box.cavity[0][0]") - 1464) < 0.6, "… the inside 300 mm wider")
        ok(not squeezed(c), "… nothing squeezed")
        c.shot(os.path.join(SHOTS, 't-vars.png'))

        print("6. a divider")
        sh = [s for s in boards(c, 'shelf') if s['x'][1] - s['x'][0] > 1400][0]
        c.click("[data-nv=nspSel][data-v^='d:']")
        time.sleep(0.3)
        ok(js(c, "!!document.getElementById('nsp-div')"), "a click on a board opens it")
        js(c, "__nv.NV.sp.sel='d:'+__nv.cur().box.space.id+':0'")
        js(c, "__nv.render()")
        time.sleep(0.3)
        c.click("#nsp-div [data-nv=nspDiv][data-v=adj]")
        time.sleep(0.4)
        ok(jv(c, "r.box.boards.filter(function(b){return b.id===%s})[0].adj" % json.dumps(sh['id'])) is True, "fixed → adjustable, the same board")
        c.click("#nsp-div [data-nv=nspDiv][data-v=fix]")
        time.sleep(0.4)

        print("7. 3-D, joints, production")
        c.click("#nsp-view-3d")
        time.sleep(1.4)
        ok(js(c, "!!document.getElementById('nv3-stage') && !document.querySelector('.nsp-svg')"), "3-D view instead of the drawing")
        ok(js(c, "__nv.NV3.root && __nv.NV3.root.children.length > 5"), "the 3-D model has the boards")
        c.shot(os.path.join(SHOTS, 't-3d.png'))
        c.click("#nsp-view-draw")
        time.sleep(0.5)
        ok(js(c, "!!document.querySelector('.nsp-svg')"), "back to the drawing")
        js(c, "__nv.go({topic:'joints'})")
        time.sleep(0.6)
        ok(js(c, "document.querySelectorAll('.nvj-li').length") >= 8, "the joints topic lists the joints of the drawn boards")
        js(c, "__nv.go({topic:'bx-inner'})")
        time.sleep(0.3)
        ok(js(c, "__nv.NV.topic") == 'bx-space', "a link to the old inside lands on Erdvės")
        res = jv(c, "(function(){var b=__nv.build();return {ok:!!b,keys:Object.keys(b||{}).slice(0,12)}})()")
        ok(res['ok'], "the production build runs: %s" % res.get('keys'))
        progs = jv(c, "[].concat.apply([],r.panels.map(function(p){return window.DBEngine.programs(p).warnings.filter(function(w){return /NEPROGRAMUOTA/.test(w)&&!/netelpa|pasukti 90/.test(w)})}))")
        ok(not progs, "programs: nothing left unprogrammed (but what is bigger than the machine — the 18 mm back of a 1500 × 2000 box): %s" % progs)

        print("8. presets")
        for k in ('pSpRobe', 'pSpShelf', 'pSpChest'):
            add(c, k)
            iss = jv(c, "__nv.issues().filter(function(x){return x.cab===S.sel&&(x.sev==='error'||x.sev==='warn')}).map(function(x){return x.msg})")
            ok(not iss, "%s: starts with no error or warning: %s" % (k, iss))
            ok(js(c, "document.querySelectorAll('.nsp-hit').length") >= 2, "%s: its spaces drawn" % k)
        c.shot(os.path.join(SHOTS, 't-robe.png'))
        ok(jv(c, "c.box.boards.back.T") == 3, "a preset: a 3 mm nailed back")
        js(c, "(function(){var c=__nv.cur();c.box.vars[0][1]='300';__dbk.save();__nv.render()})()") if jv(c, "(c.box.vars||[]).length") else None

        print("9. off, back, and an old construction moved into spaces")
        add(c, 'pBox')
        js(c, "(function(){var c=__nv.cur();delete c.box.space;c.box.inner=[{id:1,kind:'part',x:300},{id:2,kind:'shelf',z:350,col:0},{id:3,kind:'shelf',z:400,col:1,adj:true}];"
              "c.box.fronts=[{id:4,kind:'doors',col:0,cell:0,span:1,nDoors:1},{id:5,kind:'drawers',col:0,cell:1,span:1,nDrawers:2,hw:'BLUM TANDEMBOX',rail:500}];__dbk.save();__nv.render()})()")
        time.sleep(0.5)
        old = jv(c, "{parts:r.panels.filter(function(p){return p.role!=='DURYS'&&!p.drawerOf}).map(function(p){return p.role}).sort(),doors:r.visual.doors.length,drawers:r.visual.drawers.length}")
        keys = jv(c, "__nv.topics().filter(function(t){return !t.applies||t.applies(c)}).map(function(t){return t.key})")
        ok('bx-inner' in keys and 'bx-fronts' in keys, "without spaces: the old inside and fronts")
        ok(js(c, "!!document.querySelector('[data-nv=nspStart]')"), "Erdvės offers to start")
        c.click("[data-nv=nspStart]")
        time.sleep(0.6)
        new = jv(c, "{parts:r.panels.filter(function(p){return p.role!=='DURYS'&&!p.drawerOf}).map(function(p){return p.role}).sort(),doors:r.visual.doors.length,drawers:r.visual.drawers.length}")
        ok(new == old, "moved into spaces: the same parts, doors and drawers: %s / %s" % (old, new))
        ok(js(c, "__nv.NV.sp.tool") == 'line', "… and the line is ready")
        js(c, "document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))")
        js(c, "__nv.NV.nvtAdv['nsp-more']=true;__nv.render()")
        time.sleep(0.3)
        c.click("[data-nv=nspOff]")
        time.sleep(0.4)
        ok(jv(c, "!c.box.space && !!c.box.spaceOff && c.box.inner.length === 3"), "turned off: the old description applies again")
        c.click("[data-nv=nspBack]")
        time.sleep(0.4)
        ok(jv(c, "!!c.box.space"), "and back on")

        print("10. English, no console errors")
        js(c, "__nv.S.lang='en';__nv.render()")
        time.sleep(0.3)
        ok('Spaces' in js(c, "document.querySelector('.nve-phead').innerText"), "English: Spaces")
        js(c, "__nv.S.lang='lt';__nv.render()")
        e = errors(c)
        ok(not e, "no console errors: %s" % e[:3])

    print("%d ok, %d failed" % (n_ok, len(fails)))
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
