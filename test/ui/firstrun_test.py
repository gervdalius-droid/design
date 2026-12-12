#!/usr/bin/env python3
"""The first ten minutes (src/ui/70-firstrun.js and the first-run changes in 00-core, 20-home, 30-editor, 60-make).

    python3 test/ui/firstrun_test.py [url]        default url: the built index.html on the dev server

A new project's first cabinet takes the boards and edge banding of the project edited last in this browser, and the
material suggestions hold what was used there · a preset cabinet is shown by its preset's name, but c.name stays empty
(it goes into the CNC file names) · "Toliau →" walks Dydis → Vidus → Korpusas → Medžiagos → Jungtys → Kraštai → Patikra
and then the check stage · Vidus opens on the drawing · the status says "laukia patvirtinimo", an empty project shows no
error, the stage tabs count only problems · every blocking line on the production page has its own fix button · the
old builder's words are gone · the project name keeps its width at 1024 px.
"""
import os, sys, time, json

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from cdp import Chrome

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8765/index.html'
SHOTS = os.path.join(ROOT, 'scratch', 'firstrun')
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


def text(c, sel):
    return js(c, "(function(){var e=document.querySelector(%s);return e?e.innerText:''})()" % json.dumps(sel))


def errors(c):
    return [l for l in c.drain_logs() if ('[pageerror]' in l or '[error]' in l) and 'Failed to load resource' not in l and 'favicon' not in l]


# an earlier project in this browser, with its materials — what a workshop browser has after the first job
OLD = """(function () { var now = new Date(Date.now() - 3600e3).toISOString();
  var cab = { id: 'oldc1', name: '', type: 'PASTATOMOS', W: 600, H: 720, D: 560, mat: { carc: 'Egger W1000 ST9 18', facade: 'Egger U702 ST9 18', back: 'HDF 3' }, edge: { carc: 'ABS 0.8 W1000', facade: 'ABS 1 U702' }, sections: [] };
  var p = { id: 'oldp1', name: 'SENAS_PROJEKTAS', updated: now, cabinets: [cab] };
  localStorage.setItem('dbKurejas.lib', JSON.stringify([{ id: p.id, name: p.name, updated: now, n: 1, data: p }]));
  localStorage.removeItem('dbKurejas.current'); return true; })()"""


def main():
    os.makedirs(SHOTS, exist_ok=True)
    with Chrome(width=1440, height=900) as c:
        c.goto(URL, wait=2.5)
        js(c, "localStorage.clear(), true")
        js(c, OLD)
        c.goto(URL, wait=2.5)
        c.wait("!!document.querySelector('.nvh')")

        # ---- a new project: no error before anything is done
        c.type('#np-name', 'VIRTUVE_TEST')
        ok(js(c, "document.getElementById('np-m-carc').value") == 'Egger W1000 ST9 18', 'the new project card offers the last project\'s carcass board')
        c.click('.nvh-new [data-act="pcreate"]')
        c.wait("!!document.querySelector('.nvh-pre')")
        st = text(c, '.nv-status')
        ok('klaid' not in st.lower(), 'an empty project shows no error in the status: ' + st)
        ok(js(c, "!document.querySelector('.nv-stage .nv-sb.bad')"), 'no red stage badge before the first cabinet')

        # ---- the first cabinet: preset name shown, c.name empty, materials of the last project
        c.click('.nvh-pre')   # the first preset: Stalčių spintelė
        c.wait("__nv.S.proj.cabinets.length === 1 && !!document.querySelector('.nve-card')")
        time.sleep(0.4)
        cab = js(c, "JSON.parse(JSON.stringify(__nv.S.proj.cabinets[0]))")
        ok(js(c, "(__nv.S.proj.nvMats||{}).eF") == 'ABS 1 U702', 'the project keeps its materials')
        ok(cab.get('name') == '', 'c.name stays empty (it would rename the CNC files): %r' % cab.get('name'))
        ok(cab.get('nvPre') == 'pDrawers', 'the preset is remembered: %r' % cab.get('nvPre'))
        ok('Stalčių spintelė' in text(c, '.nve-card'), 'the strip card says "Stalčių spintelė": ' + text(c, '.nve-card'))
        ok('Stalčių spintelė' in text(c, '.nve-ctitle'), 'the picture title says "Stalčių spintelė"')
        ok(cab['mat'].get('carc') == 'Egger W1000 ST9 18' and cab['mat'].get('facade') == 'Egger U702 ST9 18', 'materials taken from the last project: %r' % cab['mat'])
        ok(cab['edge'].get('carc') == 'ABS 0.8 W1000' and cab['edge'].get('facade') == 'ABS 1 U702', 'edge banding taken from the last project: %r' % cab['edge'])
        ok(js(c, "!__nv.issues().filter(function(x){return x.cab===0}).some(function(x){return /^(mat|edge)\\.(carc|facade)$/.test(x.id)})"), 'no material errors on the first cabinet')
        files = js(c, "__nv.S._info[0].r.panels.map(function(p){return p.name})")
        ok(all(f.startswith('VIRTUVE_TEST_1_') and 'STALCIU' not in f.upper() for f in files if f), 'file names unchanged by the label: %r' % files[:3])
        c.shot(os.path.join(SHOTS, '1-first-cab.png'))

        # ---- the suggestions hold what was used in the other project
        opts = js(c, "[].slice.call(document.querySelectorAll('#dl-mat option')).map(function(o){return o.value})")
        ok('HDF 3' in opts, 'the material suggestions include the old project\'s back board: %r' % opts)

        # ---- "Toliau →": every core topic in order, then the check stage
        seen = [js(c, "__nv.NV.topic")]
        for _ in range(12):
            lab = text(c, '#nve-next')
            if 'patikr' in lab.lower() and 'Toliau' not in lab:
                break
            c.click('#nve-next'); time.sleep(0.35)
            if js(c, "__nv.S.tab") != 'cab':
                break
            seen.append(js(c, "__nv.NV.topic"))
            if seen[-1] == 'inside':
                ok(js(c, "__nv.NV.view") == 'front', 'Vidus opens on the drawing')
                ok(js(c, "!!document.querySelector('.nve-hit')"), 'the sections can be clicked on the drawing')
        ok(seen == ['size', 'inside', 'body', 'mats', 'review'], 'Toliau walks Dydis → Vidus → Korpusas → Medžiagos → Peržiūra: %r' % seen)
        ok(not set(seen) & {'joints', 'edges', 'addons', 'cnc'}, 'optional topics with nothing open are passed by: %r' % seen)
        ok(seen[-1] == 'review', 'the last topic is the review: %r' % seen)
        ok('patikr' in text(c, '#nve-next').lower(), 'the last button leads to the check: ' + text(c, '#nve-next'))
        ok(js(c, "!!document.querySelector('.nvx-first')"), 'the first cabinet has its checklist')
        # a confirmation in the list under the picture goes to Peržiūra, not to the old window
        bad = js(c, "[].map.call(document.querySelectorAll('.nv-app [data-act=jcopen],.nv-app [data-act=ecopen],.nv-app [data-act=jcroom],.nv-app [data-act=ecroom]'),function(e){return e.className+' | '+e.textContent+' | '+(e.closest('[class]').parentNode.className)}).join(' ;; ')")
        ok(not bad and js(c, "!!document.querySelector('[data-nv=rvGo]')"), 'confirmations lead to Peržiūra: %s' % bad)
        c.click('#nve-next'); time.sleep(0.5)
        ok(js(c, "__nv.S.tab") == 'chk', 'after the last topic: the check stage, not the layout (%s)' % js(c, "__nv.S.tab"))

        # ---- wording
        st = text(c, '.nv-status')
        ok('laukia patvirtinimo' in st, 'the status says "laukia patvirtinimo": ' + st)
        ok(js(c, "!document.querySelector('[data-v=cab] .nv-sb') && !document.querySelector('[data-v=res] .nv-sb')"), 'the Spintelės and Gamyba tabs carry no counts')

        # ---- production: each blocking line has its own button
        c.click('[data-act=tab][data-v=res]'); time.sleep(0.8)
        n_li = js(c, "document.querySelectorAll('.nvm-panel .nvm-li').length")
        n_btn = js(c, "document.querySelectorAll('.nvm-panel .nvm-li .nv-btn').length")
        ok(n_li > 0 and n_btn == n_li, 'every blocking line has a fix button (%d lines, %d buttons)' % (n_li, n_btn))
        c.shot(os.path.join(SHOTS, '2-make.png'))
        if n_btn:
            c.click('.nvm-panel .nvm-li .nv-btn'); time.sleep(0.6)
            ok(js(c, "__nv.S.tab") == 'cab' and js(c, "__nv.NV.topic") == 'review', 'the first fix button opens the cabinet\'s Peržiūra (%s / %s)' % (js(c, "__nv.S.tab"), js(c, "__nv.NV.topic")))

        # ---- the TANDEMBOX base and back are 16 mm: with no drawer board named (the old project had none) the check asks for
        #      one (eng.drwMat), and Medžiagos has the field for it
        drw = "__nv.issues().some(function(x){return x.cab===0&&x.id==='eng.drwMat'})"
        ok(js(c, drw), 'the 16 mm drawer board is asked for (TANDEMBOX base / back)')
        js(c, "__nv.go({tab:'cab',sel:0,topic:'mats'}), true"); time.sleep(0.6)
        ok(js(c, "!!document.getElementById('f-c-mat-drawer')"), 'Medžiagos shows the drawer board field')
        c.type('#f-c-mat-drawer', 'Egger W1000 ST9 16'); time.sleep(0.8)
        ok(not js(c, drw) and js(c, "__nv.S.proj.cabinets[0].mat.drawer") == 'Egger W1000 ST9 16', 'named: the drawer board warning is gone')

        # ---- Peržiūra: joints and edges looked at, then confirmed, in one step
        js(c, "__nv.go({tab:'cab',sel:0,topic:'review'}), __nv.NV.rvLook = null, __nv.NV.rvSeen = {}, __nv.render(), true"); time.sleep(0.6)
        ok(js(c, "!!document.querySelector('.nvx-rv [data-nv=rvOk][data-v=joints][disabled]')"), 'Peržiūra: confirming waits until the joints were looked at')
        c.click('[data-nv=rvLook][data-v=joints]'); time.sleep(0.8)
        ok(js(c, "__nv.NV3.joints === true && __nv.NV.topic === 'review'"), 'Peržiūra: "Rodyti modelyje" shows the joints without leaving the step')
        c.click('[data-nv=rvOk][data-v=joints]'); time.sleep(0.5)
        c.click('[data-nv=rvLook][data-v=edges]'); time.sleep(0.8)
        ok(js(c, "__nv.NV3.edges === true"), 'Peržiūra: the edges on the model')
        c.click('[data-nv=rvOk][data-v=edges]'); time.sleep(0.6)
        ok(js(c, "!__nv.issues().some(function(x){return x.cab===0&&x.sev==='todo'})"), 'Peržiūra: both confirmed, nothing waits')
        ok('Viskas tvarkoje' in text(c, '.nv-status'), 'the status: ' + text(c, '.nv-status'))
        # ---- the "Rodyti" menu holds the overlays and angles
        ok(js(c, "!!document.querySelector('.nv3-menu .nv3-pop [data-nv3=dims]') && !!document.querySelector('.nv3-menu .nv3-angles') && !document.querySelector('.nv3-foot [data-nv3]')"), 'Rodyti ▾ holds dimensions, hardware and the angles')

        # ---- the layout's texts no longer name the old builder
        c.click('[data-act=tab][data-v=room]'); time.sleep(0.8)
        body = js(c, "document.body.innerText")
        ok('1 žingsnis' not in body and 'Baldų skirtuk' not in body, 'no old builder words in the layout')

        # ---- 1024 px: the project name keeps its width
        c.resize(1024, 768); c.click('[data-act=tab][data-v=cab]'); time.sleep(0.6)
        w = js(c, "document.getElementById('projname').getBoundingClientRect().width")
        ok(w >= 110, 'the project name field keeps its width at 1024 px (%d px)' % w)
        c.shot(os.path.join(SHOTS, '3-1024.png'))
        c.resize(1600, 900); time.sleep(0.4)
        ok('Nustatymai' in text(c, '.nv-tools'), 'settings is labelled on a wide screen')
        c.shot(os.path.join(SHOTS, '4-1600.png'))

        # ---- the next project: the card asks for the carcass and front boards; the drawer board named here comes along
        #      (20-home.js nvhCarryMats), so its warning does not return in every new project
        c.click('#nvf-save'); time.sleep(0.3)   # saved (15-file.js): the list is what the next project takes its boards from
        ok(js(c, "!__nv.file.dirty()"), 'Išsaugoti: the project is in the list')
        c.click('[data-act=home]'); c.wait("__nv.S.home && !!document.getElementById('np-name')")
        c.type('#np-name', 'VIRTUVE_ANTRA')
        c.click('.nvh-new [data-act="pcreate"]'); c.wait("!!document.querySelector('.nvh-pre')")
        c.click('.nvh-pre'); c.wait("__nv.S.proj.cabinets.length === 1"); time.sleep(0.5)
        m2 = js(c, "__nv.S.proj.cabinets[0].mat")
        ok(js(c, "__nv.S.proj.name") == 'VIRTUVE_ANTRA' and m2.get('drawer') == 'Egger W1000 ST9 16', 'the next project keeps the drawer board: %r' % m2)
        ok(not js(c, drw), 'the next project: no drawer board warning')

        e = errors(c)
        ok(not e, 'no page errors: %r' % e[:3])
    print('%d ok, %d failed' % (n_ok, len(fails)))
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
