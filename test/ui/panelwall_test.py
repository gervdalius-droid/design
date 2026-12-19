#!/usr/bin/env python3
"""Skydų siena (src/ui/76-panelwall.js, engine panelWall() in hand_patches.py) in the page: the picker makes a panel wall, its
topic changes the grid and adds cut-outs, the panels follow; every panel is hand work — no CNC file.
    python3 test/ui/panelwall_test.py [URL]        default http://127.0.0.1:8765/index.html"""
import sys, os, json, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from cdp import Chrome
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8765/index.html'
DONE, FAIL = [0], []
def ok(cond, what):
    DONE[0] += 1
    if not cond: FAIL.append(what); print('  FAIL  ' + what)
INFO = "JSON.stringify((function(){var r=__nv.S._info[0].r;return {n:r.panels.length,sz:r.panels.map(function(p){return Math.round(p.L)+'x'+Math.round(p.W)}),noCnc:r.panels.every(function(p){return p.noCnc}),hw:r.hardware.map(function(h){return h.item+' '+h.qty}),files:__nv.build().files.length}})())"
with Chrome(1400, 900) as c:
    c.goto(URL, wait=1.5); c.eval("localStorage.clear()"); c.goto(URL, wait=2)
    c.type("#np-name", "SKYDAI", commit=False); c.key("Enter")
    c.wait("window.__nv && __nv.S.proj && !__nv.S.home"); time.sleep(.4)
    i = c.eval("__dbk.PRESETS.map(function(p){return p.k}).indexOf('pPanelWall')")
    ok(i >= 0, 'the picker has Skydų siena')
    c.eval("(function(){var D=window.__dbk,k=D.fromPreset(D.PRESETS[%d]);__nv.S.proj.cabinets=[k];__nv.S.sel=0;__nv.S.picking=false;__nv.S.tab='cab';__nv.NV.topic='bx-pwall';D.render();})()" % i); time.sleep(.6)
    ok(c.eval("!!document.getElementById('f-c-panelWall-colsTxt')"), 'the Skydų siena topic is open')
    r = json.loads(c.eval(INFO))
    ok(r['n'] == 6 and r['noCnc'] and r['files'] == 0, '3 × 2 panels, all hand work, no CNC files — %s' % r)
    ok(any(h.startswith('Rankinis darbas: skydai klijuojami ant sienos 6') for h in r['hw']), 'glued-to-wall row — %s' % r['hw'])
    c.type("#f-c-panelWall-colsTxt", "800, 800, 760"); time.sleep(.6)
    c.type("#f-c-panelWall-rowsTxt", "1"); time.sleep(.6)
    r = json.loads(c.eval(INFO))
    ok(r['n'] == 3 and sorted(r['sz']) == ['1200x760', '1200x800', '1200x800'] or r['n'] == 3 and sorted(r['sz']) == ['760x1200', '800x1200', '800x1200'], 'columns by size, one row — %s' % r['sz'])
    c.eval("document.getElementById('f-c-panelWall-mitre-L').click()"); time.sleep(.6)
    c.eval("document.querySelector('[data-nvpw=add]').click()"); time.sleep(.6)
    r = json.loads(c.eval(INFO))
    ok(any('45° nuožula pjūklu (skydų briaunos) 1' in h for h in r['hw']), 'left mitre row — %s' % r['hw'])
    ok(any('išpjova — rozetė 70×70' in h for h in r['hw']), 'cut-out row — %s' % r['hw'])
    ok(c.eval("__nv.cur().box.model.items[0].ops.length") == 1 and r['files'] == 0, 'the cut-out is drawn on the first panel, still no CNC file')
    ok(c.eval("!document.querySelector('[data-nv=nvtbox3d]') && __nv.NVTOPICS.every(function(t){return t.key!=='bx-dims'||!t.applies(__nv.cur())})"), 'Dydis is hidden for a panel wall')
    c.eval("(function(){var k=__nv.cur();k.mat.carc='Faneruotas MDF ąžuolas';k.edge.carc='Faneruota briauna';__dbk.render();})()"); time.sleep(.8)
    m = json.loads(c.eval("JSON.stringify([__nv.cur().mat,__nv.cur().edge])"))
    ok(m[0]['facade'] == m[0]['carc'] == 'Faneruotas MDF ąžuolas' and m[1]['facade'] == 'Faneruota briauna', 'one material: carcass and front follow each other — %s' % m)
    errs = [l for l in c.drain_logs() if 'favicon' not in l and ('[pageerror]' in l or '[error]' in l)]
    ok(not errs, 'no page errors — %s' % errs[:2])
print('panelwall_test: %d checks, %d failed' % (DONE[0], len(FAIL)))
sys.exit(1 if FAIL else 0)
