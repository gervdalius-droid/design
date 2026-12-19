#!/usr/bin/env python3
"""Rankiniai darbai (hand_patches.py, docs/HAND.md) in the page: the Priedai topic adds, edits and removes hand jobs; they reach
the hardware list and the part note; the wooden L handle is offered under Rankenos and gives 20 mm gaps; glass fronts get no
program; nothing new reaches the CNC files.
    python3 test/ui/hand_test.py [URL]        default http://127.0.0.1:8765/index.html"""
import sys, os, json, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from cdp import Chrome
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8765/index.html'
DONE, FAIL = [0], []
def ok(cond, what):
    DONE[0] += 1
    if not cond: FAIL.append(what); print('  FAIL  ' + what)
with Chrome(1400, 900) as c:
    c.goto(URL, wait=1.5); c.eval("localStorage.clear()"); c.goto(URL, wait=2)
    c.type("#np-name", "RANKINIAI", commit=False); c.key("Enter")
    c.wait("window.__nv && __nv.S.proj && !__nv.S.home"); time.sleep(.4)
    c.eval("(function(){var D=window.__dbk,k=D.fromPreset(D.PRESETS[0]);__nv.S.proj.cabinets=[k];__nv.S.sel=0;__nv.S.picking=false;__nv.S.tab='cab';__nv.NV.topic='addons';D.render();})()"); time.sleep(.5)
    ok(c.eval("!!document.querySelector('[data-nvhand=add]')"), 'Priedai has a hand-work block with an add button')
    c.eval("document.querySelector('[data-nvhand=add]').click()"); time.sleep(.4)
    ok(c.eval("!!document.getElementById('f-c-hand-0-what')"), 'a new hand job row appears')
    c.type("#f-c-hand-0-what", "Išpjova rozetei Ø68"); time.sleep(.3)
    c.type("#f-c-hand-0-part", "KAIRE"); time.sleep(.5)
    r = json.loads(c.eval("JSON.stringify((function(){var r=__nv.S._info[0].r;return {hw:r.hardware.map(function(h){return h.item}),notes:r.panels.filter(function(p){return /RANKINIS DARBAS/.test(p.note)}).length}})())"))
    ok('Rankinis darbas: Išpjova rozetei Ø68' in r['hw'], 'the job is in the hardware list — %s' % r['hw'][-3:])
    ok(r['notes'] >= 1, 'the left side carries the note')
    files0 = c.eval("__nv.build().files.length"); names0 = set(json.loads(c.eval("JSON.stringify(__nv.build().files.map(function(f){return f.name}))")))
    c.eval("document.querySelector('[data-nvhand=rm]').click()"); time.sleep(.4)
    ok(c.eval("!__nv.cur().hand && !document.getElementById('f-c-hand-0-what')"), 'removing the last job clears c.hand')
    ok(c.eval("__nv.build().files.length") == files0, 'a hand job adds no CNC file')
    # the wooden L handle in the Rankenos topic
    c.eval("__nv.NV.topic='grip';__dbk.render()"); time.sleep(.4)
    ok(c.eval("!!document.querySelector('[data-bind=\"c.grip.type\"][data-v=\"wood\"]')"), 'Rankenos offers the wooden L profile')
    c.eval("document.querySelector('[data-bind=\"c.grip.type\"][data-v=\"wood\"]').click()"); time.sleep(.5)
    g = json.loads(c.eval("JSON.stringify((function(){var r=__nv.S._info[0].r;return {t:__nv.cur().grip.type,mid:r.fgaps&&r.fgaps.mid,rows:r.hardware.filter(function(h){return /masyvo L rankena/.test(h.item)}).length,vis:(r.visual.grips||[]).filter(function(q){return q.wood}).length,list:document.querySelector('.nvt-grip .nvg-list')?document.querySelector('.nvt-grip .nvg-list').textContent:''}})())"))
    ok(g['t'] == 'wood' and g['mid'] == 20, 'wood handle chosen, 20 mm between fronts — %s' % g)
    ok(g['rows'] >= 1 and g['vis'] >= 1 and 'masyvo L rankena' in g['list'], 'handle rows, 3-D profiles and the topic list — %s' % g)
    names = lambda: set(json.loads(c.eval("JSON.stringify(__nv.build().files.map(function(f){return f.name}))")))
    # (lower fronts may pick a lower drawer box with a steel back — fewer files is fine, a new one is not)
    ok(names() <= names0, 'the wooden handle adds no CNC file — %s' % sorted(names() - names0))
    # a mirror front
    c.eval("(function(){var k=__nv.cur();k.mat=k.mat||{};k.mat.facade='VEIDRODIS tonuotas 4 mm';__dbk.render();})()"); time.sleep(.5)
    m = json.loads(c.eval("JSON.stringify((function(){var r=__nv.S._info[0].r;return {fr:r.panels.filter(function(p){return p.role==='FASADAS'||p.role==='DURYS'}).map(function(p){return [!!p.noCnc, window.DBEngine.programs(p).files.length]}),ord:r.hardware.filter(function(h){return /^Užsakyti:/.test(h.item)}).length}})())"))
    ok(m['fr'] and all(f[0] and f[1] == 0 for f in m['fr']) and m['ord'] >= 1, 'mirror fronts: no program, an order row — %s' % m)
    errs = [l for l in c.drain_logs() if 'favicon' not in l and ('[pageerror]' in l or '[error]' in l)]
    ok(not errs, 'no page errors — %s' % errs[:2])
print('hand_test: %d checks, %d failed' % (DONE[0], len(FAIL)))
sys.exit(1 if FAIL else 0)
