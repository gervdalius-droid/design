#!/usr/bin/env python3
"""Saving, the harder cases (docs/SAVING.md; file_test.py has the everyday ones): what an independent review found broken, each
as it was reproduced, and what must happen instead.

 1. a newer save from elsewhere (the cloud's pull, another tab) is not an unsaved change: an untouched screen takes it, and Save
    or the question's default never writes an older copy over it; a screen with changes saves, and the other save is kept as a
    version
 2. cancelling "create a project" does not, later, write the materials into another project
 3. "Neišsaugoti" on a project not in the list says it is thrown away (it is)
 4. the same project in two tabs: one tab's Save does not take the other's unsaved changes away; a reload brings each tab its own
 5. a version restored into a project that is not open shows (its kept unsaved changes become a version)
 6. undo: a restore is one step (Undo goes back to what was there, Redo to the version); "Neišsaugoti" leaves nothing to undo
    into; File → Import asks only once a file is chosen
 7. the held-back command still runs when the start screen was drawn again meanwhile
 8. nothing behind the question acts on a key (Ctrl+Z)
 9. view only (someone else edits it): a change has its dot, leaving asks, "Neišsaugoti" keeps it as a version
10. Save as while viewing: the open project's own name counts as taken; while the lock is checked: nothing is "saved"
11. the question's words for a saved project whose name was cleared; Save as keeps the undo steps
12. the browser storage full: Save says so, the unsaved changes stay kept, nothing is told to the offer app
13. Back to another project with unsaved changes: answered, Back and Forward go on as in a browser; cancelled, the browser is
    back on the project's own step; Back or Forward with the question open: it goes, the browser goes where it was sent
14. what a second review found: undo to the opened version after another save, a reload, a project deleted elsewhere, view
    only, a new project's undo, a full storage, a bad import, a card's copy, the versions window, older data, a taken name,
    the menu on Back, a project with no name, the cloud failing, a look's undo, the changes not saved in the versions window,
    another page in the same tab, Save as reached from the question
15. what a third review found: a number typed then Save then the field left, ↶ while typing, a duplicated tab, a new tab, the
    start screen over a reload, Forward with the question, names another project has, a project saved without a name, Save
    as with the storage full, other keyboard layouts and the Open list's keys, an empty project not saved, long names
"""
import os, sys, time, json, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from cdp import Chrome, WS

URL = 'http://127.0.0.1:8765/index.html'
BLANK = URL.rsplit('/', 1)[0] + '/tools/blank.html'
FAILS = []
N = [0]


def ok(c, msg):
    N[0] += 1
    if not c:
        FAILS.append(msg); print('  FAIL ', msg)


def js(c, expr):
    v = c.eval(expr)
    if isinstance(v, dict) and '__error' in v:
        raise RuntimeError(expr[:120] + ' -> ' + str(v['__error'])[:400])
    return v


def ctrl(c, k, shift=False):
    p = {"key": k.upper() if shift else k, "code": "Key" + k.upper(), "windowsVirtualKeyCode": ord(k.upper()), "modifiers": 2 | (8 if shift else 0)}
    c.cmd("Input.dispatchKeyEvent", dict(p, type="rawKeyDown")); c.cmd("Input.dispatchKeyEvent", dict(p, type="keyUp"))
    time.sleep(0.4)


def dirty(c): return js(c, "__nv.file.dirty()")
def dot(c): return js(c, "(function(){var d=document.getElementById('nvf-dot');return !!d&&d.classList.contains('on')})()")
def rec(c, pid): return js(c, "__dbk.lib().filter(function(r){return r.id===%s})[0]||null" % json.dumps(pid))
def savedW(c, pid): r = rec(c, pid); return r and r['data']['cabinets'][0]['W']
def layer(c): return js(c, "(document.getElementById('nvf-layer')||{getAttribute:function(){return ''}}).getAttribute('data-k')||''")
def toast(c): return js(c, "(document.getElementById('toast')||{}).textContent||''")
def W(c): return js(c, "__nv.S.proj.cabinets[0].W")
def wcW(c, pid): return js(c, "(function(){var v=localStorage.getItem('dbKurejas.wc.'+%s);return v?JSON.parse(v).cabinets[0].W:null})()" % json.dumps(pid))
def card(c, pid): return js(c, "(function(){var b=document.querySelector('.nvh-card .prow-main[data-v=%s]');return b?b.closest('.nvh-card').innerText.replace(/\\s+/g,' '):''})()" % json.dumps(pid))
def versions(c, pid):
    return json.loads(c.eval("__dbk.VER.get(%s).then(function(l){return JSON.stringify(l.map(function(v){return [v.why||'', v.label||'', v.data.cabinets[0].W]}))})" % json.dumps(pid), await_promise=True))
def step(c): return js(c, "(function(){var s=history.state;return s&&s.v?JSON.parse(s.v)[0]:null})()")   # the screen the browser's step says (shared/back.js)
def on_step(c, pid): st = step(c); return bool(st) and st.get('p') == pid
def errors(c):
    return [l for l in c.drain_logs() if ('[pageerror]' in l or '[error]' in l) and 'Failed to load resource' not in l and 'favicon' not in l]


def set_w(c, v):
    js(c, "__nv.S.picking=false, __nv.go({tab:'cab', sel:0}), true"); time.sleep(0.5)
    js(c, "(function(){var b=document.querySelector('[data-nv=topic][data-v=size]');if(b)b.click();return true})()"); time.sleep(0.5)
    c.type('#f-c-W', str(v)); time.sleep(0.6)


def home(c):
    c.click('.nv-top [data-act=home]'); c.wait("__nv.S.home && !!document.querySelector('.nvh')"); time.sleep(0.4)


def fresh(c):
    c.goto(URL, wait=2.0); js(c, "localStorage.clear(), sessionStorage.clear(), true"); c.goto(URL, wait=2.5)
    c.click('[data-act=psample]'); c.wait("!!__nv.S.proj && !__nv.S.home"); time.sleep(1.5)
    js(c, "__nv.S.picking=false, __nv.render(), true"); time.sleep(0.3)
    return js(c, "__nv.S.proj.id")


def add_p2(c):
    js(c, "(function(){var r=__dbk.lib()[0], d=JSON.parse(JSON.stringify(r.data)); d.id='p2'; d.name='ANTRAS'; d.updated=new Date(Date.now()-864e5).toISOString(); __dbk.libSet(__dbk.lib().concat([__dbk.libRec(d)])); return true})()")


def open_p2(c):
    ctrl(c, 'o'); c.click('#nvf-layer .nvf-row[data-v=p2]'); time.sleep(0.6)


class Tab:
    """A second tab in the same Chrome (the same localStorage, its own sessionStorage), driven like Chrome."""
    def __init__(self, chrome):
        self.c = chrome
        self.tid = chrome.cmd("Target.createTarget", {"url": "about:blank"})["targetId"]
        url = None
        for _ in range(40):
            for x in json.load(urllib.request.urlopen("http://127.0.0.1:%d/json/list" % chrome.port, timeout=2)):
                if x.get("id") == self.tid: url = x["webSocketDebuggerUrl"]
            if url: break
            time.sleep(0.2)
        self.ws = WS(url); self.msg_id = 0; self.logs = []
        self.cmd("Page.enable"); self.cmd("Runtime.enable")
        self.cmd("Page.addScriptToEvaluateOnNewDocument", {"source": "try{sessionStorage.setItem('dbKurejas.cloudAsked','1')}catch(e){}"})
        self.cmd("Emulation.setDeviceMetricsOverride", {"width": 1440, "height": 900, "deviceScaleFactor": 1, "mobile": False})
    cmd = Chrome.cmd; goto = Chrome.goto; eval = Chrome.eval; wait = Chrome.wait; rect = Chrome.rect; mouse = Chrome.mouse
    click_at = Chrome.click_at; click = Chrome.click; type = Chrome.type; key = Chrome.key; drain_logs = Chrome.drain_logs
    def close(self):
        try: self.c.cmd("Target.closeTarget", {"targetId": self.tid})
        except Exception: pass


def main():
    # ---- 1. a newer save from elsewhere
    print('1. a newer save from elsewhere')
    with Chrome(width=1440, height=900) as c:
        x = fresh(c); add_p2(c)
        home(c)   # the cloud's pull on the start screen puts a newer save of the open project in the list (W 777)
        js(c, "(function(){var l=__dbk.lib(),r=l.filter(function(q){return q.id===%s})[0],d=JSON.parse(JSON.stringify(r.data));d.cabinets[0].W=777;d.updated=new Date(Date.now()+1000).toISOString();__dbk.libSet([__dbk.libRec(d)].concat(l.filter(function(q){return q.id!==d.id})));return true})()" % json.dumps(x))
        time.sleep(0.6); js(c, "__nv.render(), true"); time.sleep(0.4)
        ok('neišsaugota' not in card(c, x), 'cloud: the open, untouched project\'s card is not "neišsaugota" (%s)' % card(c, x))
        c.click('.nvh-card .prow-main[data-v=%s]' % json.dumps(x)); time.sleep(1.0)
        ok(W(c) == 777 and not dirty(c) and not dot(c), 'cloud: it opens as the newer save, no dot (W %s, dirty %s)' % (W(c), dirty(c)))
        open_p2(c)
        ok(layer(c) == '' and js(c, "__nv.S.proj.id") == 'p2' and savedW(c, x) == 777, 'cloud: another project opens without a question; the newer save stays (%s, %s)' % (layer(c), savedW(c, x)))
        ok(not errors(c), 'cloud: no page errors %s' % errors(c)[:2])
    with Chrome(width=1440, height=900) as c:
        x = fresh(c); add_p2(c)
        b = Tab(c); b.goto(URL, wait=2.5); js(b, "__nv.S.picking=false, __nv.render(), true")
        ok(js(b, "__nv.S.proj.id") == x, 'two tabs: B shows the same project')
        set_w(b, 777); ctrl(b, 's'); time.sleep(1.0)
        ok(savedW(c, x) == 777, 'two tabs: B saved 777')
        ok(W(c) == 777 and not dirty(c) and not dot(c) and not js(c, "document.title").startswith('•'), 'two tabs: A (untouched) follows: W %s, no dot, title %r' % (W(c), js(c, "document.title")))
        open_p2(c)
        ok(layer(c) == '' and savedW(c, x) == 777, 'two tabs: A goes on without a question; 777 stays')
        # A with a change of its own when B saves: A's Save wins, B's save is a version
        c.click('.nv-top [data-act=home]'); time.sleep(0.6); c.click('.nvh-card .prow-main[data-v=%s]' % json.dumps(x)); time.sleep(1.0)
        set_w(c, 650)
        set_w(b, 780); ctrl(b, 's'); time.sleep(1.0)
        ok(W(c) == 650 and dirty(c), 'conflict: A keeps its own change with its dot (W %s, dirty %s)' % (W(c), dirty(c)))
        ctrl(c, 's'); time.sleep(1.2)
        v = versions(c, x)
        ok(savedW(c, x) == 650 and any(q[2] == 780 and 'kitur' in q[0] and q[1] for q in v), 'conflict: A\'s Save is saved, B\'s 780 kept as a named version: %s' % v[:4])
        ok('kitas langas' in toast(c), 'conflict: the message says where the other save is (%s)' % toast(c)[:160])
        ok(not errors(c) and not errors(b), 'two tabs: no page errors')
        b.close()

    # ---- 2. cancelling "create" leaves the materials alone
    print('2. a cancelled create')
    with Chrome(width=1440, height=900) as c:
        x = fresh(c)
        n0 = rec(c, x)['n']
        js(c, "__nv.S.proj.cabinets = [], __dbk.saveNow(), __nv.render(), true"); time.sleep(0.6)
        home(c)
        c.type('#np-name', 'NAUJAS', commit=False); c.click('[data-act=pcreate]'); time.sleep(0.5)
        ok(layer(c) == 'ask', 'create while the open project has unsaved changes: asks')
        c.click('#nvf-layer [data-nvf=cancel]'); time.sleep(0.4)
        c.click('.nvh-card .prow-main[data-v=%s]' % json.dumps(x)); time.sleep(1.2)
        r = rec(c, x)
        ok(r['n'] == n0 and not r['data'].get('nvMats') and dirty(c), 'Atšaukti, then its card: the saved project still has its %d cabinets, nothing written (n %s)' % (n0, r['n']))

    # ---- 3. Neišsaugoti on a project not in the list
    print('3. a project not in the list')
    with Chrome(width=1440, height=900) as c:
        x = fresh(c); add_p2(c); set_w(c, 655)
        js(c, "__dbk.libSet(__dbk.lib().filter(function(r){return r.id!==%s})), __nv.render(), true" % json.dumps(x)); time.sleep(0.5)
        open_p2(c)
        txt = js(c, "document.getElementById('nvf-ask-d').textContent")
        ok(layer(c) == 'ask' and 'išmestas' in txt and 'nedings' not in txt, 'the question says it is thrown away, not that nothing is lost: %r' % txt)

    # ---- 4. the same project in two tabs
    print('4. the same project in two tabs')
    with Chrome(width=1440, height=900) as c:
        x = fresh(c)
        b = Tab(c); b.goto(URL, wait=2.5); js(b, "__nv.S.picking=false, __nv.render(), true")
        set_w(b, 700)
        set_w(c, 650); ctrl(c, 's'); time.sleep(1.2)
        ok(savedW(c, x) == 650 and W(b) == 700 and dirty(b), 'A saved 650; B still has its 700 with its dot')
        ok(wcW(c, x) == 700, 'A\'s Save did not take B\'s kept unsaved changes away (kept: %s)' % wcW(c, x))
        b.goto(BLANK, wait=0.8)
        ok(wcW(c, x) == 700, 'B closed: its 700 is kept (%s)' % wcW(c, x))
        b.goto(URL, wait=2.5)
        ok(js(b, "__nv.S.proj.id") == x and W(b) == 700 and dirty(b), 'B reloaded: its own 700, with its dot (W %s)' % W(b))
        b.close()

    # ---- 5. a version restored into a project that is not open
    print('5. restore into a project that is not open')
    with Chrome(width=1440, height=900) as c:
        x = fresh(c); add_p2(c)
        c.eval("__dbk.VER.snap(__nv.S.proj, 'V600').then(function(){return 1})", await_promise=True)
        set_w(c, 650); ctrl(c, 's'); set_w(c, 630); time.sleep(0.5)
        ok(wcW(c, x) == 630, 'unsaved 630 kept')
        # the tab is closed with the change; a new tab shows p2
        p2 = js(c, "JSON.stringify(__dbk.lib().filter(function(r){return r.id==='p2'})[0].data)")
        c.goto(BLANK, wait=0.8); js(c, "sessionStorage.clear(), localStorage.setItem('dbKurejas.current', %s), true" % json.dumps(p2)); c.goto(URL, wait=2.5)
        home(c)
        ok('neišsaugota' in card(c, x), 'its card says "neišsaugota"')
        c.click('.nvh-dots[data-v=%s]' % json.dumps(x)); time.sleep(0.3); c.click('.nvh-menu [data-act=pver]'); time.sleep(1.5)
        i = js(c, "(function(){var l=document.querySelectorAll('#verdlg [data-vact=restore]');for(var k=0;k<l.length;k++){if(l[k].closest('.verrow').innerText.indexOf('V600')>=0)return +l[k].getAttribute('data-i')}return -1})()")
        c.click('#verdlg [data-vact=restore][data-i="%d"]' % i); time.sleep(0.3); c.click('#verdlg [data-vact=restore][data-i="%d"]' % i); time.sleep(1.5)
        js(c, "__nv.render(), true"); time.sleep(0.4)
        ok(savedW(c, x) == 600 and wcW(c, x) is None and 'neišsaugota' not in card(c, x), 'restored: the list has 600, the kept 630 is gone from the card (wc %s, card %s)' % (wcW(c, x), card(c, x)))
        ok(any(q[2] == 630 and 'neišsaugoti' in q[0] for q in versions(c, x)), 'the unsaved 630 is a version')
        c.click('.nvh-card .prow-main[data-v=%s]' % json.dumps(x)); time.sleep(1.0)
        ok(W(c) == 600 and not dirty(c), 'it opens as the restored version (W %s)' % W(c))

    # ---- 6. undo around a restore, a "Neišsaugoti", an import
    print('6. undo')
    with Chrome(width=1440, height=900) as c:
        x = fresh(c)
        c.eval("__dbk.VER.snap(__nv.S.proj, 'V600').then(function(){return 1})", await_promise=True)
        set_w(c, 650); time.sleep(0.6); set_w(c, 660); time.sleep(0.6)
        c.click('#nvf-file'); c.click('#nvf-layer [data-nvf=ver]'); time.sleep(1.5)
        i = js(c, "(function(){var l=document.querySelectorAll('#verdlg [data-vact=restore]');for(var k=0;k<l.length;k++){if(l[k].closest('.verrow').innerText.indexOf('V600')>=0)return +l[k].getAttribute('data-i')}return -1})()")
        c.click('#verdlg [data-vact=restore][data-i="%d"]' % i); time.sleep(0.3); c.click('#verdlg [data-vact=restore][data-i="%d"]' % i); time.sleep(1.5)
        ok(W(c) == 600, 'restored 600')
        js(c, "document.activeElement && document.activeElement.blur(), true")
        c.click('.nv-top [data-nv=undo]'); time.sleep(0.6); u = W(c)
        c.click('.nv-top [data-nv=redo]'); time.sleep(0.6); r = W(c)
        ok(u == 660 and r == 600, 'Undo: 660 (what was there before the restore), Redo: 600 (got %s, %s)' % (u, r))
        # import: the chooser first; cancelled, nothing changes
        c.cmd("Page.setInterceptFileChooserDialog", {"enabled": True})
        set_w(c, 670)
        c.click('#nvf-file'); c.click('#nvf-layer [data-nvf=import]'); time.sleep(0.5)
        ok(layer(c) == '' and W(c) == 670 and dirty(c), 'Import, the chooser cancelled: no question, nothing changed (W %s)' % W(c))
        # Neišsaugoti: nothing to undo into
        js(c, "(function(){var r=__dbk.lib()[0], d=JSON.parse(JSON.stringify(r.data)); d.id='p2'; d.name='ANTRAS'; d.updated=new Date(Date.now()-864e5).toISOString(); __dbk.libSet(__dbk.lib().concat([__dbk.libRec(d)])); return true})()")
        open_p2(c); c.click('#nvf-layer [data-nvf=drop]'); time.sleep(1.0)
        home(c); c.click('.nvh-card .prow-main[data-v=%s]' % json.dumps(x)); time.sleep(1.0)
        ok(W(c) == 600 and js(c, "!!document.querySelector('.nv-top [data-nv=undo]').disabled"), 'after Neišsaugoti: the saved 600, nothing to undo into')
        ok(not errors(c), 'undo: no page errors %s' % errors(c)[:2])

    # ---- 7. the held-back command after the start screen was drawn again
    print('7. a redrawn start screen')
    with Chrome(width=1440, height=900) as c:
        x = fresh(c); add_p2(c); set_w(c, 650)
        home(c)
        c.click('.nvh-dots[data-v=%s]' % json.dumps(x)); time.sleep(0.4)
        c.click('.nvh-card .prow-main[data-v="p2"]'); time.sleep(0.5)
        ok(layer(c) == 'ask', 'another card with a ⋯ menu open: asks')
        js(c, "__nv.render(), true"); time.sleep(0.3)   # the start screen drawn again (the cloud, the menu closing)
        c.click('#nvf-layer [data-nvf=drop]'); time.sleep(1.0)
        ok(not js(c, "__nv.S.home") and js(c, "__nv.S.proj.id") == 'p2', 'Neišsaugoti: the chosen project opens (home %s, open %s)' % (js(c, "__nv.S.home"), js(c, "__nv.S.proj.id")))

    # ---- 8. nothing behind the question acts on a key
    print('8. keys behind the question')
    with Chrome(width=1440, height=900) as c:
        x = fresh(c); add_p2(c); set_w(c, 650); set_w(c, 660); time.sleep(0.6)
        js(c, "document.activeElement && document.activeElement.blur(), true")
        open_p2(c)
        ctrl(c, 'z'); time.sleep(0.4)
        ok(W(c) == 660 and layer(c) == 'ask', 'Ctrl+Z with the question open: nothing undone (W %s, %s)' % (W(c), layer(c)))
        c.key('Escape'); time.sleep(0.3)
        ok(layer(c) == '' and W(c) == 660, 'Esc closes the question, the change stays')
        ok(js(c, "+getComputedStyle(document.getElementById('toast')||document.body).zIndex||0") > 951 or not js(c, "!!document.getElementById('toast')"), 'a message shows above a dialog\'s shade')

    # ---- 9, 10. view only, Save as
    print('9. view only · 10. Save as')
    with Chrome(width=1440, height=900) as c:
        x = fresh(c); add_p2(c)
        js(c, "__nv.S.ro = {name:'Jonas'}, __nv.render(), true"); time.sleep(0.5)
        set_w(c, 640)
        ok(dirty(c) and dot(c) and js(c, "document.title").startswith('•'), 'view only, changed: the dot and the title say so')
        open_p2(c)
        ok(layer(c) == 'ask' and 'kitas žmogus' in js(c, "document.getElementById('nvf-ask-d').textContent"), 'view only: leaving asks, and says why it can only be saved under another name')
        c.click('#nvf-layer [data-nvf=drop]'); time.sleep(1.2)
        ok(js(c, "__nv.S.proj.id") == 'p2' and savedW(c, x) == 600 and any(q[2] == 640 for q in versions(c, x)), 'view only, Neišsaugoti: p2 opens, the saved 600 stays, 640 is a version')
    with Chrome(width=1440, height=900) as c:
        x = fresh(c)
        js(c, "__nv.S.ro = {name:'Jonas'}, __nv.render(), true"); time.sleep(0.5)
        set_w(c, 640)
        ctrl(c, 's'); time.sleep(0.4)
        ok(layer(c) == 'as', 'view only, Ctrl+S: Save as')
        c.key('Enter'); time.sleep(0.8)
        ok(layer(c) == 'as' and 'jau yra' in js(c, "document.getElementById('nvf-as-err').textContent") and len(js(c, "__dbk.lib()")) == 1, 'the same name: "a project with this name already exists" first')
        c.key('Enter'); time.sleep(1.0)
        ok(len(js(c, "__dbk.lib()")) == 2 and W(c) == 640 and not dirty(c) and js(c, "__nv.S.proj.id") != x, 'pressed again: a new project with the change; the other stays as it was')
    with Chrome(width=1440, height=900) as c:
        x = fresh(c)
        js(c, "__dbk.libSet(__dbk.lib().filter(function(r){return r.id!==%s})), true" % json.dumps(x))
        js(c, "__nv.S.ro = {checking:true}, __nv.render(), true"); time.sleep(0.3)
        FEED = "JSON.stringify((JSON.parse(localStorage.getItem('dbKurejas.offerFeed')||'{}'))[%s]||null)" % json.dumps(x)
        feed0 = js(c, FEED)   # the example was published when it was made
        ctrl(c, 's', shift=True); time.sleep(0.4)
        ok(layer(c) == '' and 'tikrinama' in toast(c), 'while the lock is checked: Save as waits, and says so (%s)' % toast(c)[:80])
        c.key('Enter'); time.sleep(0.6)
        ok(rec(c, x) is None and js(c, FEED) == feed0, 'nothing claimed saved, nothing new told to the offer app')

    # ---- 11. the question's words; Save as keeps the undo steps
    print('11. words · Save as and undo')
    with Chrome(width=1440, height=900) as c:
        x = fresh(c); add_p2(c)
        c.type('#projname', ''); time.sleep(0.4)
        open_p2(c)
        t = js(c, "document.getElementById('nvf-ask-d').textContent")
        ok('PAVYZDYS' in t and 'neišsaugotų pakeitimų' in t, 'a saved project with its name cleared: "unsaved changes in PAVYZDYS" (%s)' % t[:90])
        c.click('#nvf-layer [data-nvf=cancel]'); time.sleep(0.3)
        c.type('#projname', 'PAVYZDYS'); time.sleep(0.4)
        set_w(c, 650); time.sleep(0.6); set_w(c, 660); time.sleep(0.6)
        ctrl(c, 's', shift=True); c.type('#nvf-as-name', 'KOPIJA'); c.key('Enter'); time.sleep(1.0)
        cid = js(c, "__nv.S.proj.id")
        ok(cid != x and not js(c, "!!document.querySelector('.nv-top [data-nv=undo]').disabled"), 'Save as KOPIJA: the undo steps go on')
        js(c, "document.activeElement && document.activeElement.blur(), true")
        c.click('.nv-top [data-nv=undo]'); time.sleep(0.6)
        ok(W(c) == 650 and js(c, "__nv.S.proj.id") == cid and js(c, "__nv.S.proj.name") == 'KOPIJA', 'Undo in the copy: 650, still the copy KOPIJA (W %s, %s)' % (W(c), js(c, "__nv.S.proj.name")))

    # ---- 12. the storage full
    print('12. storage full')
    with Chrome(width=1440, height=900) as c:
        x = fresh(c); set_w(c, 650)
        js(c, "(function(){var f=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='dbKurejas.lib'){var e=new Error('full');e.name='QuotaExceededError';throw e}return f.apply(this,arguments)};return true})()")
        ctrl(c, 's'); time.sleep(0.8)
        ok(savedW(c, x) == 600 and dirty(c) and wcW(c, x) == 650, 'Save fails: the list keeps 600, the 650 stays kept, the dot stays (wc %s)' % wcW(c, x))
        ok('pilna' in toast(c) and 'Išsaugota' not in toast(c), 'it says the storage is full, not "saved" (%s)' % toast(c)[:100])
        ok(not js(c, "(function(){var f=JSON.parse(localStorage.getItem('dbKurejas.offerFeed')||'{}')[%s];return !!f&&f.cabinets[0].W===650})()" % json.dumps(x)), 'the offer app is not told 650')

    # ---- 13. Back to another project, the question answered: Back and Forward go on as in a browser
    print('13. Back and the question')
    for ans in ('drop', 'keep', 'cancel'):
        with Chrome(width=1440, height=900) as c:
            x = fresh(c); add_p2(c); home(c)
            c.click('.nvh-card .prow-main[data-v=%s]' % json.dumps(x)); time.sleep(1.0)
            open_p2(c); set_w(c, 640); time.sleep(0.4)
            js(c, "history.back(), true"); time.sleep(1.0)
            ok(layer(c) == 'ask' and js(c, "__nv.S.proj.id") == 'p2', '%s: Back to the other project asks first' % ans)
            c.click('#nvf-layer [data-nvf=%s]' % ans); time.sleep(1.0)
            at = js(c, "__nv.S.proj.id")
            if ans == 'cancel':
                time.sleep(0.8)
                ok(at == 'p2' and W(c) == 640 and dirty(c) and on_step(c, 'p2'), 'Atšaukti: the changes stay, the browser is back on this project\'s step, as if Back had not been pressed (W %s, step %s)' % (W(c), step(c)))
                js(c, "history.back(), true"); time.sleep(1.0)
                ok(layer(c) == 'ask', 'Atšaukti, then Back: asks again')
                c.key('Escape'); time.sleep(1.8)
                ok(layer(c) == '' and js(c, "__nv.S.proj.id") == 'p2' and W(c) == 640 and on_step(c, 'p2'), 'Esc: the same (step %s)' % step(c))
            else:
                ok(at == x and savedW(c, 'p2') == (640 if ans == 'keep' else 600), '%s: the project Back went to opens (%s, p2 saved %s)' % (ans, at, savedW(c, 'p2')))
                js(c, "history.back(), true"); time.sleep(1.0)
                ok(js(c, "__nv.S.home"), '%s, then Back: the step before it, the start screen (home %s, open %s)' % (ans, js(c, "__nv.S.home"), js(c, "__nv.S.proj.id")))
                js(c, "history.forward(), true"); time.sleep(1.0); js(c, "history.forward(), true"); time.sleep(1.2)
                ok(not js(c, "__nv.S.home") and js(c, "__nv.S.proj.id") == 'p2' and W(c) == (640 if ans == 'keep' else 600) and layer(c) == '',
                   '%s, then Forward twice: the project left, as saved (open %s, W %s)' % (ans, js(c, "__nv.S.proj.id"), W(c)))
            ok(not errors(c), '%s: no page errors %s' % (ans, errors(c)[:2]))

    # Back or Forward again while the question is open: it goes, and the browser goes where it was sent
    for nav in ('back', 'forward'):
        with Chrome(width=1440, height=900) as c:
            x = fresh(c); add_p2(c); home(c)
            c.click('.nvh-card .prow-main[data-v=%s]' % json.dumps(x)); time.sleep(1.0)
            open_p2(c); set_w(c, 640); time.sleep(0.4)
            js(c, "history.back(), true"); time.sleep(1.0)
            js(c, "history.%s(), true" % nav); time.sleep(1.5)
            if nav == 'back':
                ok(layer(c) == '' and js(c, "__nv.S.home") and 'neišsaugota' in card(c, 'p2'), 'Back twice: no question, the start screen, the changes kept (%s)' % card(c, 'p2'))
                js(c, "history.forward(), true"); time.sleep(1.0)
                ok(layer(c) == 'ask', 'then Forward to the other project: asks')
                js(c, "history.forward(), true"); time.sleep(1.5)
            ok(layer(c) == '' and not js(c, "__nv.S.home") and js(c, "__nv.S.proj.id") == 'p2' and W(c) == 640 and on_step(c, 'p2'),
               '%s with the question open: it goes; the project with its changes, on its own step (W %s, step %s)' % (nav, W(c), step(c)))
            ok(not errors(c), '%s: no page errors %s' % (nav, errors(c)[:2]))

    # ---- 14. what a second review found
    print('14. a second review')
    BAD = os.path.join(ROOT, 'scratch', 'not_a_project.json')
    os.makedirs(os.path.dirname(BAD), exist_ok=True); open(BAD, 'w').write('{"hello": 1}')
    def rec_add(c, d_js):   # a record made from the example's: d_js changes `d`
        js(c, "(function(){var r=__dbk.lib()[0], d=JSON.parse(JSON.stringify(r.data)); %s; d.updated=new Date(Date.now()-864e5).toISOString(); __dbk.libSet(__dbk.lib().concat([__dbk.libRec(d)])); return true})()" % d_js)
    def open_id(c, pid):
        ctrl(c, 'o'); c.click('#nvf-layer .nvf-row[data-v=%s]' % json.dumps(pid)); time.sleep(0.9)
    with Chrome(width=1440, height=900) as c:   # two tabs: changed, the other saves, undone to the opened version — still a change
        x = fresh(c)
        b = Tab(c); b.goto(URL, wait=2.5); js(b, "__nv.S.picking=false, __nv.render(), true")
        set_w(c, 650); time.sleep(0.4); set_w(b, 700); ctrl(b, 's'); time.sleep(1.2)
        js(c, "document.activeElement && document.activeElement.blur(), true"); c.click('.nv-top [data-nv=undo]'); time.sleep(0.8)
        ok(W(c) == 600 and dirty(c) and dot(c), 'changed, another tab saved 700, undone to 600: still a change, the dot stays (W %s, dirty %s)' % (W(c), dirty(c)))
        ctrl(c, 's'); time.sleep(1.0)
        v = versions(c, x)
        ok(savedW(c, x) == 600 and any(q[2] == 700 and q[1] for q in v) and 'Išsaugota' in toast(c), 'its Save writes 600, the 700 kept as a named version (%s)' % v[:3])
        b.close()
    with Chrome(width=1440, height=900) as c:   # a reload takes this tab's own copy, never another tab's unsaved changes
        x = fresh(c)
        b = Tab(c); b.goto(URL, wait=2.5); js(b, "__nv.S.picking=false, __nv.render(), true")
        set_w(b, 700); time.sleep(0.6)
        c.goto(URL, wait=2.5)
        ok(W(c) == 600 and not dirty(c), 'reload of a tab with no changes of its own: the saved 600, not the other tab\'s 700 (W %s)' % W(c))
        b.close()
    with Chrome(width=1440, height=900) as c:   # deleted in another tab while untouched here: not kept back
        x = fresh(c)
        b = Tab(c); b.goto(URL, wait=2.5); js(b, "__nv.S.picking=false, __nv.render(), true")
        js(c, "__dbk.libSet(__dbk.lib().filter(function(r){return r.id!==%s})), true" % json.dumps(x)); time.sleep(0.8)
        js(b, "__nv.render(), true"); time.sleep(0.5)
        ok(not dirty(b) and not js(b, "!!localStorage.getItem('dbKurejas.wc.' + %s)" % json.dumps(x)), 'deleted elsewhere, untouched here: no dot, nothing kept, it does not come back')
        b.close()
    with Chrome(width=1440, height=900) as c:   # view only
        x = fresh(c)
        js(c, "__nv.S.ro = {name:'Jonas'}, __nv.render(), true"); time.sleep(0.4)
        for st in ('room', 'drw', 'cab'):
            js(c, "__nv.go({tab:%s}), true" % json.dumps(st)); time.sleep(0.8)
        ok(not dirty(c) and not dot(c), 'view only: opening the Layout and Drawings stages is not a change')
        set_w(c, 640); time.sleep(0.5)
        ok(dirty(c) and dot(c), 'view only: a change has the dot')
        js(c, "document.activeElement && document.activeElement.blur(), true"); ctrl(c, 'z'); time.sleep(0.8)
        ok(W(c) == 600 and not dirty(c), 'view only: Ctrl+Z undoes it (W %s)' % W(c))
        js(c, "__nv.S.ro = null, __nv.render(), true"); set_w(c, 650); time.sleep(0.4)
        js(c, "__nv.S.ro = {name:'Jonas'}, __nv.render(), true"); time.sleep(0.5)
        ok(dirty(c) and dot(c), 'the lock lost with unsaved changes: the dot stays')
        c.click('.nv-top [data-act=home]'); time.sleep(1.2)
        ok('neišsaugota' in card(c, x) and js(c, "!__nv.S.ro"), 'view only, then ⌂: the changes are the project\'s unsaved changes, its card says so (%s)' % card(c, x))
        ok(not errors(c), 'view only: no page errors %s' % errors(c)[:2])
    with Chrome(width=1440, height=900) as c:   # a new project: nothing to undo
        c.goto(URL, wait=2.0); js(c, "localStorage.clear(), sessionStorage.clear(), true"); c.goto(URL, wait=2.5)
        c.type('#np-name', 'VIRTUVE', commit=False)
        for i, k in enumerate(js(c, "[].slice.call(document.querySelectorAll('[data-npm]')).map(function(e){return e.getAttribute('data-npm')})") or []):
            c.type('[data-npm=%s]' % k, 'MAT%d' % i, commit=False)
        c.click('[data-act=pcreate]'); time.sleep(1.5)
        m0 = js(c, "JSON.stringify(__nv.S.proj.nvMats||null)")
        ok(js(c, "__nv.S.proj && __nv.S.proj.name") == 'VIRTUVE' and not dirty(c) and js(c, "!!document.querySelector('.nv-top [data-nv=undo]').disabled"), 'a project just made: no dot, nothing to undo (materials %s)' % m0)
        js(c, "document.activeElement && document.activeElement.blur(), true"); ctrl(c, 'z'); time.sleep(0.6)
        ok(not dirty(c) and js(c, "JSON.stringify(__nv.S.proj.nvMats||null)") == m0, 'a project just made: Ctrl+Z takes nothing away (materials %s)' % js(c, "JSON.stringify(__nv.S.proj.nvMats||null)"))
    with Chrome(width=1440, height=900) as c:   # the storage full: each Save says so; the red dot is that project's
        x = fresh(c); add_p2(c); set_w(c, 650)
        js(c, "(function(){var f=Storage.prototype.setItem;window.__setItem=f;Storage.prototype.setItem=function(k,v){if(k==='dbKurejas.lib'){var e=new Error('full');e.name='QuotaExceededError';throw e}return f.apply(this,arguments)};return true})()")
        ctrl(c, 's'); time.sleep(0.6); t1 = toast(c); js(c, "(document.getElementById('toast')||{}).textContent='', true"); time.sleep(0.3)
        ctrl(c, 's'); time.sleep(0.6); t2 = toast(c)
        ok('pilna' in t1 and 'pilna' in t2, 'the storage full: the second Save says it too (%r)' % t2[:40])
        js(c, "Storage.prototype.setItem = window.__setItem, true")
        open_p2(c); c.click('#nvf-layer [data-nvf=drop]'); time.sleep(1.0)
        ok(js(c, "__nv.S.proj.id") == 'p2' and 'fail' not in js(c, "document.getElementById('nvf-dot').className"), 'another project opened: no red dot (%s)' % js(c, "document.getElementById('nvf-dot').className"))
    with Chrome(width=1440, height=900) as c:   # the kept copy does not fit: red dot, a message, closing the page asks
        x = fresh(c)
        js(c, "(function(){var f=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(String(k).indexOf('dbKurejas.wc.')===0){var e=new Error('full');e.name='QuotaExceededError';throw e}return f.apply(this,arguments)};return true})()")
        set_w(c, 650); time.sleep(0.8)
        ok('fail' in js(c, "document.getElementById('nvf-dot').className") and 'pilna' in toast(c), 'the kept copy does not fit: a red dot and a message (%r)' % toast(c)[:50])
        ok(js(c, "(function(){var e=new Event('beforeunload',{cancelable:true});window.dispatchEvent(e);return e.defaultPrevented})()"), 'and closing the page asks')
    with Chrome(width=1440, height=900) as c:   # import of a file that is not a project: nothing asked, nothing changed
        x = fresh(c); set_w(c, 650); time.sleep(0.4)
        c.click('#nvf-file'); c.click('#nvf-layer [data-nvf=import]'); time.sleep(0.5)
        nid = c.cmd("DOM.getDocument")['root']['nodeId']
        node = c.cmd("DOM.querySelector", {"nodeId": nid, "selector": "#nvf-imp"})['nodeId']
        c.cmd("DOM.setFileInputFiles", {"nodeId": node, "files": [BAD]}); time.sleep(1.0)
        ok(layer(c) == '' and W(c) == 650 and dirty(c), 'a file that is not a project: no question, the changes stay (layer %r, W %s, toast %r)' % (layer(c), W(c), toast(c)[:40]))
    with Chrome(width=1440, height=900) as c:   # a card that says "neišsaugota": its copy is of what it shows
        x = fresh(c); add_p2(c)
        js(c, "(function(){var d=JSON.parse(JSON.stringify(__dbk.lib().filter(function(r){return r.id==='p2'})[0].data)); d.cabinets[0].W=640; d.__tab='other'; localStorage.setItem('dbKurejas.wc.p2', JSON.stringify(d)); return true})()")
        home(c); n0 = len(js(c, "__dbk.lib()"))
        c.click('.nvh-dots[data-v="p2"]'); time.sleep(0.4); c.click('[data-act=pdup][data-v="p2"]'); time.sleep(0.8)
        cp = [r for r in js(c, "__dbk.lib()") if r['id'] not in (x, 'p2')]
        ok(len(cp) == 1 and cp[0]['data']['cabinets'][0]['W'] == 640, 'Kopijuoti on a card that says "neišsaugota": a copy of its 640 (%s)' % [(r['name'], r['data']['cabinets'][0]['W']) for r in cp])
    with Chrome(width=1440, height=900) as c:   # the versions window: keys act on it only
        x = fresh(c); set_w(c, 660); time.sleep(0.6)
        c.click('#nvf-file'); time.sleep(0.3); c.click('#nvf-layer [data-nvf=ver]'); time.sleep(1.2)
        ok(js(c, "document.getElementById('verdlg').contains(document.activeElement)"), 'the versions window takes the focus')
        js(c, "document.activeElement.blur(), true"); ctrl(c, 'z'); ctrl(c, 'o'); time.sleep(0.4)
        ok(W(c) == 660 and layer(c) == '', 'with it open, Ctrl+Z and Ctrl+O do nothing behind it (W %s, layer %r)' % (W(c), layer(c)))
        ins = []
        for i in range(5): c.key('Tab'); time.sleep(0.1); ins.append(js(c, "document.getElementById('verdlg').contains(document.activeElement)"))
        ok(all(ins), 'Tab stays in it %s' % ins)
        c.key('Escape'); time.sleep(0.4)
        ok(not js(c, "!!document.getElementById('verdlg')"), 'Esc closes it')
    with Chrome(width=1440, height=900) as c:   # older saved data opens without a dot
        x = fresh(c)
        rec_add(c, "d.id='old1'; d.name='SENAS'; d.cabinets[0].nvCuts={L:[{k:'rect',x:100,y:100,w:60,h:40}]}")
        rec_add(c, "d.id='old2'; d.name='SENAS2'; d.cabinets.forEach(function(q){delete q.id})")
        open_id(c, 'old1')
        ok(js(c, "__nv.S.proj.id") == 'old1' and not dirty(c), 'a project saved with cutouts of an earlier builder2: opens without a dot')
        open_id(c, 'old2')
        ok(js(c, "__nv.S.proj.id") == 'old2' and not dirty(c) and layer(c) == '', 'a project saved with cabinets without ids: opens without a dot')
    with Chrome(width=1440, height=900) as c:   # renamed to a name another project has: Save says so first
        x = fresh(c); add_p2(c)
        c.type('#projname', 'antras'); time.sleep(0.6)
        ctrl(c, 's'); time.sleep(0.5)
        ok('jau yra' in toast(c) and rec(c, x)['name'] != 'antras', 'renamed to another project\'s name: Save says so, saves nothing yet (%r)' % toast(c)[:50])
        ctrl(c, 's'); time.sleep(0.6)
        ok(rec(c, x)['name'] == 'antras', 'Save again: saved')
    with Chrome(width=1440, height=900) as c:   # Back closes the File menu; the question for a project with no name
        x = fresh(c); add_p2(c); home(c)
        c.click('.nvh-card .prow-main[data-v=%s]' % json.dumps(x)); time.sleep(1.0); open_p2(c)
        c.click('#nvf-file'); time.sleep(0.3)
        js(c, "history.back(), true"); time.sleep(1.0)
        ok(not js(c, "__nv.file.F.menu"), 'Back with the File menu open: it closes')
    with Chrome(width=1440, height=900) as c:
        x = fresh(c)
        js(c, "(function(){var l=__dbk.lib(); l[0].name=''; l[0].data.name=''; __dbk.libSet(l); __nv.S.proj.name=''; return true})()"); add_p2(c); set_w(c, 650)
        open_p2(c)
        ok(js(c, "(document.getElementById('nvf-ask-d')||{}).textContent||''").startswith('Šiame projekte'), 'the question for a saved project with no name: "Šiame projekte…" (%r)' % js(c, "(document.getElementById('nvf-ask-d')||{}).textContent||''")[:30])
    with Chrome(width=1440, height=900) as c:   # signed in, the cloud cannot be reached: Save does not say "in the cloud"
        x = fresh(c)
        js(c, "(function(){var W=window.WorkshopAuth;W.signedIn=function(){return true};W.token=function(){return Promise.resolve('t')};W.tokenNow=function(){return 't'};W.me=function(){return Promise.resolve({display_name:'T'})};W.rest=function(){return Promise.reject(Object.assign(new Error('Failed to fetch'),{status:0}))};return true})()")
        js(c, "__nv.S.ro = null, true"); set_w(c, 650); js(c, "__nv.S.ro = null, true"); time.sleep(0.4)
        ctrl(c, 's'); time.sleep(0.3); t1 = toast(c); time.sleep(3.5); t2 = toast(c)
        ok('debesyje' not in t1 and 'debesyje' not in js(c, "document.getElementById('nvf-dot').title"), 'the cloud failing: Save does not say "in the cloud" (%r, then %r)' % (t1[:60], t2[:60]))
    with Chrome(width=1440, height=900) as c:   # a material's look is a step to undo
        x = fresh(c)
        js(c, "__nv.S.proj.look = {carc: {color: '#aa3322'}}, __dbk.saveNow(), __nv.render(), true"); time.sleep(0.8)
        js(c, "document.activeElement && document.activeElement.blur(), true"); ctrl(c, 'z'); time.sleep(0.8)
        ok(js(c, "JSON.stringify(__nv.S.proj.look||{})") == '{}' and not dirty(c), 'a material colour, then Ctrl+Z: undone, no dot (%s)' % js(c, "JSON.stringify(__nv.S.proj.look||null)"))
    with Chrome(width=1440, height=900) as c:   # "Neišsaugoti": the changes are in the versions window, as the question says
        x = fresh(c); add_p2(c); set_w(c, 680); time.sleep(0.4)
        open_p2(c); c.click('#nvf-layer [data-nvf=drop]'); time.sleep(1.0)
        ctrl(c, 'o'); c.click('#nvf-layer .nvf-row[data-v=%s]' % json.dumps(x)); time.sleep(1.0)
        c.click('#nvf-file'); time.sleep(0.3); c.click('#nvf-layer [data-nvf=ver]'); time.sleep(1.5)
        rows = js(c, "[].slice.call(document.querySelectorAll('#verdlg [data-vact=copy]')).map(function(b){var r=b.closest('li,tr,.vrow,div');return r?r.innerText.replace(/\\s+/g,' '):''})")
        ok(W(c) == 600 and any('neišsaugoti pakeitimai' in r and 'Atkurti' in r for r in rows), '"Neišsaugoti", then the project again: its versions window shows the changes, to restore (%s)' % rows)
        ok(len(rows) == len(versions(c, x)), 'and every version kept, none merged away (%d shown)' % len(rows))
        c.key('Escape'); time.sleep(0.3)
    with Chrome(width=1440, height=900) as c:   # a change, then another page in the same tab: the versions are not held up by the left page
        x = fresh(c); set_w(c, 650); time.sleep(0.6)
        js(c, "setTimeout(function(){location.href=%s},0), true" % json.dumps(URL.replace('index.html', 'tools/blank.html'))); time.sleep(2.0)
        r = c.eval("new Promise(function(res){var t=setTimeout(function(){res('no answer')},5000);var q=indexedDB.open('dbKurejasVersions',1);q.onupgradeneeded=function(){q.result.createObjectStore('p',{keyPath:'pid'})};q.onsuccess=function(){var d=q.result;var g=d.transaction('p').objectStore('p').count();g.onsuccess=function(){clearTimeout(t);d.close();res('ok')}};q.onerror=function(){clearTimeout(t);res('error')}})", await_promise=True)
        ok(r == 'ok', 'changed, then another page in the same tab (the app kept for Back): the versions answer at once (%s)' % r)
        c.goto(URL, wait=2.5)
        ok(c.eval("Promise.race([__dbk.VER.get(%s).then(function(){return 'ok'}), new Promise(function(r){setTimeout(function(){r('no answer')},5000)})])" % json.dumps(x), await_promise=True) == 'ok' and W(c) == 650,
           'and the app opened again in that tab: its history answers, the change is there (W %s)' % W(c))
    for case in ('back', 'create'):   # Save as reached from the question: Forward still comes back · the create goes on
        with Chrome(width=1440, height=900) as c:
            x = fresh(c); add_p2(c)
            if case == 'back':
                home(c); c.click('.nvh-card .prow-main[data-v=%s]' % json.dumps(x)); time.sleep(1.0)
                open_p2(c); set_w(c, 640); c.type('#projname', ''); time.sleep(0.6)
                js(c, "history.back(), true"); time.sleep(1.0); c.click('#nvf-layer [data-nvf=keep]'); time.sleep(0.8)
                c.type('#nvf-as-name', 'ANTRAS', commit=False); c.key('Enter'); time.sleep(1.2)
                if layer(c) == 'as': c.key('Enter'); time.sleep(1.2)
                js(c, "history.back(), true"); time.sleep(1.2); js(c, "history.forward(), true"); time.sleep(1.2); js(c, "history.forward(), true"); time.sleep(1.2)
                ok(js(c, "__nv.S.proj.id") == 'p2' and W(c) == 640, 'Back → Išsaugoti → Save as, then Back and Forward twice: the project left, saved (%s, W %s)' % (js(c, "__nv.S.proj.id"), W(c)))
            else:
                set_w(c, 650); c.type('#projname', ''); time.sleep(0.5); home(c)
                c.type('#np-name', 'NAUJAS', commit=False); c.click('[data-act=pcreate]'); time.sleep(0.6)
                c.click('#nvf-layer [data-nvf=keep]'); time.sleep(0.6); c.type('#nvf-as-name', 'VIRTUVE', commit=False); c.key('Enter'); time.sleep(1.2)
                if layer(c) == 'as': c.key('Enter'); time.sleep(1.2)
                names = [r['name'] for r in js(c, "__dbk.lib()")]
                ok('NAUJAS' in names and 'VIRTUVE' in names and js(c, "__nv.S.proj.name") == 'NAUJAS', 'create → Išsaugoti → Save as a copy: the copy saved, then the new project made (%s)' % names)
            ok(not errors(c), '%s: no page errors %s' % (case, errors(c)[:2]))

    # ---- 15. what a third review found
    print('15. a third review')
    def nav(c):
        r = c.cmd("Page.getNavigationHistory"); return r['currentIndex']
    def key_raw(c, k, code, vk, mods):
        q = {"key": k, "code": code, "windowsVirtualKeyCode": vk, "modifiers": mods}
        c.cmd("Input.dispatchKeyEvent", dict(q, type="rawKeyDown")); c.cmd("Input.dispatchKeyEvent", dict(q, type="keyUp")); time.sleep(0.5)
    with Chrome(width=1440, height=900) as c:   # a number typed, Save with the caret in the field, then the field left
        x = fresh(c); add_p2(c)
        js(c, "__nv.S.picking=false, __nv.go({tab:'cab', sel:0}), true"); time.sleep(0.5)
        js(c, "(function(){var b=document.querySelector('[data-nv=topic][data-v=size]');if(b)b.click();return true})()"); time.sleep(0.5)
        c.type('#f-c-W', '650', commit=False); time.sleep(0.6)
        ctrl(c, 's'); time.sleep(0.6)
        ok(not dirty(c) and savedW(c, x) == 650, 'a number typed, Save with the caret in the field: saved as the number (%r)' % savedW(c, x))
        c.key('Tab'); time.sleep(0.8)
        ok(not dirty(c) and not dot(c), 'then the field left: no dot')
        ok(js(c, "__nv.NV.hist.past.length") == 1, 'one number typed is one undo step (%s)' % js(c, "__nv.NV.hist.past.length"))
        open_p2(c); time.sleep(0.4)
        ok(layer(c) == '' and js(c, "__nv.S.proj.id") == 'p2', 'and another project opens without asking')
    with Chrome(width=1440, height=900) as c:   # ↶ follows typing; a click on it while typing undoes at once
        x = fresh(c)
        c.type('#projname', 'KITAS', commit=False); time.sleep(0.5)
        ok(js(c, "!document.querySelector('.nv-top [data-nv=undo]').disabled") and js(c, "document.querySelector('.nv-top [data-nv=redo]').disabled"), 'typing the name: ↶ on, ↷ off at once')
        c.click('.nv-top [data-nv=undo]'); time.sleep(0.8)
        ok(js(c, "__nv.S.proj.name") == 'PAVYZDYS', 'a click on ↶ while typing: undone at once (%r)' % js(c, "__nv.S.proj.name"))
    with Chrome(width=1440, height=900) as c:   # a duplicated tab (its sessionStorage copied) is a tab of its own
        x = fresh(c); set_w(c, 650); time.sleep(0.6)
        sj = json.loads(js(c, "JSON.stringify({tabId: sessionStorage.getItem('dbKurejas.tabId'), tab: sessionStorage.getItem('dbKurejas.tab')})"))
        b = Tab(c)
        b.cmd("Page.addScriptToEvaluateOnNewDocument", {"source": "try{if(!sessionStorage.getItem('dbKurejas.tabId')){sessionStorage.setItem('dbKurejas.tabId',%s);sessionStorage.setItem('dbKurejas.tab',%s)}}catch(e){}" % (json.dumps(sj['tabId']), json.dumps(sj['tab']))})
        b.goto(URL, wait=3.0); js(b, "__nv.S.picking=false, __nv.render(), true")
        ok(js(b, "__nv.file.F.tab") != sj['tabId'], 'a duplicated tab takes a name of its own')
        set_w(c, 660); time.sleep(0.6); set_w(b, 700); time.sleep(0.8)
        ok(any(v[2] == 660 for v in versions(b, x)), 'its changes taking the place of the first tab\'s keep those as a version (%s)' % versions(b, x)[:3])
        b.close()
    with Chrome(width=1440, height=900) as c:   # a new tab: not another open tab's unsaved changes
        x = fresh(c); set_w(c, 650); time.sleep(0.6)
        b = Tab(c); b.goto(URL, wait=3.0)
        ok(js(b, "__nv.S.proj && __nv.S.proj.cabinets[0].W") == 600 and not dirty(b), 'a new tab opens the project as saved, no dot (W %s)' % js(b, "__nv.S.proj && __nv.S.proj.cabinets[0].W"))
        b.close()
    with Chrome(width=1440, height=900) as c:   # the start screen stays over a reload, and Back goes on
        x = fresh(c); home(c)
        c.goto(URL, wait=2.5)
        ok(js(c, "__nv.S.home"), 'a reload on the start screen: still the start screen')
        js(c, "history.back(), true"); time.sleep(1.2)
        ok(not js(c, "__nv.S.home") and js(c, "__nv.S.proj.id") == x, 'and Back goes to the project before')
    with Chrome(width=1440, height=900) as c:   # Forward to another project, the question, Atšaukti: Forward asks again
        x = fresh(c); add_p2(c); home(c)
        c.click('.nvh-card .prow-main[data-v="p2"]'); time.sleep(1.0)
        ctrl(c, 'o'); c.click('#nvf-layer .nvf-row[data-v=%s]' % json.dumps(x)); time.sleep(0.9)
        js(c, "history.back(), true"); time.sleep(1.2)
        set_w(c, 640); time.sleep(0.5); n0 = nav(c)
        js(c, "history.forward(), true"); time.sleep(1.2)
        ok(layer(c) == 'ask', 'Forward to another project with unsaved changes: the question')
        c.click('#nvf-layer [data-nvf=cancel]'); time.sleep(2.0)
        ok(js(c, "__nv.S.proj.id") == 'p2' and nav(c) == n0, 'Atšaukti: the browser back on the project\'s own step (%s, %s)' % (nav(c), n0))
        js(c, "history.forward(), true"); time.sleep(1.2)
        ok(layer(c) == 'ask', 'Forward again asks again')
        c.key('Escape'); time.sleep(1.5)
    with Chrome(width=1440, height=900) as c:   # names another project has
        x = fresh(c); add_p2(c)
        ctrl(c, 's', shift=True); c.type('#nvf-as-name', 'ANTRAS', commit=False); c.key('Enter'); time.sleep(0.5); c.key('Escape'); time.sleep(0.4)
        c.type('#projname', 'ANTRAS'); time.sleep(0.5); ctrl(c, 's'); time.sleep(0.5)
        ok('jau yra' in toast(c) and rec(c, x)['name'] == 'PAVYZDYS', 'Save as warned, closed, then renamed in the bar + Save: said again (%r)' % toast(c)[:40])
    with Chrome(width=1440, height=900) as c:
        x = fresh(c); add_p2(c); c.type('#projname', 'ANTRAS'); time.sleep(0.5)
        open_p2(c); c.click('#nvf-layer [data-nvf=keep]'); time.sleep(1.2)
        ok(rec(c, x)['name'] == 'ANTRAS' and js(c, "__nv.S.proj.id") == 'p2' and 'jau yra' in toast(c), 'renamed to such a name, Išsaugoti in the question: saved, the other project open, the name said (%r)' % toast(c)[:40])
    with Chrome(width=1440, height=900) as c:   # a project saved without a name: Save names it
        x = fresh(c)
        js(c, "(function(){var l=__dbk.lib(); l[0].name=''; l[0].data.name=''; __dbk.libSet(l); __nv.S.proj.name=''; __nv.render(); return true})()"); time.sleep(0.5)
        ctrl(c, 's'); time.sleep(0.4)
        ok(layer(c) == 'as' and not js(c, "!!document.querySelector('#nvf-layer .nvf-note')"), 'Save on a project saved without a name: Save as, no "a new project" note')
        c.type('#nvf-as-name', 'VIRTUVE', commit=False); c.key('Enter'); time.sleep(1.0)
        ok([r['name'] for r in js(c, "__dbk.lib()")] == ['VIRTUVE'] and js(c, "__nv.S.proj.id") == x, 'it is named, not copied (%s)' % [r['name'] for r in js(c, "__dbk.lib()")])
    with Chrome(width=1440, height=900) as c:   # Save as a copy that cannot be written: the project before stays
        x = fresh(c); set_w(c, 650); time.sleep(0.5)
        js(c, "(function(){var f=Storage.prototype.setItem;window.__setItem=f;Storage.prototype.setItem=function(k,v){if(k==='dbKurejas.lib'){var e=new Error('full');e.name='QuotaExceededError';throw e}return f.apply(this,arguments)};return true})()")
        ctrl(c, 's', shift=True); c.type('#nvf-as-name', 'KOPIJA', commit=False); c.key('Enter'); time.sleep(1.0)
        ok(js(c, "__nv.S.proj.id") == x and W(c) == 650 and dirty(c) and layer(c) == 'as' and js(c, "document.getElementById('nvf-as-name').value") == 'KOPIJA',
           'Save as a copy, storage full: the project before open with its changes, the dialog stays with the name typed')
        ok(not js(c, "document.getElementById('nvf-as-err').hidden") and wcW(c, x) == 650, 'the reason under the field; its kept changes stay')
        js(c, "Storage.prototype.setItem = window.__setItem, true"); c.key('Escape'); time.sleep(0.4)
    with Chrome(width=1440, height=900) as c:   # shortcuts in a Russian keyboard layout
        x = fresh(c); set_w(c, 650); time.sleep(0.5); js(c, "document.activeElement.blur(), true")
        key_raw(c, 'ы', 'KeyS', 83, 2)
        ok(not dirty(c) and savedW(c, x) == 650, 'Ctrl+S in a Russian layout saves')
        set_w(c, 660); time.sleep(0.5); js(c, "document.activeElement.blur(), true")
        key_raw(c, 'я', 'KeyZ', 90, 2)
        ok(W(c) == 650, 'Ctrl+Z in a Russian layout undoes (W %s)' % W(c))
        key_raw(c, 'щ', 'KeyO', 79, 2)
        ok(layer(c) == 'open', 'Ctrl+O in a Russian layout opens the list')
        c.key('ArrowDown'); time.sleep(0.2)
        ok(js(c, "document.activeElement.classList.contains('nvf-row')"), 'in the list, ↓ from the search field goes to the first project')
        c.key('Escape'); time.sleep(0.3)
    with Chrome(width=1440, height=900) as c:   # "Neišsaugoti" on a project with no cabinets: a version too
        x = fresh(c); add_p2(c)
        js(c, "(function(){__nv.S.proj.cabinets=[]; __dbk.saveNow(); var l=__dbk.lib(); l[0].data.cabinets=[]; __dbk.libSet(l); __nv.render(); return true})()"); time.sleep(0.5)
        c.type('#projname', 'TUSCIAS'); time.sleep(0.5)
        open_p2(c); c.click('#nvf-layer [data-nvf=drop]'); time.sleep(1.2)
        v = json.loads(c.eval("__dbk.VER.get(%s).then(function(l){return JSON.stringify(l.map(function(v){return v.name}))})" % json.dumps(x), await_promise=True))
        ok('TUSCIAS' in v, '"Neišsaugoti" on a project with no cabinets: its changes are a version (%s)' % v)
    with Chrome(width=1280, height=800) as c:   # a very long name stays inside the menu and the list
        x = fresh(c); c.type('#projname', 'X' * 160); time.sleep(0.4); ctrl(c, 's'); time.sleep(0.5)
        c.click('#nvf-file'); time.sleep(0.4)
        mw = js(c, "document.querySelector('#nvf-layer .nvf-fmenu').getBoundingClientRect().right")
        c.key('Escape'); time.sleep(0.3); ctrl(c, 'o'); time.sleep(0.4)
        rw = js(c, "(function(){var d=document.querySelector('#nvf-layer .nvf-dlg').getBoundingClientRect(),r=document.querySelector('#nvf-layer .nvf-row').getBoundingClientRect();return r.right<=d.right+1})()")
        ok(mw <= 1280 and rw, 'a long name: the menu inside the window (%s), the list row inside the dialog (%s)' % (mw, rw))
        c.key('Escape')

    print('file2_test: %d checks, %d failed' % (N[0], len(FAILS)))
    sys.exit(1 if FAILS else 0)


if __name__ == '__main__':
    main()
