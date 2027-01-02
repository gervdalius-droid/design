#!/usr/bin/env python3
"""The plain assembly drawings (src/lib/asmdraw.js, 60-make.js): the third set in Brėžiniai. Every part is on exactly one sheet, no
sheet fails, a material's photo is on the boards with a grain arrow (also when the photo's grain lies sideways), a sheet carries its
own pictures, the PDF is A4, and the other two sets and the ZIP stay as they were.
    python3 test/ui/simple_test.py [URL]        default http://127.0.0.1:8765/index.html"""
import sys, os, json, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from cdp import Chrome
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8765/index.html'
DONE, FAIL = [0], []
def ok(cond, what):
    DONE[0] += 1
    if not cond: FAIL.append(what); print('  FAIL  ' + what)
PHOTO = """function(side){var c=document.createElement('canvas');c.width=side?600:300;c.height=side?300:600;var g=c.getContext('2d');for(var i=0;i<300;i++){var v=120+Math.round(50*Math.sin(i/4)+25*Math.sin(i/1.7));g.fillStyle='rgb('+(v+40)+','+v+','+(v-40)+')';side?g.fillRect(0,i,600,1):g.fillRect(i,0,1,600);}return c.toDataURL('image/png');}"""
with Chrome(1400, 900) as c:
    c.goto(URL, wait=1.5); c.eval("localStorage.clear()"); c.goto(URL, wait=2)
    c.type("#np-name", "PAPRASTI", commit=False); c.key("Enter")
    c.wait("window.__nv && __nv.S.proj && !__nv.S.home"); time.sleep(.4)
    n = c.eval("window.__dbk.PRESETS.length"); bad = []; tested = 0
    for i in range(n):   # every ready-made cabinet, alone
        r = json.loads(c.eval("""JSON.stringify((function(){try{var D=__dbk,S=__nv.S;S.proj.cabinets=[D.fromPreset(D.PRESETS[%d])];S.sel=0;S.picking=false;S.tab='cab';D.render();
          var inf=S._info,has=inf[0]&&inf[0].r&&(inf[0].r.panels||[]).length;if(!has)return {skip:1};var l=__nv.simpleSheets(),W=WorkshopSheets,k=W.check(l,inf);var tx=function(x){return x.svg.replace(/base64,[A-Za-z0-9+\\/=]+/g,'')};   /* a picture's data can hold any letters, NaN too */
          return {n:l.length,parts:k.parts,miss:k.missing,twice:k.twice,err:l.filter(function(x){return x.error||/>Error:/.test(tx(x))||/NaN|undefined/.test(tx(x))}).map(function(x){return x.title})}}catch(e){return {ex:String(e.stack||e)}}})())""" % i))
        if r.get('skip'): continue
        tested += 1
        if r.get('ex') or r['miss'] or r['twice'] or r['err']: bad.append((i, r))
    ok(tested >= 5 and not bad, '%d ready-made cabinets drawn, every part once — %s' % (tested, bad[:3]))
    for side in (0, 1):   # a photo with an upright grain, then the same photo lying on its side
        c.eval("(function(){var D=__dbk,S=__nv.S;var k=D.fromPreset(D.PRESETS[0]);k.mat=Object.assign({},k.mat,{carc:'Testas A',facade:'Testas B',back:'Testas A'});S.proj.cabinets=[k];S.sel=0;S.tab='cab';D.render();var P=(%s)(%d);S.proj.look={};S._info[0].r.panels.forEach(function(p){S.proj.look[p.mat]={tex:P,mm:600}});S.drwOnly='all';S.drwSet='simple';S.tab='drw';D.render();})()" % (PHOTO, side))
        c.wait("document.querySelectorAll('.drwcard').length && /href=\"#mat/.test(__nv.simpleSheets()[0].svg)", timeout=15)
        r = json.loads(c.eval("JSON.stringify((function(){var l=__nv.simpleSheets(),x=l[l.length-1].svg;return {own:l.every(function(s){return !/href=\"#mat/.test(s.svg)||/<image id=\"mat/.test(s.svg)}),arrow:/arrow = grain|rodyklė – rašto/.test(x),cards:document.querySelectorAll('.drwcard').length,n:l.length,ext:/(href|src)=\"http/.test(x)}})())"))
        ok(r['own'] and r['cards'] == r['n'] and not r['ext'], 'sheets carry their own pictures — %s' % r)
        ok(r['arrow'], 'grain arrow with a photo %s' % ('lying on its side' if side else 'standing'))
    c.wait("Array.prototype.every.call(document.querySelectorAll('.drwthumb img'),function(i){return !i.complete||i.naturalWidth>0})", timeout=10)
    ok(c.eval("!document.querySelector('[data-act=drwpaper]')"), 'no paper choice for the plain set (always A4)')
    p = json.loads(c.eval("__nv.simplePdf().then(function(u){var s='';for(var i=0;i<u.length;i+=9000)s+=String.fromCharCode.apply(null,u.subarray(i,i+9000));return JSON.stringify({head:s.slice(0,5),pages:(s.match(/\\/Type \\/Page /g)||[]).length,box:(s.match(/MediaBox \\[[^\\]]*\\]/)||[''])[0],kb:Math.round(u.length/1024),n:__nv.simpleSheets().length})})", await_promise=True))
    ok(p['head'] == '%PDF-' and p['pages'] == p['n'] and '841.89 595.28' in p['box'] and p['kb'] < 3000 * p['n'], 'A4 PDF, one page a sheet — %s' % p)
    for v, sel in (('asm', 2), ('parts', 2), ('simple', 0)):
        c.eval("document.querySelector('[data-nv=drwset][data-v=%s]').click()" % v); time.sleep(.6)
        ok(c.eval("__nv.S.drwSet") == v and c.eval("document.querySelectorAll('[data-act=drwpaper]').length") == sel and c.eval("document.querySelectorAll('.drwcard').length") > 0, 'the set %s opens' % v)
    c.eval("document.querySelector('.drwthumb').click()"); time.sleep(.4)
    ok(c.eval("!!document.querySelector('.drwbig svg image')"), 'the big view shows the photo')
    # the ZIP and ShopFlow get this set: A4, every part, each sheet's boards and numbers named for the assembly station, light photos
    z = json.loads(c.eval("""(function(){var pj=__nv.build();return __dbk.zipAll(pj).then(function(u){var s='';for(var i=0;i<u.length;i+=9000)s+=String.fromCharCode.apply(null,u.subarray(i,i+9000));
      return JSON.stringify({a4:s.indexOf('841.89 595.28')>0,a3:s.indexOf('1190.55 841.89')>0,name:/_brezinai\.pdf/.test(s),pages:(s.match(/\/Type \/Page /g)||[]).length,n:__nv.simpleSheets().length})})})()""", await_promise=True))
    ok(z['name'] and z['a4'] and not z['a3'] and z['pages'] == z['n'], 'the ZIP has the plain set as A4 — %s' % z)
    h = json.loads(c.eval("""__nv.handoffSheets().then(function(l){var P=__nv.S._info[0].r.panels.map(function(p){return p.name}),d=new DOMParser(),miss=[],cab=l.filter(function(x){return x.cab===0})[0],doc=d.parseFromString(cab.svg,'image/svg+xml'),has=function(n,q){return Array.prototype.some.call(doc.querySelectorAll(q),function(e){return (e.getAttribute('data-ps')||e.getAttribute('data-p')).split('|').indexOf(n)>=0})};
      P.forEach(function(n){if(!has(n,'[data-p]')||!has(n,'g.ps-bl[data-ps]')||!has(n,'g:not(.ps-bl)[data-ps]'))miss.push(n)});
      return JSON.stringify({n:l.length,parts:cab.parts.length,panels:P.length,miss:miss,photoIn:!!doc.querySelector('[data-p] use'),bad:!!doc.querySelector('parsererror'),kb:Math.round(l.reduce(function(a,x){return a+x.svg.length},0)/1024),full:Math.round(__nv.simpleSheets().reduce(function(a,x){return a+x.svg.length},0)/1024),img:/<image id=/.test(cab.svg)})})""", await_promise=True))
    ok(h['n'] >= 1 and h['parts'] == h['panels'] and not h['miss'] and not h['bad'] and not h['photoIn'], 'ShopFlow: every part named on its board, number and line — %s' % h)
    ok(h['img'] and h['kb'] < h['full'], 'ShopFlow: light photos — %s' % h)
    # Gamyba's own "Brėžiniai" PDF: the same set
    c.eval("""(function(){var S=__nv.S;S.proj.cabinets.forEach(function(k){k.mat.carc='Balta 18 mm';k.mat.facade='Pilka 18 mm';k.mat.back='HDF 3 mm';k.mat.drawer='Balta 16 mm';k.edge.carc='ABS balta';k.edge.facade='ABS pilka';});__dbk.saveNow();__nv.go({tab:'cab'})})()"""); time.sleep(.6)
    for q in ('[data-nv=topic][data-v=joints]', '[data-nv=nvjOk]', '[data-nv=topic][data-v=review]', '#nvt-cf-ec [data-nv=rvLook]', '#nvt-cf-ec [data-nv=rvOk]'): c.eval("document.querySelector('%s').click()" % q); time.sleep(.8)
    g = json.loads(c.eval("""(function(){__nv.go({tab:'res'});var cb=document.querySelector('#nvm-cncbox input');if(cb&&!cb.checked)cb.click();for(var k0=0;k0<3;k0++){var g0=__nv.gate();if(g0.state==='ack')__nv.ack(g0.sig);}var u0=URL.createObjectURL,got=[];URL.createObjectURL=function(b){got.push(b);return u0.call(URL,b)};var cl=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){};if(__nv.A.mpdf()===undefined||__nv.gate().state!=='ready')return Promise.resolve(JSON.stringify({gate:__nv.gate().state,why:__nv.gate().blockers.concat(__nv.gate().warns).map(function(x){return x.msg}),sig:[__nv.gate().sig,g0.sig,__nv.gate().acked]}));
      return new Promise(function(r){var n=0,t=setInterval(function(){var b=got.filter(function(x){return /pdf/.test(x.type)||x.size>5000})[0];if(b||++n>150){clearInterval(t);URL.createObjectURL=u0;HTMLAnchorElement.prototype.click=cl;if(!b)return r('{}');b.arrayBuffer().then(function(a){var v=new Uint8Array(a),s='';for(var i=0;i<v.length;i+=9000)s+=String.fromCharCode.apply(null,v.subarray(i,i+9000));r(JSON.stringify({a4:s.indexOf('841.89 595.28')>0,a3:s.indexOf('1190.55 841.89')>0,pages:(s.match(/\/Type \/Page /g)||[]).length,n:__nv.simpleSheets().length}))})}},100)})})()""", await_promise=True))
    ok(g.get('a4') and not g.get('a3') and g['pages'] == g['n'], "Gamyba's drawings PDF is the plain A4 set — %s" % g)
    # a sheet that fails: the A3 set is used, so there are always drawings
    f = json.loads(c.eval("(function(){var o=DBAsm.sheets;DBAsm.sheets=function(){throw new Error('x')};__nv.S.proj.name='KITAS';return __nv.handoffSheets().then(function(l){DBAsm.sheets=o;__nv.S.proj.name='PAPRASTI';return JSON.stringify({n:l.length,old:l.length>0&&l[0].svg.indexOf('viewBox=\"0 0 420 297\"')>0})})})()", await_promise=True))
    ok(f['n'] >= 1 and f['old'], 'a failing sheet: the A3 drawings go instead — %s' % f)
    errs = [l for l in c.drain_logs() if 'favicon' not in l and ('[pageerror]' in l or '[error]' in l) and 'Failed to load resource' not in l]
    ok(not errs, 'no page errors — %s' % errs[:2])
print('simple_test: %d checks, %d failed' % (DONE[0], len(FAIL)))
sys.exit(1 if FAIL else 0)
