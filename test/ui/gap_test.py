#!/usr/bin/env python3
"""3 mm between a front and whatever stands beside it (near_patches.py): dividers between cabinets, side panels, fillers, a deeper cabinet.
Measured on the built parts, as they stand along the wall.     python3 test/ui/gap_test.py [URL]"""
import sys, os, json, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from cdp import Chrome
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8765/index.html'
DONE, FAIL = [0], []
def ok(cond, what):
    DONE[0] += 1
    if not cond: FAIL.append(what); print('  FAIL  ' + what)
LIB = r"""window.GT={
 cab:function(o){var D=__dbk,t=o.type||'PASTATOMOS',c=D.newCabinet?D.newCabinet(t):Object.assign(D.fromPreset(D.PRESETS[1]),{type:t});c=D.normCab(Object.assign(c,{std:1,W:600,H:780,D:555,legH:100},o));if(!c.dishwasher)c.sections=[{id:D.uid(),kind:'doors',col:0,fill:true,height:400,nDoors:1,hinge:'BLUM LANKSTAI',doorSplit:'v',hingeSide:'left',shelves:1,shelfAdj:true,shelfMode:'even',shelfPos:[]}];return c;},
 div:function(x,W,y,H){return {kind:'board',or:'V',name:'SKIRTUKAS',L:H||780,W:W||100,T:18,x:x,y:y==null?-28:y,z:0,qty:1,join:'none',mat:'F'};},
 set:function(list,xs,zs){var S=__nv.S;S.proj.cabinets=list;S.proj.layout={walls:[{len:6000}],wallZ:1450,roomH:2700,worktop:true,items:{}};list.forEach(function(c,i){S.proj.layout.items[c.id]={wall:0,x:xs[i]};if(zs&&zs[i]!=null)S.proj.layout.items[c.id].z=zs[i];});S.sel=0;S.tab='cab';__dbk.saveNow();__dbk.render();
   return list.map(function(c,i){var r=DBEngine.buildCabinet(c,i,'T'),f=r.panels.filter(function(p){return /^(DURYS|FASADAS)/.test(p.role)}),a=1e9,b=-1e9;f.forEach(function(p){var P=p.place,q=P.o[0]+Math.min(0,P.u[0]*p.L)+Math.min(0,P.v[0]*p.W)+Math.min(0,-P.n[0]*p.T),e=P.o[0]+Math.max(0,P.u[0]*p.L)+Math.max(0,P.v[0]*p.W)+Math.max(0,-P.n[0]*p.T);a=Math.min(a,q);b=Math.max(b,e);});var W=c.dishwasher?c.dishWidth:c.W;return [Math.round(a*100)/100,Math.round((W-b)*100)/100];});}};1"""
def gaps(c, js): return json.loads(c.eval("JSON.stringify((function(){var C=GT.cab,V=GT.div;%s})())" % js))
with Chrome(1400, 900) as c:
    c.goto(URL, wait=1.5); c.eval("localStorage.clear()"); c.goto(URL, wait=2)
    c.type("#np-name", "TARPAI", commit=False); c.key("Enter"); c.wait("window.__nv && __nv.S.proj && !__nv.S.home"); time.sleep(.4); c.eval(LIB)
    def t(name, js, want):
        g = gaps(c, js); ok(g == want, '%s: %s, expected %s' % (name, g, want))
    t('two cabinets side by side', "return GT.set([C({}),C({})],[0,600])", [[1.5, 1.5], [1.5, 1.5]])
    t('a divider between them, 10 mm past the fronts', "return GT.set([C({extras:[V(600)]}),C({})],[0,618])", [[1.5, 3], [3, 1.5]])
    t('the divider kept by the right cabinet', "return GT.set([C({}),C({extras:[V(-18)]})],[0,618])", [[1.5, 3], [3, 1.5]])
    t('a divider flush with the fronts', "return GT.set([C({extras:[V(600,100,-18)]}),C({})],[0,618])", [[1.5, 3], [3, 1.5]])
    t('a divider behind the fronts does not count', "return GT.set([C({extras:[V(600,100,0)]}),C({})],[0,618])", [[1.5, 1.5], [1.5, 1.5]])
    t('a dishwasher between two dividers', "return GT.set([C({extras:[V(600)]}),C({dishwasher:true,dishWidth:600}),C({extras:[V(-18)]})],[0,618,1236])", [[1.5, 3], [3, 3], [3, 1.5]])
    t('a dishwasher alone: 596', "return GT.set([C({dishwasher:true,dishWidth:600})],[0])", [[2, 2]])
    t('a side panel', "return GT.set([C({extras:[{kind:'side',side:'R',name:'S',L:880,W:573,T:18,qty:1,mat:'F',zb:-100,yf:18}]})],[0])", [[1.5, 3]])
    t('a filler in the plane of the fronts', "return GT.set([C({extras:[{kind:'board',or:'F',name:'UZPILDAS',L:100,W:780,T:18,x:600,y:-18,z:0,qty:1,join:'none',mat:'F'}]})],[0])", [[1.5, 3]])
    t('a filler already 2 mm away', "return GT.set([C({extras:[{kind:'board',or:'F',name:'UZPILDAS',L:100,W:780,T:18,x:601.2,y:-18,z:0,qty:1,join:'none',mat:'F'}]})],[0])", [[1.5, 1.8]])
    t('a hung cabinet beside a deep tall unit', "return GT.set([C({type:'ŪKINĖ',H:2200,D:560}),C({type:'PAKABINAMOS',D:312,H:800})],[0,600],[null,1450])", [[1.5, 1.5], [3, 1.5]])
    t('a base cabinet beside a tall unit: fronts side by side', "return GT.set([C({type:'ŪKINĖ',H:2200,D:560}),C({})],[0,600])", [[1.5, 1.5], [1.5, 1.5]])
    t('a divider above, at another height', "return GT.set([C({}),C({type:'PAKABINAMOS',D:312,H:800,extras:[V(-18,100,-28,800)]})],[0,618],[null,1450])", [[1.5, 1.5], [3, 1.5]])
    t('a wall beside it', "return GT.set([C({wallSide:'L',extras:[V(600)]})],[0])", [[3.5, 3]])
    t('a gap typed by hand stays', "var a=C({extras:[V(600)]});a.cnc.fg={r:5};return GT.set([a],[0])", [[1.5, 5]])
    t('a cabinet from before the standard is as it was', "var a=C({extras:[V(600)]});delete a.std;return GT.set([a,Object.assign(C({}),{std:0})],[0,618])", [[3, 3], [3, 3]])
    t('two doors, two dividers: 3 in the middle too', "var a=C({W:800,extras:[V(800),V(-18)]});a.sections[0].nDoors=2;return GT.set([a],[18])", [[3, 3]])
    r = json.loads(c.eval("JSON.stringify((function(){var S=__nv.S,a=S.proj.cabinets[0],n=JSON.stringify(a.near);a.extras=[];__dbk.saveNow();return [n,a.near||null]})())"))
    ok(r == ['{"L":3,"R":3}', None], 'taking the dividers away gives 1.5 back — %s' % r)
    h = json.loads(c.eval("JSON.stringify((function(){var a=GT.cab({dishwasher:true,dishWidth:600}),f=function(){return DBEngine.buildCabinet(a,0,'T').panels[0]},q=[Math.max(f().L,f().W)];a.cnc.fg={top:5};q.push(Math.max(f().L,f().W));return q})())"))
    ok(h == [777, 775], "a dishwasher front follows the gap under the worktop — %s" % h)
    errs = [l for l in c.drain_logs() if 'favicon' not in l and ('[pageerror]' in l or '[error]' in l) and 'Failed to load resource' not in l]
    ok(not errs, 'no page errors — %s' % errs[:2])
print('gap_test: %d checks, %d failed' % (DONE[0], len(FAIL)))
sys.exit(1 if FAIL else 0)
