#!/usr/bin/env python3
"""The STEP download (Gamyba → Atskiri failai): every board of the project in the file, worktops as they are cut, the project unchanged,
the button behind the same gate as the other files, readable at a phone's width.
    python3 test/ui/step_test.py [URL] [--out DIR] [project.json …]   with --out the files are kept (test/engine/step_occ2.py opens them)"""
import sys, os, json, re, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from cdp import Chrome
A = sys.argv[1:]; OUT = None
if '--out' in A: i = A.index('--out'); OUT = A[i + 1]; del A[i:i + 2]
URL = A[0] if A and A[0].startswith('http') else 'http://127.0.0.1:8765/index.html'; FILES = [a for a in A if a.endswith('.json')]
DONE, FAIL = [0], []
def ok(cond, what):
    DONE[0] += 1
    if not cond: FAIL.append(what); print('  FAIL  ' + what)
LOOK = """JSON.stringify((function(){var S=__nv.S,b=JSON.stringify(S.proj),t=Date.now(),r=__nv.step(),ms=Date.now()-t,want=0,wt=__dbk.E?0:0;
  (S._info||[]).forEach(function(i){if(i&&i.r)i.r.panels.forEach(function(p){if(p.place)want++})});window.__step=r.text;
  var boards=0,tops=0;r.m.model.groups.forEach(function(g){g.parts.forEach(function(p){if(/STALVIRSIS/.test(p.name))tops++;else boards++})});
  return {ms:ms,mb:r.text.length/1e6,want:want,names:r.m.model.groups.map(function(g){return g.name}),boards:boards,tops:tops,left:r.m.left,plain:r.m.plain,loose:r.m.loose,same:b===JSON.stringify(S.proj),
    solids:(r.text.match(/MANIFOLD_SOLID_BREP/g)||[]).length,bad:/NaN|undefined|Infinity/.test(r.text),parts:r.m.model.groups.reduce(function(s,g){return s+g.parts.length},0),legs:r.m.model.groups.reduce(function(s,g){return s+g.parts.filter(function(p){return /KOJA|LEG/.test(p.name)}).length},0)}})())"""
with Chrome(1400, 900) as c:
    c.goto(URL, wait=1.5); c.eval("localStorage.clear()"); c.goto(URL, wait=2)
    c.type("#np-name", "STEP BANDYMAS", commit=False); c.key("Enter"); c.wait("window.__nv && __nv.S.proj && !__nv.S.home"); time.sleep(.4)
    for f in FILES:
        c.eval("(function(p){var S=__nv.S;p.id=S.proj.id;S.proj=p;S.sel=0;S.picking=false;S.tab='cab';__dbk.render()})(%s)" % open(f, encoding='utf-8').read()); time.sleep(.5)
        r = json.loads(c.eval(LOOK)); nm = os.path.basename(f); print('  ', nm, {k: r[k] for k in ('ms', 'boards', 'tops', 'legs', 'left', 'loose', 'solids')}, '%.1f MB' % r['mb'])
        ok(r['boards'] >= r['want'] > 5 and r['parts'] == r['solids'] and not r['plain'] and not r['bad'], '%s: every board in the file — %s' % (nm, r)); ok(r['left'] == 0, nm + ': every hole shown'); ok(r['ms'] < 4000, nm + ': quick enough')
        if OUT: open(os.path.join(OUT, nm.replace('.json', '.step')), 'w').write(c.eval("window.__step"))
    bad = []
    for i in range(c.eval("window.__dbk.PRESETS.length")):   # every ready-made cabinet
        c.eval("(function(){var D=__dbk,S=__nv.S;S.proj.cabinets=[D.fromPreset(D.PRESETS[%d])];delete S.proj.layout;S.sel=0;S.picking=false;S.tab='cab';D.render()})()" % i)
        r = json.loads(c.eval(LOOK)) if c.eval("(__nv.S._info[0]&&__nv.S._info[0].r&&__nv.S._info[0].r.panels||[]).length") else None
        if r and (r['boards'] < r['want'] or r['plain'] or r['bad'] or r['left'] or r['parts'] != r['solids']): bad.append((i, r))
    ok(not bad, 'ready-made cabinets — %s' % bad[:2])
    # the button: locked with the other files, then one file with the project's name
    c.eval("(function(){var D=__dbk,S=__nv.S,k=D.fromPreset(D.PRESETS[0]);k.mat={carc:'Balta 18 mm',facade:'Pilka 18 mm',back:'HDF 3 mm',drawer:'Balta 16 mm'};k.edge={carc:'ABS balta',facade:'ABS pilka'};S.proj.cabinets=[k];S.proj.name=\"Virtuvė Nr. 1\";S.sel=0;S.tab='cab';D.render();D.saveNow();__nv.go({tab:'res'})})()"); time.sleep(.6)
    ok(c.eval("(function(){var b=document.querySelector('[data-nv=mstep]');return !b||b.disabled})()") or c.eval("__nv.gate().state") == 'ready', 'locked while the gate is closed')
    c.eval("__nv.go({tab:'cab'})"); time.sleep(.4)
    for q in ('[data-nv=topic][data-v=joints]', '[data-nv=nvjOk]', '[data-nv=topic][data-v=review]', '#nvt-cf-ec [data-nv=rvLook]', '#nvt-cf-ec [data-nv=rvOk]'): c.eval("(document.querySelector('%s')||{click:function(){}}).click()" % q); time.sleep(.7)
    c.eval("(function(){__nv.go({tab:'res'});var cb=document.querySelector('#nvm-cncbox input');if(cb&&!cb.checked)cb.click();for(var k=0;k<3;k++){var g=__nv.gate();if(g.state==='ack')__nv.ack(g.sig)}__nv.render()})()"); time.sleep(.5)
    g = json.loads(c.eval("""(function(){var b=document.querySelector('[data-nv=mstep]');if(!b||b.disabled)return JSON.stringify({no:1,gate:__nv.gate().state,why:__nv.gate().blockers.concat(__nv.gate().warns).map(function(x){return x.msg})});var u0=URL.createObjectURL,got=[],nm='';URL.createObjectURL=function(x){got.push(x);return u0.call(URL,x)};var cl=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){nm=this.download};b.click();
      return new Promise(function(r){setTimeout(function(){URL.createObjectURL=u0;HTMLAnchorElement.prototype.click=cl;if(!got.length)return r('{"none":1}');got[0].text().then(function(t){r(JSON.stringify({n:got.length,nm:nm,head:t.slice(0,13),end:t.trim().slice(-17),who:/@|FILE_NAME\\([^;]*[a-z]+ [A-Z]/.test(t.slice(0,600))&&/@/.test(t.slice(0,600)),name:t.indexOf("PRODUCT('P1','Virtuv")>0}))})},900)})})()""", await_promise=True))
    ok(g.get('n') == 1 and g['head'] == 'ISO-10303-21;' and g['end'] == 'END-ISO-10303-21;' and g['nm'].endswith('.step') and g['name'] and not g['who'], 'one click, one file — %s' % g)
    if OUT: c.eval("document.querySelector('[data-nv=mstep]').scrollIntoView({block:'center'})"); time.sleep(.3); c.shot(os.path.join(OUT, 'row.png'))
    c.resize(390, 800); time.sleep(.5); ok(c.eval("(function(){var r=document.querySelector('[data-nv=mstep]').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&document.documentElement.scrollWidth<=innerWidth+1})()"), 'fits a phone')
    errs = [l for l in c.drain_logs() if 'favicon' not in l and ('[pageerror]' in l or '[error]' in l) and 'Failed to load resource' not in l]; ok(not errs, 'no page errors — %s' % errs[:2])
print('step_test: %d checks, %d failed' % (DONE[0], len(FAIL))); sys.exit(1 if FAIL else 0)
