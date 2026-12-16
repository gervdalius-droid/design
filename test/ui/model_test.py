# model_test.py — the free model (74-model.js, docs/MODEL.md) in the real page, with the mouse: boards put in by clicking in 3-D
# (they fill the place up to the nearest boards and are tied to them), the shelf's arrow dragged up (it keeps its link to the
# bottom), W changed (the tied boards follow), a shape step and a formula typed. Needs tools/serve.py; three.js from the CDN,
# or from THREE_DIR (a local node_modules/three/) when the CDN cannot be reached.
import json, sys, os
from playwright.sync_api import sync_playwright
TH=os.environ.get('THREE_DIR', '')
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'scratch', 'model') + '/'
os.makedirs(OUT, exist_ok=True)
ok=[0]; bad=[]
def chk(c, m):
    if c: ok[0]+=1
    else: bad.append(m); print('FAIL', m)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1500,'height':950}); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append('console: '+m.text) if m.type=='error' and 'ERR_' not in m.text and 'Failed to load' not in m.text else None)
    if TH: pg.route('**/cdn.jsdelivr.net/npm/three@*/**', lambda route: route.fulfill(path=os.path.join(TH, route.request.url.split('/three@')[1].split('/',1)[1])))
    pg.goto('http://127.0.0.1:8765/index.html'); pg.wait_for_timeout(2500)
    pg.evaluate("""() => { var D=window.__dbk; D.newProject('MODEL'); var i=D.PRESETS.findIndex(function(x){return x.model}); var a=D.fromPreset(D.PRESETS[i]);
      a.mat=Object.assign(a.mat||{}, {carc:'Balta 18', facade:'Ąžuolas'}); a.edge=Object.assign(a.edge||{}, {carc:'ABS 0.8'});
      D.S.proj.cabinets=[D.normCab(a)]; D.S.sel=0; D.S.picking=false; D.render(); }""")
    pg.wait_for_timeout(2000)
    pg.evaluate("() => document.querySelectorAll('.wa-scrim').forEach(function(e){e.remove()})")
    pg.evaluate("() => { var b=document.querySelector('[data-nv=topic][data-v=bx-model]'); if (b) b.click(); }"); pg.wait_for_timeout(800)
    chk(pg.evaluate("() => !!document.querySelector('.md-bar')"), 'tool bar shown')
    pg.screenshot(path=OUT+'0_empty.png')
    # screen point of a cabinet point
    pg.evaluate("() => { window.__scr = __nv.mdScreen; }")
    def click3(x,y,z):
        sx,sy=pg.evaluate("a => __scr(a[0],a[1],a[2])",[x,y,z])
        pg.mouse.move(sx,sy); pg.wait_for_timeout(150); pg.mouse.move(sx+1,sy); pg.wait_for_timeout(150)
        pg.mouse.down(); pg.mouse.up(); pg.wait_for_timeout(700)
    items=lambda: pg.evaluate("() => JSON.stringify(window.__dbk.S.proj.cabinets[0].box.model.items.map(function(i){return [i.id,i.role,i.ax,i.at,i.a]}))")
    def tool(k): pg.evaluate("k => document.querySelector('.md-bar [data-v='+k+']').click()", k); pg.wait_for_timeout(400)
    tool('vx'); click3(20, 0, 450); click3(780, 0, 450)
    tool('h'); click3(400, 0, 5); click3(400, 0, 895); click3(400, 0, 420)
    tool('vy'); click3(400, 499, 450)
    print(items())
    its=json.loads(items())
    chk(len(its)==6, '6 boards put in (%d)'%len(its))
    roles=[i[1] for i in its]; chk(roles[:5]==['side','side','bottom','top','shelf'], 'roles '+str(roles))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
    pg.screenshot(path=OUT+'1_boards.png')
    r=pg.evaluate("() => { var r=window.__dbk.S._info[0].r; return { n:r.panels.length, j:r.joints.length, w:r.warnings } }")
    print(r)
    chk(r['j']>=6, 'joints made (%d)'%r['j'])
    # select the shelf by clicking it, then drag its upward arrow
    click3(400, 0, 419)   # Rinktis (after Esc): a click on the shelf's front edge selects it
    chk(pg.evaluate("() => __nv.NV.md.sel") == 'P5', 'a click selects the shelf (%s)' % pg.evaluate("() => __nv.NV.md.sel"))
    chk(pg.evaluate("() => !!document.querySelector('#md-P5-a-z0')"), 'the shelf\'s fields shown')
    pg.screenshot(path=OUT+'2_sel.png')
    e0=pg.evaluate("() => __nv.mdExt('P5')")
    sx,sy=pg.evaluate("e => __scr((e[0][0]+e[0][1])/2, (e[1][0]+e[1][1])/2, e[2][1] + 30)", e0)
    pg.mouse.move(sx,sy); pg.wait_for_timeout(200); pg.mouse.down(); 
    for k in range(1,11): pg.mouse.move(sx, sy-6*k); pg.wait_for_timeout(40)
    pg.mouse.up(); pg.wait_for_timeout(900)
    it=pg.evaluate("() => JSON.stringify(__nv.mdItem('P5'))"); print('after drag', it)
    e1=pg.evaluate("() => __nv.mdExt('P5')"); chk(e1[2][0] > e0[2][0] + 10, 'shelf moved up %s → %s' % (e0[2][0], e1[2][0]))
    chk('P3.z1' in it, 'shelf still tied to the bottom')
    # width change: everything follows
    pg.evaluate("() => { __nv.cur().W = 1000; __nv.save(); __nv.render(); }"); pg.wait_for_timeout(900)
    e2=pg.evaluate("() => [__nv.mdExt('P2'), __nv.mdExt('P5')]"); print('W=1000', e2)
    chk(abs(e2[0][0][1]-1000)<0.01 and abs(e2[1][0][1]-982)<0.01, 'right side and shelf follow W')
    # a shape step and a formula
    pg.evaluate("() => { __nv.NV.md.sel='P1'; __nv.render(); }"); pg.wait_for_timeout(500)
    pg.evaluate("() => document.querySelector('[data-nv=mdOpAdd][data-v=notch]').click()"); pg.wait_for_timeout(700)
    pg.evaluate("() => { var it=__nv.mdItem('P1'); it.ops[0].c='00'; it.ops[0].a='60'; it.ops[0].b='100'; __nv.save(); __nv.render(); }"); pg.wait_for_timeout(800)
    sh=pg.evaluate("() => { var p=window.__dbk.S._info[0].r.panels.filter(function(q){return q.mid==='P1'})[0]; return [!!p.outline, (p.paths||[]).length]; }")
    chk(sh[0] and sh[1]>0, 'notch: outline and router path %s' % sh)
    pg.screenshot(path=OUT+'3_shape.png')
    f=pg.locator('#md-P1-a-y1'); f.fill('D - 50'); f.press('Tab'); pg.wait_for_timeout(800)
    chk(abs(pg.evaluate("() => __nv.mdExt('P1')[1][1]") - 450) < 0.01, 'formula D - 50 read')
    pg.evaluate("() => { __nv.NV.md.sel=null; __nv.render(); }"); pg.wait_for_timeout(600)
    pg.screenshot(path=OUT+'4_list.png')
    n0=len(json.loads(items())); tool('h'); click3(400, 0, 700); n1=len(json.loads(items()))
    pg.keyboard.press('Escape'); pg.mouse.click(5, 5); pg.wait_for_timeout(300); pg.keyboard.press('Control+z'); pg.wait_for_timeout(900); n2=len(json.loads(items()))
    chk(n1==n0+1 and n2==n0, 'a board added, Ctrl+Z takes it back (%d → %d → %d)' % (n0, n1, n2))
    pg.keyboard.press('3'); pg.wait_for_timeout(300); chk(pg.evaluate("() => __nv.NV.md.tool") == 'vx', 'key 3 → the side tool')
    print('ERR', errs[:6]); chk(not errs, 'no page errors')
    b.close()
print('model_test: %d ok, %d failed' % (ok[0], len(bad)))
sys.exit(1 if bad else 0)
