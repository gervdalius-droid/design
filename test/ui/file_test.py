#!/usr/bin/env python3
"""Projects and saving as in a standard program (src/ui/15-file.js, docs/SAVING.md).

    python3 test/ui/file_test.py [url]        default url: the built index.html on the dev server

The bar (⌂ · Failas · 💾 · ↶ · ↷ · the name with its dot) · the File menu and its keys (Ctrl+S, Ctrl+Shift+S, Ctrl+O, arrows,
Esc) · looking at a project (every stage, topic, cabinet, the 3-D view, a drawing sheet) is not a change · an edit shows the
dot and the "•" in the title and leaves the project list alone · a reload keeps the working copy and its dot · Save writes the
list, Save with nothing changed writes nothing · undo back to the saved state takes the dot away · the start screen keeps the
working copy (its card says "neišsaugota" and opens it again) · opening, creating or importing another project asks
"Išsaugoti pakeitimus?" (Atšaukti / Neišsaugoti — kept as a version / Išsaugoti) · Save as: a new project, a taken name is said
once, no name is refused · a project missing from the list saves through Save as · a restored version goes into the working
copy · every write of the list reaches the cloud's hook · English · Back to another project asks too · File → Export gives the
screen's project as a file, File → Import lets one choose the file, then asks, and opens it as a new, saved project · two tabs: a reload brings back
this tab's own project and unsaved change; a tab closed with unsaved changes — its project says "neišsaugota" and opens with
them; Save / Neišsaugoti take the kept copy away · the offer app's quantities are the saved project's (not while unsaved, at
once on Save) · ⌂ on the start screen goes to all the apps · Back then Atšaukti: the browser is back on the step of the screen that stays, Forward and Back go on from it ·
a phone · no page errors.
"""
import os, sys, time, json

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from cdp import Chrome

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8765/index.html'
SHOTS = os.path.join(ROOT, 'scratch', 'file')
fails, n_ok = [], 0


def ok(cond, what):
    global n_ok
    if cond:
        n_ok += 1
    else:
        fails.append(what)
        print('  FAIL  ' + what)


def js(c, expr):
    v = c.eval(expr)
    if isinstance(v, dict) and '__error' in v:
        raise RuntimeError(expr[:80] + ' → ' + str(v['__error'])[:300])
    return v


def ctrl(c, k, shift=False):
    """Ctrl+<k> (and Shift) as the keyboard sends it."""
    key = k.upper() if shift else k
    p = {"key": key, "code": "Key" + k.upper(), "windowsVirtualKeyCode": ord(k.upper()), "modifiers": 2 | (8 if shift else 0)}
    c.cmd("Input.dispatchKeyEvent", dict(p, type="rawKeyDown")); c.cmd("Input.dispatchKeyEvent", dict(p, type="keyUp"))
    time.sleep(0.35)


def dirty(c):
    return js(c, "__nv.file.dirty()")


def dot(c):
    return js(c, "(function(){var d=document.getElementById('nvf-dot');return !!d&&d.classList.contains('on')&&getComputedStyle(d).visibility==='visible'})()")


def rec(c, pid=None):
    return js(c, "(function(){var id=%s||__nv.S.proj.id;return __dbk.lib().filter(function(r){return r.id===id})[0]||null})()" % json.dumps(pid))


def layer(c):
    return js(c, "(document.getElementById('nvf-layer')||{getAttribute:function(){return ''}}).getAttribute('data-k')||''")


def toast(c):
    return js(c, "(document.getElementById('toast')||{}).textContent||''")


def W(c, i=0):
    return js(c, "__nv.S.proj.cabinets[%d].W" % i)


def set_w(c, v, i=0):
    js(c, "__nv.go({tab:'cab', sel:%d}), true" % i); time.sleep(0.5)
    js(c, "(function(){var b=document.querySelector('[data-nv=topic][data-v=size]');if(b)b.click();return true})()"); time.sleep(0.5)
    c.type('#f-c-W', str(v)); time.sleep(0.5)


def errors(c):
    return [l for l in c.drain_logs() if ('[pageerror]' in l or '[error]' in l) and 'Failed to load resource' not in l and 'favicon' not in l]


def sweep(c, tag):
    """Look at everything without changing anything: every stage, every topic of every cabinet, the 3-D view, a drawing sheet."""
    js(c, "__nv.S.picking = false, true")
    for tab in ['room', 'chk', 'res', 'nest', 'drw', 'set', 'cab']:
        js(c, "__nv.go({tab:'%s'}), true" % tab); time.sleep(1.0)
        ok(not dirty(c), tag + ': the stage "%s" is not a change' % tab)
    js(c, "__nv.go({tab:'drw'}), true"); time.sleep(0.8)
    js(c, "__nv.S.drwOpen = 0, __nv.render(), true"); time.sleep(1.2)
    js(c, "__nv.S.drwOpen = null, __nv.render(), true"); time.sleep(0.4)
    ok(not dirty(c), tag + ': a drawing sheet opened and closed is not a change')
    n = js(c, "__nv.S.proj.cabinets.length")
    for i in range(n):
        js(c, "__nv.go({tab:'cab', sel:%d}), true" % i); time.sleep(0.6)
        topics = js(c, "[].slice.call(document.querySelectorAll('[data-nv=topic][data-v]')).map(function(b){return b.getAttribute('data-v')})")
        for tp in topics:
            js(c, "(function(){var b=document.querySelector('[data-nv=topic][data-v=%s]');if(b)b.click();return true})()" % tp); time.sleep(0.45)
        js(c, "(function(){var b=document.querySelector('[data-nv=nvView][data-v=\"3d\"],[data-nv=view][data-v=\"3d\"]');if(b)b.click();return true})()"); time.sleep(0.9)
        ok(not dirty(c), tag + ': cabinet %d, every topic (%s) and the 3-D view are not a change' % (i + 1, ','.join(topics)))
    js(c, "__nv.go({tab:'cab', sel:0}), true"); time.sleep(0.4)


def main():
    os.makedirs(SHOTS, exist_ok=True)
    with Chrome(width=1440, height=900) as c:
        c.goto(URL, wait=2.0)
        js(c, "localStorage.clear(), sessionStorage.clear(), true")
        c.goto(URL, wait=2.5)

        # ---- 1. the start screen has the File menu; Save and what needs an open project are off
        ok(js(c, "__nv.S.home && !!document.getElementById('nvf-file') && !document.querySelector('.nv-top [data-act=home]') && !document.getElementById('nvf-save')"),
           'start screen: Failas, no 💾')
        ok(js(c, "(function(){var h=document.getElementById('nvf-hub');return !!h&&h.getAttribute('href')==='https://app.dedesbaldai.lt/hub/shopfloor/'&&h.getAttribute('aria-label')==='Visos programos'})()"),
           'start screen: ⌂ goes to all the apps, as in the offer app')
        ok('savaime' not in js(c, "document.querySelector('.nvh-hello').innerText"), 'the start screen no longer says everything saves by itself')
        c.click('#nvf-file'); time.sleep(0.3)
        items = js(c, "[].slice.call(document.querySelectorAll('#nvf-layer .nvf-fmenu [data-nvf]')).map(function(b){return b.getAttribute('data-nvf')+(b.disabled?'-':'+')}).join(' ')")
        ok(items == 'new+ open+ save- saveas- import+ export- ver-' or items.startswith('new+ open+ save- saveas- import+ export- ver-'), 'the menu on the start screen: ' + items)
        ok(js(c, "document.getElementById('nvf-file').getAttribute('aria-expanded')") == 'true', 'the menu button says it is open')
        c.key('Escape'); time.sleep(0.2)
        ok(layer(c) == '' and js(c, "document.activeElement && document.activeElement.id") == 'nvf-file', 'Esc closes the menu, the focus goes back to Failas')

        # ---- 2. the example: in the list at once, no dot
        c.click('[data-act=psample]'); c.wait("!!__nv.S.proj && !__nv.S.home"); time.sleep(1.5)
        pid = js(c, "__nv.S.proj.id")
        ok(rec(c) is not None and not dirty(c) and not dot(c), 'the example is saved and shows no dot')
        ok(js(c, "document.title") == 'PAVYZDYS — Spintelių kūrėjas', 'the title: the project — the app (%s)' % js(c, "document.title"))
        bar = js(c, "[].slice.call(document.querySelectorAll('.nv-top .nvf-bar > *')).map(function(e){return e.getAttribute('data-act')||e.getAttribute('data-nv')||e.className}).join(' ')")
        ok(bar == 'home nvf-sep nvfMenu nvfSave undo redo nvf-sep', 'the bar: ⌂ | Failas 💾 ↶ ↷ | (%s)' % bar)
        ok(js(c, "!document.querySelector('.nv-top [data-act=pver]') && !document.getElementById('saved')"), 'no versions button and no "✓ išsaugota" in the bar (both are in Failas now)')
        c.shot(os.path.join(SHOTS, 'bar.png'))

        # ---- 3. looking is not a change
        up0 = rec(c)['updated']
        sweep(c, 'example')
        ok(rec(c)['updated'] == up0, 'looking around wrote nothing to the project list')

        # ---- 4. an edit: the dot, the title, the list is left alone
        w0 = W(c)
        set_w(c, 650)
        ok(W(c) == 650 and dirty(c) and dot(c), 'an edit: the dot')
        ok(js(c, "document.title").startswith('• PAVYZDYS'), 'an edit: "•" in the title')
        ok(rec(c)['data']['cabinets'][0]['W'] == w0 and rec(c)['updated'] == up0, 'an edit does not touch the saved project')
        ok(js(c, "__dbk.store('dbKurejas.current').cabinets[0].W") == 650, 'the working copy has it')
        c.shot(os.path.join(SHOTS, 'dirty.png'))

        # ---- 5. a reload keeps the working copy, with its dot
        c.goto(URL, wait=2.5)
        ok(not js(c, "__nv.S.home") and W(c) == 650 and dirty(c) and dot(c), 'after a reload: the same working copy, still not saved')

        # ---- 6. Ctrl+S
        ctrl(c, 's')
        ok(rec(c)['data']['cabinets'][0]['W'] == 650 and not dirty(c) and not dot(c), 'Ctrl+S: saved, the dot is gone')
        ok('Išsaugota' in toast(c), 'Ctrl+S: says so (%s)' % toast(c))
        ok(not js(c, "document.title").startswith('•'), 'Ctrl+S: no "•" in the title')
        up1 = rec(c)['updated']; time.sleep(0.05)
        ctrl(c, 's')
        ok(rec(c)['updated'] == up1, 'Ctrl+S with nothing changed writes nothing')

        # ---- 7. undo back to the saved state: no dot
        set_w(c, 700)
        ok(dirty(c), 'another edit: the dot')
        c.click('.nv-top [data-nv=undo]'); time.sleep(0.6)
        ok(W(c) == 650 and not dirty(c) and not dot(c), 'undo back to what is saved: the dot goes')
        c.click('.nv-top [data-nv=redo]'); time.sleep(0.6)
        ok(W(c) == 700 and dirty(c), 'redo: the change and its dot are back')

        # ---- 8. the start screen keeps the working copy
        c.click('.nv-top [data-act=home]'); c.wait("__nv.S.home && !!document.querySelector('.nvh')"); time.sleep(0.4)
        ok(layer(c) == '', '⌂ does not ask: nothing is lost by going to the start screen')
        card = js(c, "(function(){var b=document.querySelector('.nvh-card .prow-main[data-v=%s]');return b?b.closest('.nvh-card').innerText:''})()" % json.dumps(pid))
        ok('neišsaugota' in card and 'atidarytas' in card, 'its card: "atidarytas" and "neišsaugota"')
        ok(rec(c)['data']['cabinets'][0]['W'] == 650, 'the list still has the saved one')
        c.shot(os.path.join(SHOTS, 'home-unsaved.png'))
        c.click('.nvh-card .prow-main[data-v=%s]' % json.dumps(pid)); time.sleep(1.0)
        ok(not js(c, "__nv.S.home") and W(c) == 700 and dirty(c), 'its card opens the working copy again, not the saved one')

        # ---- 9. opening another project asks first
        js(c, "(function(){var r=__dbk.lib()[0], d=JSON.parse(JSON.stringify(r.data)); d.id='p2'; d.name='ANTRAS'; d.cabinets.length=1; d.updated=new Date(Date.now()-864e5).toISOString(); __dbk.libSet(__dbk.lib().concat([__dbk.libRec(d)])); return true})()")
        ctrl(c, 'o')
        ok(layer(c) == 'open' and js(c, "document.activeElement.id") == 'nvf-q', 'Ctrl+O: "Atidaryti projektą", the search has the focus')
        rows = js(c, "[].slice.call(document.querySelectorAll('#nvf-layer .nvf-row')).map(function(b){return b.innerText})")
        ok(len(rows) == 2 and 'neišsaugota' in rows[0], 'the list: both projects, the open one says it is not saved')
        c.type('#nvf-q', 'antr', commit=False); time.sleep(0.3)
        ok(js(c, "document.querySelectorAll('#nvf-layer .nvf-row').length") == 1 and js(c, "document.activeElement.id") == 'nvf-q', 'the search: one row, still typing')
        c.key('Enter'); time.sleep(0.4)
        ok(layer(c) == 'ask' and js(c, "document.activeElement.getAttribute('data-nvf')") == 'keep', 'it asks "Išsaugoti pakeitimus?" — Išsaugoti has the focus')
        c.shot(os.path.join(SHOTS, 'ask.png'))
        c.click('#nvf-layer [data-nvf=cancel]'); time.sleep(0.4)
        ok(layer(c) == '' and js(c, "__nv.S.proj.id") == pid and W(c) == 700 and dirty(c), 'Atšaukti: the same project, the change still there')
        ctrl(c, 'o'); c.click('#nvf-layer .nvf-row[data-v=p2]'); time.sleep(0.4)
        ok(layer(c) == 'ask', 'it asks again')
        c.click('#nvf-layer [data-nvf=drop]'); time.sleep(1.2)
        ok(js(c, "__nv.S.proj.id") == 'p2' and not dirty(c), 'Neišsaugoti: the other project is open')
        ok(rec(c, pid)['data']['cabinets'][0]['W'] == 650, 'Neišsaugoti: the first one stays as it was saved')
        kept = json.loads(c.eval("__dbk.VER.get(%s).then(function(l){return JSON.stringify(l.map(function(v){return [v.why, v.data.cabinets[0].W]}))})" % json.dumps(pid), await_promise=True))
        ok(['neišsaugoti pakeitimai', 700] in kept, 'Neišsaugoti: the change is kept as a version (%s)' % kept)

        # ---- 10. Save from the question; the File menu's recent list
        set_w(c, 820)
        c.click('#nvf-file'); time.sleep(0.3)
        recent = js(c, "[].slice.call(document.querySelectorAll('#nvf-layer .nvf-fmenu [data-nvf=rec]')).map(function(b){return b.innerText.replace(/\\s+/g,' ')})")
        ok(len(recent) == 2 and 'ANTRAS ✓' in recent[0] and 'neišsaugota' in recent[0], 'Naujausi: the open one first, ✓, "neišsaugota" (%s)' % recent)
        c.key('ArrowDown'); c.key('ArrowDown')
        ok(js(c, "document.activeElement.getAttribute('data-nvf')") == 'rec', 'arrows move through the menu')
        c.click('#nvf-layer .nvf-fmenu [data-nvf=rec][data-v=%s]' % json.dumps(pid)); time.sleep(0.4)
        ok(layer(c) == 'ask', 'a recent project: asks first')
        c.click('#nvf-layer [data-nvf=keep]'); time.sleep(1.2)
        ok(js(c, "__nv.S.proj.id") == pid and rec(c, 'p2')['data']['cabinets'][0]['W'] == 820, 'Išsaugoti: the change is saved, then the other one opens')

        # ---- 11. Save as
        ctrl(c, 's', shift=True)
        ok(layer(c) == 'as' and js(c, "document.getElementById('nvf-as-name').value") == 'PAVYZDYS', 'Ctrl+Shift+S: "Išsaugoti kaip", the name filled in')
        c.type('#nvf-as-name', ''); c.click('#nvf-layer [data-nvf=asok]'); time.sleep(0.3)
        ok(layer(c) == 'as' and js(c, "!document.getElementById('nvf-as-err').hidden"), 'no name: refused, said under the field')
        c.type('#nvf-as-name', 'antras'); c.click('#nvf-layer [data-nvf=asok]'); time.sleep(0.3)
        ok(layer(c) == 'as' and 'jau yra' in js(c, "document.getElementById('nvf-as-err').textContent"), 'a taken name: said once')
        c.shot(os.path.join(SHOTS, 'saveas.png'))
        n0 = len(js(c, "__dbk.lib()"))
        c.type('#nvf-as-name', 'TREČIAS'); c.key('Enter'); time.sleep(1.2)
        nid = js(c, "__nv.S.proj.id")
        ok(layer(c) == '' and nid != pid and js(c, "__nv.S.proj.name") == 'TREČIAS' and len(js(c, "__dbk.lib()")) == n0 + 1, 'Save as: a new project, open')
        ok(rec(c, pid)['name'] == 'PAVYZDYS' and not dirty(c), 'Save as: the first one stays, the new one has no dot')

        # ---- 12. a project the list does not have (deleted elsewhere): Save goes through Save as
        js(c, "__dbk.libSet(__dbk.lib().filter(function(r){return r.id!==%s})), __nv.render(), true" % json.dumps(nid)); time.sleep(0.5)
        ok(not dirty(c) and not dot(c), 'deleted elsewhere, nothing changed here: no dot (it does not come back by itself)')
        w0 = W(c); set_w(c, w0 + 1); set_w(c, w0); time.sleep(0.4)
        ok(dirty(c) and dot(c), 'changed here (even back to what it was): the dot')
        c.click('#nvf-save'); time.sleep(0.4)
        ok(layer(c) == 'as', '💾 opens Save as for it')
        c.key('Enter'); time.sleep(1.0)
        ok(rec(c, nid) is not None and not dirty(c), 'saved under its name again')

        # ---- 13. a restored version goes into the working copy; the list waits for Save
        c.eval("__dbk.VER.snap(__nv.S.proj, 'TESTAS').then(function(){return 1})", await_promise=True)
        set_w(c, 777); ctrl(c, 's')
        c.click('#nvf-file'); c.click('#nvf-layer [data-nvf=ver]'); time.sleep(1.5)
        i = js(c, "(function(){var l=document.querySelectorAll('#verdlg [data-vact=restore]');for(var k=0;k<l.length;k++){if(l[k].closest('li,tr,.vrow,div').innerText.indexOf('TESTAS')>=0)return +l[k].getAttribute('data-i')}return -1})()")
        if i >= 0:
            c.click('#verdlg [data-vact=restore][data-i="%d"]' % i); time.sleep(0.3)
            c.click('#verdlg [data-vact=restore][data-i="%d"]' % i); time.sleep(1.5)
        ok(i >= 0 and W(c) == 650 and dirty(c) and rec(c, nid)['data']['cabinets'][0]['W'] == 777, 'a version restored: on the screen, with the dot; the list keeps what was saved')
        ctrl(c, 's')
        ok(not dirty(c) and rec(c, nid)['data']['cabinets'][0]['W'] == 650, 'and Save writes it')

        # ---- 14. creating a project while there are unsaved changes asks first
        set_w(c, 610)
        c.click('.nv-top [data-act=home]'); c.wait("__nv.S.home && !!document.getElementById('np-name')"); time.sleep(0.3)
        c.type('#np-name', 'KETVIRTAS', commit=False); c.click('[data-act=pcreate]'); time.sleep(0.4)
        ok(layer(c) == 'ask', 'a new project: asks first')
        c.click('#nvf-layer [data-nvf=keep]'); time.sleep(1.0)
        ok(js(c, "__nv.S.proj.name") == 'KETVIRTAS' and rec(c, nid)['data']['cabinets'][0]['W'] == 610, 'Išsaugoti: saved, then the new project')
        time.sleep(0.4)
        ok(not dirty(c) and not dot(c) and rec(c) is not None, 'a project just made is in the list and has no dot (with the materials of its card)')
        c.wait("!!document.querySelector('.nvh-pre')"); c.click('.nvh-pre'); time.sleep(1.0)
        ok(dirty(c), 'a cabinet added: the dot')
        ctrl(c, 's')
        ok(not dirty(c) and rec(c)['n'] == 1, 'saved: no dot (a preset cabinet and the one read back from the list compare the same)')
        js(c, "__nv.S.picking = false, __nv.render(), true")

        # ---- 15. every write of the list reaches the cloud's hook
        ok(js(c, "(function(){var g=__nv.file.F.gen, hit=0, f=window.__dbkOnStore; window.__dbkOnStore=function(k){if(k==='dbKurejas.lib')hit++}; __dbk.libSet(__dbk.lib()); var r=__nv.file.F.gen>g&&hit===1; window.__dbkOnStore=f; return r})()"),
           'a list write is counted here and still handed to the cloud (cloud.js)')

        # ---- 16. English
        js(c, "(function(){var b=document.querySelector('[data-act=lang][data-v=en]');if(b)b.click();return true})()"); time.sleep(0.6)
        c.click('#nvf-file'); time.sleep(0.3)
        txt = js(c, "document.querySelector('#nvf-layer .nvf-fmenu').innerText")
        ok(js(c, "document.getElementById('nvf-file').textContent") == 'File' and 'Save as…' in txt and 'Open…' in txt and 'Restore an earlier state…' in txt, 'English: File, Open…, Save as…, Restore…')
        c.key('Escape')

        ok(not errors(c), 'no page errors: %s' % errors(c)[:3])

    # ---- 17. the Back button, File → Import (a real file), File → Export
    with Chrome(width=1440, height=900) as c:
        c.goto(URL, wait=2.0)
        js(c, "localStorage.clear(), true"); c.goto(URL, wait=2.5)
        c.click('[data-act=psample]'); c.wait("!!__nv.S.proj && !__nv.S.home"); time.sleep(1.2)
        a = js(c, "__nv.S.proj.id")
        js(c, "(function(){var r=__dbk.lib()[0], d=JSON.parse(JSON.stringify(r.data)); d.id='p2'; d.name='ANTRAS'; d.updated=new Date(Date.now()-864e5).toISOString(); __dbk.libSet(__dbk.lib().concat([__dbk.libRec(d)])); return true})()")
        c.click('.nv-top [data-act=home]'); time.sleep(0.8)
        c.click('.nvh-card .prow-main[data-v="p2"]'); time.sleep(1.2)
        js(c, "__nv.S.picking = false, __nv.render(), true")
        set_w(c, 640)
        asked = False
        for _ in range(4):   # back: the start screen, then the first project — the open one has unsaved changes
            js(c, "history.back(), true"); time.sleep(1.2)
            if layer(c) == 'ask':
                asked = True; break
        ok(asked and js(c, "__nv.S.proj.id") == 'p2', 'Back to another project: asks first')
        c.click('#nvf-layer [data-nvf=drop]'); time.sleep(1.2)
        ok(js(c, "__nv.S.proj.id") == a and not js(c, "__nv.S.home") and rec(c, 'p2')['data']['cabinets'][0]['W'] == 600, 'Neišsaugoti: Back goes on to it, the other one stays as saved')
        # export: what is on the screen, as a file
        js(c, "(window.__dl = [], HTMLAnchorElement.prototype.click = function () { if (this.download) __dl.push(this.download); }, true)")
        set_w(c, 655)
        c.click('#nvf-file'); c.click('#nvf-layer [data-nvf=export]'); time.sleep(0.4)
        ok(js(c, "__dl.join(',')") == 'PAVYZDYS_projektas.json', 'File → Export: PAVYZDYS_projektas.json (%s)' % js(c, "__dl.join(',')"))
        # import: the file chooser first (cancelled, nothing changes), the question once a file is chosen, then it opens as a new project
        path = os.path.join(SHOTS, 'import.json')
        with open(path, 'w') as f:
            f.write(js(c, "(function(){var d=JSON.parse(JSON.stringify(__nv.S.proj)); d.name='IKELTAS'; return JSON.stringify(d)})()"))
        n0 = len(js(c, "__dbk.lib()"))
        c.click('#nvf-file'); c.click('#nvf-layer [data-nvf=import]'); time.sleep(0.3)
        ok(layer(c) == '' and js(c, "!!document.getElementById('nvf-imp')") and W(c) == 655 and dirty(c), 'File → Import: the file chooser first; no file chosen, nothing changes')
        doc = c.cmd("DOM.getDocument")["root"]["nodeId"]
        node = c.cmd("DOM.querySelector", {"nodeId": doc, "selector": "#nvf-imp"})["nodeId"]
        c.cmd("DOM.setFileInputFiles", {"nodeId": node, "files": [path]}); time.sleep(0.6)
        ok(layer(c) == 'ask', 'a file chosen: then it asks about the unsaved changes')
        c.click('#nvf-layer [data-nvf=keep]'); time.sleep(1.5)
        ok(rec(c, a)['data']['cabinets'][0]['W'] == 655, 'Išsaugoti: the open project saved first')
        ok(js(c, "__nv.S.proj.name") == 'IKELTAS' and js(c, "__nv.S.proj.id") != a and len(js(c, "__dbk.lib()")) == n0 + 1 and not dirty(c), 'the file opens as a new project, saved, no dot')
        ok(not errors(c), 'Back / import / export: no page errors: %s' % errors(c)[:3])

    # ---- 18. two tabs, a tab closed with unsaved changes, the offer app's quantities, Back then Atšaukti
    FEEDW = "(function(){var f=JSON.parse(localStorage.getItem('dbKurejas.offerFeed')||'{}')[%s];return f&&f.cabinets[0]?f.cabinets[0].W:null})()"
    with Chrome(width=1440, height=900) as c:
        c.goto(URL, wait=2.0)
        js(c, "localStorage.clear(), sessionStorage.clear(), true"); c.goto(URL, wait=2.5)
        c.click('[data-act=psample]'); c.wait("!!__nv.S.proj && !__nv.S.home"); time.sleep(2.0)
        x = js(c, "__nv.S.proj.id")
        ok(js(c, FEEDW % json.dumps(x)) == 600, 'the offer app gets the saved project\'s quantities')
        set_w(c, 630); time.sleep(1.6)
        ok(js(c, FEEDW % json.dumps(x)) == 600, 'unsaved changes are not priced (the offer keeps the saved 600)')
        ok(js(c, "!!localStorage.getItem('dbKurejas.wc.' + %s)" % json.dumps(x)), 'the unsaved changes are kept under the project\'s own name')
        # another tab opens another project: it takes dbKurejas.current
        js(c, "(function(){var r=__dbk.lib()[0], d=JSON.parse(JSON.stringify(r.data)); d.id='y2'; d.name='KITA'; d.cabinets[0].W=450; __dbk.libSet(__dbk.lib().concat([__dbk.libRec(d)])); localStorage.setItem('dbKurejas.current', JSON.stringify(d)); return true})()")
        c.goto(URL, wait=2.5)
        ok(js(c, "__nv.S.proj.id") == x and W(c) == 630 and dirty(c), 'a reload brings back this tab\'s project and its unsaved change, not the other tab\'s')
        # the tab is closed (its page goes away), and a new tab (nothing in its sessionStorage) opens after the other one wrote current
        y2 = js(c, "JSON.stringify(__dbk.lib().filter(function(r){return r.id==='y2'})[0].data)")
        c.goto(URL.rsplit('/', 1)[0] + '/tools/blank.html', wait=0.8)
        js(c, "sessionStorage.clear(), localStorage.setItem('dbKurejas.current', %s), true" % json.dumps(y2))
        c.goto(URL, wait=2.5)
        ok(js(c, "__nv.S.proj.id") == 'y2' and not dirty(c), 'a new tab: the other project, nothing unsaved in it')
        c.click('.nv-top [data-act=home]'); c.wait("__nv.S.home && !!document.querySelector('.nvh')"); time.sleep(0.4)
        card = js(c, "(function(){var b=document.querySelector('.nvh-card .prow-main[data-v=%s]');return b?b.closest('.nvh-card').innerText:''})()" % json.dumps(x))
        ok('neišsaugota' in card, 'the start screen: the closed tab\'s project says "neišsaugota"')
        c.click('.nvh-card .prow-main[data-v=%s]' % json.dumps(x)); time.sleep(1.2)
        ok(js(c, "__nv.S.proj.id") == x and W(c) == 630 and dirty(c) and dot(c), 'opening it continues its unsaved change, with the dot')
        ctrl(c, 's')
        ok(js(c, FEEDW % json.dumps(x)) == 630 and rec(c, x)['data']['cabinets'][0]['W'] == 630, 'Ctrl+S: saved, and the offer app gets the new quantities at once')
        ok(js(c, "!localStorage.getItem('dbKurejas.wc.' + %s)" % json.dumps(x)), 'saved: its kept copy is gone')
        # Neišsaugoti and delete take the kept copy away too
        set_w(c, 640)
        c.click('.nv-top [data-act=home]'); c.wait("__nv.S.home && !!document.querySelector('.nvh')"); time.sleep(0.4)
        c.click('.nvh-card .prow-main[data-v="y2"]'); time.sleep(0.5)
        ok(layer(c) == 'ask', 'another project from the start screen: asks')
        c.click('#nvf-layer [data-nvf=cancel]'); time.sleep(0.5)
        ok(js(c, "!localStorage.getItem('dbKurejas.wc.y2')") and js(c, "!!localStorage.getItem('dbKurejas.wc.' + %s)" % json.dumps(x)), 'Atšaukti: the unsaved change is still kept')
        c.click('.nvh-card .prow-main[data-v="y2"]'); time.sleep(0.4); c.click('#nvf-layer [data-nvf=drop]'); time.sleep(1.0)
        ok(js(c, "__nv.S.proj.id") == 'y2' and js(c, "!localStorage.getItem('dbKurejas.wc.' + %s)" % json.dumps(x)) and rec(c, x)['data']['cabinets'][0]['W'] == 630, 'Neišsaugoti: its kept copy goes, the saved one stays')
        ok(not errors(c), 'two tabs / feed: no page errors: %s' % errors(c)[:3])

    # ---- 19. Back, then Atšaukti: the browser's history follows the screen
    with Chrome(width=1440, height=900) as c:
        c.goto(URL, wait=2.0)
        js(c, "localStorage.clear(), sessionStorage.clear(), true"); c.goto(URL, wait=2.5)
        c.click('[data-act=psample]'); c.wait("!!__nv.S.proj && !__nv.S.home"); time.sleep(1.2)
        js(c, "(function(){var r=__dbk.lib()[0], d=JSON.parse(JSON.stringify(r.data)); d.id='p2'; d.name='ANTRAS'; d.updated=new Date(Date.now()-864e5).toISOString(); __dbk.libSet(__dbk.lib().concat([__dbk.libRec(d)])); return true})()")
        c.click('.nv-top [data-act=home]'); time.sleep(0.8)
        c.click('.nvh-card .prow-main[data-v="p2"]'); time.sleep(1.2)
        js(c, "__nv.S.picking = false, __nv.render(), true")
        set_w(c, 640)
        for _ in range(4):
            js(c, "history.back(), true"); time.sleep(1.2)
            if layer(c) == 'ask':
                break
        c.click('#nvf-layer [data-nvf=cancel]'); time.sleep(0.8)
        v = js(c, "String((history.state||{}).v||'')")
        want = '"h":1' if js(c, "__nv.S.home") else '"p":"p2"'
        ok(layer(c) == '' and js(c, "__nv.S.proj.id") == 'p2' and want in v, 'Atšaukti: the history step is the screen that stays (%s · %s)' % (want, v[:80]))
        ST = "JSON.stringify({home:__nv.S.home, id:__nv.S.proj.id, W:__nv.S.proj.cabinets[0].W, k:(document.getElementById('nvf-layer')||{getAttribute:function(){return ''}}).getAttribute('data-k')})"
        # Atšaukti took the browser back to the start screen's own step, as if Back had not been pressed: one Forward is the project
        js(c, "history.forward(), true"); time.sleep(1.2)
        st1 = json.loads(js(c, ST))
        js(c, "history.back(), true"); time.sleep(1.2)
        st2 = json.loads(js(c, ST))
        ok(st1 == {'home': False, 'id': 'p2', 'W': 640, 'k': ''} and st2 == {'home': True, 'id': 'p2', 'W': 640, 'k': ''},
           'Forward, then Back: the open project with its change, then the start screen — nothing asked (%s, %s)' % (st1, st2))

    # ---- 20. a narrow screen: the bar fits
    with Chrome(mobile=True, width=390, height=844, dpr=2) as c:
        c.goto(URL, wait=2.0)
        js(c, "localStorage.clear(), true"); c.goto(URL, wait=2.5)
        c.click('[data-act=psample]'); c.wait("!!__nv.S.proj && !__nv.S.home"); time.sleep(1.2)
        js(c, "__nv.S.picking = false, __nv.render(), true"); time.sleep(0.5)
        ok(js(c, "document.documentElement.scrollWidth <= innerWidth + 1"), 'phone: nothing wider than the screen')
        ok(js(c, "(function(){var r=document.getElementById('projname').getBoundingClientRect(), b=document.getElementById('nvf-save').getBoundingClientRect();return r.width>=90&&b.right<=innerWidth})()"), 'phone: the name and 💾 are there')
        c.click('#nvf-file'); time.sleep(0.3)
        ok(js(c, "(function(){var m=document.querySelector('#nvf-layer .nvf-fmenu').getBoundingClientRect();return m.left>=0&&m.right<=innerWidth})()"), 'phone: the menu fits the screen')
        c.shot(os.path.join(SHOTS, 'phone-menu.png'))
        ok(not errors(c), 'phone: no page errors')

    print('file_test: %d checks, %d failed' % (n_ok + len(fails), len(fails)))
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
