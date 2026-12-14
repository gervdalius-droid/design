#!/usr/bin/env python3
"""The rounded end while it is edited (docs/ROUND.md), through the page on the local dev server, signed out (nothing goes to a cloud):

  - undo and redo of the side and of the radius; square again after a board was switched on by hand; a radius typed wrong
  - a copy of the cabinet is rounded too, with its own settings
  - saved, the page reloaded, the project reopened: both rounded ends and their parts are there
  - English: the Shape group, its message and the part sheets
  - the project's CNC build carries the routing, and its ZIP is made
  - the Shape group's choices stay in one row and its note is shown whole: phone, 1280 and 1440 wide
  - 3-D: a sketch through-hole keeps the curve; in the edge view each edge and the curve are their own, a click on the curve cycles its banding
    python3 test/ui/round_edit_test.py            (NV_URL: another page)
"""
import sys, json, time
import os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from cdp import Chrome
URL = os.environ.get('NV_URL', 'http://127.0.0.1:8765/index.html'); F = []; N = [0]
def ok(c, w):
    N[0] += 1
    print(('  ok   ' if c else '  FAIL ') + w, flush=True)
    if not c: F.append(w)
def J(c, e):
    v = c.eval("JSON.stringify((function(){return %s})())" % e)
    return json.loads(v) if isinstance(v, str) else v
ST = "(function(){var k=__nv.cur(),b=k.box.boards;return {side:k.box.round?k.box.round.side:'',r:k.box.round?k.box.round.r:null,off:k.box.round?k.box.round.off:null,left:b.left.on,right:b.right.on,front:b.front.on}})()"
ARCS = "__nv.info()[__nv.S.sel].r.panels.filter(function(p){return p.arc}).map(function(p){return p.arc.r})"
with Chrome() as c:
    c.goto(URL, wait=1.5); c.eval("localStorage.clear()"); c.goto(URL, wait=1.5)
    c.eval("document.querySelector('#np-name').value='Hunt'"); c.type('#np-name', 'Hunt'); c.key('Enter'); time.sleep(1.0)
    i = J(c, "__dbk.PRESETS.findIndex(function(p){return p.k==='pRoundW'})")
    c.click('[data-nv=nvhPreset][data-i="%d"]' % i, pause=2.0)
    s0 = J(c, ST); ok(s0['side'] == 'R' and s0['right'] is False, 'preset: rounded on the right %r' % s0)
    J(c, "__nv.go({topic:'bx-dims'})"); time.sleep(.5)
    # --- undo / redo of the side
    c.click('[data-nv=nrSide][data-v="L"]', pause=.8); s1 = J(c, ST)
    ok(s1['side'] == 'L' and s1['left'] is False and s1['right'] is True, 'to the left %r' % s1)
    J(c, "__nv.A.undo()"); time.sleep(.8); s2 = J(c, ST)
    ok(s2 == s0, 'undo: back to the right, the boards as they were %r' % s2)
    ok(J(c, ARCS) == [330] * 4, 'undo: the parts rounded again (%r)' % J(c, ARCS))
    J(c, "__nv.A.redo()"); time.sleep(.8); s3 = J(c, ST); ok(s3 == s1, 'redo: left again %r' % s3)
    # --- radius, then undo
    c.type('#f-c-box-round-r', '120'); time.sleep(.8); ok(J(c, ARCS) == [120] * 4, 'radius 120 (%r)' % J(c, ARCS))
    J(c, "__nv.A.undo()"); time.sleep(.8); ok(J(c, ARCS) == [330] * 4 and J(c, ST)['side'] == 'L', 'undo of the radius: R330, still left (%r)' % J(c, ARCS))
    # --- a board switched on by hand while rounded, then square: what comes back
    J(c, "(function(){var k=__nv.cur();k.box.boards.front.on=true;__dbk.saveNow();__nv.render();})()"); time.sleep(.6)
    c.click('[data-nv=nrSide][data-v=""]', pause=.8); s4 = J(c, ST)
    ok(s4['side'] == '' and s4['left'] is True and s4['front'] is True, 'square after a hand change: left back, the front stays as the user set it %r' % s4)
    ok(J(c, ARCS) == [], 'square: no rounded parts')
    c.click('[data-nv=nrSide][data-v="R"]', pause=.8)
    # --- the field with garbage
    c.type('#f-c-box-round-r', 'abc'); time.sleep(.8); ok(J(c, ARCS) == [330] * 4, 'radius "abc": the full radius, nothing breaks (%r)' % J(c, ARCS))
    c.type('#f-c-box-round-r', '-50'); time.sleep(.8); ok(J(c, ARCS) == [330] * 4, 'radius -50: the full radius (%r)' % J(c, ARCS))
    c.type('#f-c-box-round-r', ''); time.sleep(.6)
    # --- copy the cabinet
    n0 = J(c, "__nv.S.proj.cabinets.length"); c.click('[data-act=dup]', pause=1.2)
    ok(J(c, "__nv.S.proj.cabinets.length") == n0 + 1, 'copied')
    cp = J(c, "(function(){var a=__nv.S.proj.cabinets;var k=a[a.length-1];return {side:k.box.round&&k.box.round.side,same:k.box.round===a[0].box.round,id:k.id!==a[0].id}})()")
    ok(cp['side'] == 'R' and cp['same'] is False and cp['id'], 'the copy is rounded too, with its own settings %r' % cp)
    J(c, "(function(){var a=__nv.S.proj.cabinets;a[a.length-1].box.round.side='L';__dbk.saveNow();__nv.render();})()"); time.sleep(.5)
    ok(J(c, "__nv.S.proj.cabinets[0].box.round.side") == 'R', 'changing the copy leaves the first one')
    # --- save, reload, reopen
    J(c, "__dbk.saveNow()"); time.sleep(1.0); pid = J(c, "__nv.S.proj.id")
    c.goto(URL, wait=2.0)
    J(c, "(function(){var b=document.querySelector('[data-act=popen][data-v=\"%s\"]');if(b)b.click();return !!b})()" % pid); time.sleep(2.0)
    ok(J(c, "!!(__nv.S.proj&&__nv.S.proj.id===%s)" % json.dumps(pid)), 'reopened after a reload')
    ok(J(c, "__nv.S.proj.cabinets.map(function(k){return k.box&&k.box.round?k.box.round.side:''}).join(',')") == 'R,L', 'both rounded ends kept (R, L)')
    ok(J(c, "__nv.info()[0].r.panels.filter(function(p){return p.outline}).length") == 4, 'their parts rounded after reopening')
    # --- English
    J(c, "(function(){__nv.S.lang='en';__nv.S.sel=0;__nv.render();__nv.go({topic:'bx-dims'});})()"); time.sleep(.8)
    txt = J(c, "(document.querySelector('#nr-shape')||{}).textContent||''")
    ok('Shape' in txt and 'Round on the right' in txt and 'Radius' in txt and not any(w in txt for w in ('Forma', 'Spindulys', 'dešinėje')), 'English Shape group: %r' % txt[:160])
    c.click('[data-nv=nrSide][data-v="L"]', pause=.6); tst = J(c, "(document.getElementById('toast')||{}).textContent||''")
    ok('Rounded on the left' in tst and 'išjungta' not in tst, 'English message: %r' % tst)
    shp = J(c, """(function(){var p=DBDraw.sheets(__nv.S.proj,__nv.info(),{lang:'en',RM:window.DBRoom,parts:true}).map(function(s){return s.svg||''}).join(' ');
        return {shape:/Shape/.test(p),lt:/Lenktas kraštas|apvalinimas R|Forma</.test(p),curve:/the curve/.test(p)}})()""")
    ok(shp['shape'] and not shp['lt'], 'English part sheets: Shape row, no Lithuanian left %r' % shp)
    J(c, "(function(){__nv.S.lang='lt';__nv.render();})()")
    # --- CNC export
    ex = J(c, """(function(){var pj=__dbk.buildProjectAll(),txt=JSON.stringify(pj);return {n:(txt.match(/APVALINIMAS/g)||[]).length,bad:/NEPROGRAMUOTA/.test(txt)&&(txt.match(/NEPROGRAMUOTA/g)||[]).length,keys:Object.keys(pj).slice(0,8)}})()""")
    ok(ex['n'] >= 8, 'the project build carries the routing (APVALINIMAS ×%d) %r' % (ex['n'], ex['keys']))
    z = c.eval("__dbk.zipAll(__dbk.buildProjectAll()).then(function(b){return (b&&(b.size||b.byteLength||b.length))||0})", await_promise=True)
    ok(isinstance(z, (int, float)) and z > 1000, 'the CNC ZIP is made (%r bytes)' % z)
    logs = [l for l in c.drain_logs() if 'favicon' not in l and ('[pageerror]' in l or '[error]' in l)]
    ok(not logs, 'no page errors %r' % logs[:3])
SETUP = "(function(){var k=__dbk.fromPreset(__dbk.PRESETS.filter(function(p){return p.k==='pRoundB'})[0]);__nv.S.proj.cabinets.push(k);__nv.S.sel=__nv.S.proj.cabinets.length-1;__dbk.saveNow();__nv.render();__nv.go({topic:'bx-dims'});})()"
LAY = "(function(){var g=document.querySelector('#nr-shape'),b=[].map.call(g.querySelectorAll('[data-nv=nrSide]'),function(x){var q=x.getBoundingClientRect();return [Math.round(q.top),Math.round(q.right)]}),n=g.querySelector('.nv-hint');return {rows:new Set(b.map(function(q){return q[0]})).size,right:Math.max.apply(null,b.map(function(q){return q[1]})),clamp:!!(n&&n.classList.contains('nvt-clamp')),over:document.documentElement.scrollWidth>window.innerWidth,w:window.innerWidth}})()"
for name, kw in (('phone', dict(mobile=True, width=390, height=844, dpr=2)), ('1280', dict(width=1280, height=800)), ('1440', dict(width=1440, height=900))):
    with Chrome(**kw) as c:
        c.goto(URL, wait=2.0); c.click('.nvh-new [data-act=psample]', pause=1.5); c.eval(SETUP); time.sleep(1.2)
        for lang in ('lt', 'en'):
            c.eval("__nv.S.lang='%s';__nv.render();__nv.go({topic:'bx-dims'})" % lang); time.sleep(.6)
            m = J(c, LAY)
            ok(m['rows'] == 1 and m['right'] <= m['w'] and not m['over'] and not m['clamp'], '%s, %s: the corner choices in one row, the note whole %r' % (name, lang, m))
# ---- the 3-D view: a sketch through-hole keeps the curve; in the edge view a click on the curve cycles its banding
def screen_of(c, key, which):
    return J(c, """(function(){var N=__nv.NV3,T=N.T,m=null;N.pick.forEach(function(o){if(o.userData&&o.userData.key===%s&&!o.userData.grain)m=o});if(!m)return null;
      var g=m.geometry,pos=g.attributes.position,grp=(g.groups||[]).filter(function(q){return q.materialIndex===%d}),cam=N.cam,el=N.R.domElement,r=el.getBoundingClientRect(),best=null;
      grp.forEach(function(q){for(var t=q.start;t<q.start+q.count;t+=3){var c3=new T.Vector3();for(var k=0;k<3;k++)c3.add(new T.Vector3().fromBufferAttribute(pos,t+k));c3.multiplyScalar(1/3).applyMatrix4(m.matrixWorld);
        var nrm=new T.Vector3().fromBufferAttribute(g.attributes.normal,t).transformDirection(m.matrixWorld),toCam=cam.position.clone().sub(c3).normalize();if(nrm.dot(toCam)<0.25)continue;
        var s=c3.clone().project(cam);if(Math.abs(s.x)>0.95||Math.abs(s.y)>0.95)continue;var sc=nrm.dot(toCam);if(!best||sc>best.sc)best={sc:sc,x:r.left+(s.x+1)/2*r.width,y:r.top+(1-s.y)/2*r.height}}});
      return best})()""" % (json.dumps(key), which))
with Chrome() as c:
    c.goto(URL, wait=1.5); c.eval("localStorage.clear()"); c.goto(URL, wait=1.5)
    c.type('#np-name', 'V3'); c.key('Enter'); time.sleep(1.0)
    i = J(c, "__dbk.PRESETS.findIndex(function(p){return p.k==='pRoundB'})"); c.click('[data-nv=nvhPreset][data-i="%d"]' % i, pause=2.0)
    J(c, "(function(){var k=__nv.cur();k.sketch={VIRSUS:[{id:7,t:'circle',x:100,y:100,r:17.5,op:'drill',face:'A',through:true}]};__dbk.saveNow();__nv.NV.view='3d';__nv.render();})()")
    c.wait("__nv.NV3 && __nv.NV3.root && (__nv.NV3.pick||[]).length > 3", timeout=20); time.sleep(1.2)
    top = J(c, """(function(){var m=null;__nv.NV3.pick.forEach(function(o){if(o.userData&&o.userData.key==='VIRSUS'&&!o.userData.grain)m=o});if(!m)return null;
        var sh=(m.geometry.parameters||{}).shapes;sh=Array.isArray(sh)?sh[0]:sh;return {type:m.geometry.type,holes:sh&&sh.holes?sh.holes.length:-1,pts:sh?sh.getPoints().length:0}})()""")
    ok(top and top['type'] == 'ExtrudeGeometry' and top['holes'] == 1 and top['pts'] > 20, '3-D: a top with a through-hole keeps its curve, the hole in it %r' % top)
    J(c, "(function(){var k=__nv.cur();delete k.sketch;__dbk.saveNow();__nv.NV3.edges=true;__nv.render();})()"); time.sleep(1.5)
    g = J(c, """(function(){var m=null;__nv.NV3.pick.forEach(function(o){if(o.userData&&o.userData.key==='VIRSUS'&&!o.userData.grain)m=o});var mi={};(m.geometry.groups||[]).forEach(function(q){mi[q.materialIndex]=1});
        return {edges:!!m.geometry.userData.shapeEdges,mats:m.material.length,idx:Object.keys(mi).map(Number).sort()}})()""")
    ok(g['edges'] and g['mats'] == 7 and 6 in g['idx'] and 4 in g['idx'], 'edge view: the rounded top shows each edge and the curve in its own material %r' % g)
    st = lambda: J(c, "(function(){var p=__nv.info()[0].r.panels.filter(function(p){return p.role==='VIRSUS'})[0];return p.arc.eb})()")
    seen = [st()]
    for k in range(3):
        pt = screen_of(c, 'VIRSUS', 6)
        if pt: c.click_at(pt['x'], pt['y'], pause=1.2)
        seen.append(st())
    ok(seen == ['KRAŠTAS', 'PAGAL FASADA', '', 'KRAŠTAS'], 'edge view: a click on the curve cycles its banding (edge → as the fronts → none → edge): %r' % seen)
    logs = [l for l in c.drain_logs() if 'favicon' not in l and ('[pageerror]' in l or '[error]' in l)]
    ok(not logs, '3-D: no page errors %r' % logs[:3])
print('round_edit_test: %d checks, %d failed' % (N[0], len(F)))
sys.exit(1 if F else 0)
