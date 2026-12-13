#!/usr/bin/env python3
"""Two computers on one cloud — what a fourth review found (signed in: cloud.js, locks.js, 15-file.js; docs/SAVING.md "Two
computers"). Two Chromes, each its own profile (= two computers, "Jonas" and "Petras"), signed in to a local stand-in for the
workshop's database (cloudmock.py: PostgREST and the lock functions). The page's own workshop-auth.js, cloud.js,
project-lock.js and locks.js run unchanged: only window.WORKSHOP_CLOUD.url points them at the stand-in.

 1. changes made while viewing, kept, saved once the lock is had: they reach the cloud, and "in the cloud" is said only then;
    a save made meanwhile by the other is kept as a version
 2. a save from the other computer is never overwritten unseen: a project opened just after it shows it; a take-over race and
    a save sent late keep the other save as a named version
 3. a project deleted on one computer does not come back from another that had it open untouched; changed there, its Save is
    Save as; a save the delete could not have seen brings it back, said
 4. the cloud's versions are merged, not replaced by the last computer's
 5. view only follows every save of the editor (no dot, nothing to undo into); the editor leaving hands the project over
 6. a duplicated tab is an editor of its own
 7. the session refused (401): sign in again, not "sign out?"
 8. a failure of a sync that started before the Save is not the Save's; the dot's words follow the cloud
 9. a request that hangs does not stop saving
10. the example project: no "updated" for nothing
11. signing out while viewing takes the view-only bar away
Run: python3 test/ui/cloud_test.py   (the page served on 8765, as for the other tests; about 5 minutes; NV_URL=… another copy)
"""
import os, sys, time, json
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(ROOT, 'tools')); sys.path.insert(0, HERE)
from cdp import Chrome
import cloudmock
if os.environ.get('NV_CLOUD'):   # another stand-in with cloudmock's interface (e.g. real Postgres + PostgREST): its file
    import importlib.util
    _spec = importlib.util.spec_from_file_location('nv_cloud', os.environ['NV_CLOUD']); cloudmock = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(cloudmock)

URL = os.environ.get('NV_URL') or 'http://127.0.0.1:8765/index.html'   # NV_URL: a deployed copy (served locally) instead
BLANK = URL.rsplit('/', 1)[0] + '/tools/blank.html'
FAILS = []
N = [0]


def ok(c, msg):
    N[0] += 1
    if not c:
        FAILS.append(msg); print('  FAIL ', msg, flush=True)


def P(*a):
    print(*a, flush=True)


INIT = r"""
window.WORKSHOP_CLOUD = { url: 'http://127.0.0.1:%(port)d' };
try { sessionStorage.setItem('dbKurejas.cloudAsked', '1'); } catch (e) {}
try { if (!localStorage.getItem('cloudtest.seeded')) {
  localStorage.setItem('sb-127-auth-token', JSON.stringify({ access_token: '%(tok)s', token_type: 'bearer', expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 86400 * 30, refresh_token: 'r-%(tok)s', user: { id: '%(uid)s' } }));
  localStorage.setItem('cloudtest.seeded', '1'); } } catch (e) {}
window.__confirms = [];
window.confirm = function (m) { window.__confirms.push(String(m).slice(0, 160)); return true; };
window.__toasts = [];
document.addEventListener('DOMContentLoaded', function () {
  var last = '';
  new MutationObserver(function () {
    var t = document.getElementById('toast'); if (!t || t.hidden) { last = ''; return; }
    var s = t.textContent; if (s === last) return; last = s;
    window.__toasts.push({ s: s, at: Date.now() });
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class'] });
});
"""


def ctrl(c, k):
    p = {"key": k, "code": "Key" + k.upper(), "windowsVirtualKeyCode": ord(k.upper()), "modifiers": 2}
    c.cmd("Input.dispatchKeyEvent", dict(p, type="rawKeyDown")); c.cmd("Input.dispatchKeyEvent", dict(p, type="keyUp"))
    time.sleep(0.5)


class Comp:
    """One computer: a Chrome of its own (its own localStorage, sessionStorage, IndexedDB), signed in to the stand-in."""
    def __init__(self, cloud, tok, uid):
        self.init = INIT % {'port': cloud.port, 'tok': tok, 'uid': uid}
        self.c = Chrome(width=1440, height=900).__enter__()
        self.c.cmd("Page.addScriptToEvaluateOnNewDocument", {"source": self.init})

    def close(self):
        try: self.c.__exit__(None, None, None)
        except Exception: pass

    def J(self, e, a=False):
        v = self.c.eval(e, await_promise=a)
        if isinstance(v, dict) and '__error' in v:
            raise RuntimeError(e[:120] + ' -> ' + str(v['__error'])[:300])
        return v

    def boot(self):
        self.c.goto(URL, wait=0.5); self.c.wait("!!window.__nv && !!window.__dbk && !!window.BuilderCloud", timeout=40); time.sleep(1.5)

    def leave(self):   # the tab closed: the page goes (the lock freed at once, as closing a tab does)
        self.c.goto(BLANK, wait=1.2)

    def sync(self): return self.J("BuilderCloud.sync().then(function(){return BuilderCloud.state()})", True)
    def now(self): return self.J("Date.now()")
    def toasts(self, since=0): return [t['s'] for t in self.J("window.__toasts||[]") if t['at'] >= since]
    def toasts_at(self, since): return [(round((t['at'] - since) / 1000.0, 2), t['s'][:60]) for t in self.J("window.__toasts||[]")][-6:]   # for a failure's message
    def dirty(self): return self.J("__nv.file.dirty()")
    def dot(self): return self.J("(function(){var d=document.getElementById('nvf-dot');return !!d&&d.classList.contains('on')})()")
    def dot_title(self): return self.J("(function(){var d=document.getElementById('nvf-dot');return d?d.title:''})()")
    def W(self): return self.J("__nv.S.proj?__nv.S.proj.cabinets[0].W:null")
    def ro(self): return self.J("!!__nv.S.ro")
    def bar(self): return self.J("(function(){var b=document.querySelector('.pl-bar');return b?b.innerText.replace(/\\s+/g,' '):''})()")
    def asked(self): return self.J("!!document.querySelector('.pl-bg')")
    def layer(self): return self.J("(document.getElementById('nvf-layer')||{getAttribute:function(){return ''}}).getAttribute('data-k')||''")
    def chip(self): return self.J("(function(){var b=[].filter.call(document.querySelectorAll('body > button'),function(x){return /☁/.test(x.textContent)})[0];return b?b.textContent:''})()")
    def rec(self, i): return self.J("__dbk.lib().filter(function(r){return r.id===%s})[0]||null" % json.dumps(i))
    def recW(self, i):
        r = self.rec(i); return r and r['data']['cabinets'][0]['W']
    def card(self, i): return self.J("(function(){var b=document.querySelector('.nvh-card .prow-main[data-v=%s]');return b?b.closest('.nvh-card').innerText.replace(/\\s+/g,' '):''})()" % json.dumps(i))
    def hist(self): return self.J("__nv.NV.hist.past.length")

    def versions(self, i):   # [why, label, W] of this computer's versions
        return self.J("__dbk.VER.get(%s).then(function(l){return l.map(function(v){return [v.why||'', v.label||'', v.data.cabinets[0]?v.data.cabinets[0].W:null]})})" % json.dumps(i), True)

    def set_w(self, v):
        self.J("__nv.S.picking=false, __nv.go({tab:'cab', sel:0}), true"); time.sleep(0.4)
        self.J("(function(){var b=document.querySelector('[data-nv=topic][data-v=size]');if(b)b.click();return true})()"); time.sleep(0.4)
        self.c.type('#f-c-W', str(v)); time.sleep(0.6)

    def save(self):
        self.J("document.activeElement && document.activeElement.blur && document.activeElement.blur(), true"); ctrl(self.c, 's')

    def home(self):
        self.c.click('.nv-top [data-act=home]'); self.c.wait("__nv.S.home && !!document.querySelector('.nvh')"); time.sleep(0.5)

    def open_card(self, i, wait=1.5):
        self.c.click('.nvh-card .prow-main[data-v=%s]' % json.dumps(i)); time.sleep(wait)

    def choose(self, ch):   # the lock's question: copy | view | take | leave
        self.c.wait("!!document.querySelector('.pl-bg [data-c=%s]')" % ch, timeout=8); self.c.click('.pl-bg [data-c=%s]' % ch); time.sleep(1)

    def delete_card(self, i):
        self.c.click('.nvh-card .nvh-dots[data-v=%s]' % json.dumps(i)); time.sleep(0.3)
        self.c.click('.nvh-menu [data-act=pdel]'); time.sleep(0.3); self.c.click('.nvh-menu [data-act=pdel]'); time.sleep(0.8)

    def sample(self):
        self.c.click('[data-act=psample]'); self.c.wait("!!__nv.S.proj && !__nv.S.home", timeout=15); time.sleep(1.5)
        self.J("__nv.S.picking=false, __nv.render(), true"); time.sleep(0.3)
        return self.J("__nv.S.proj.id")

    def errors(self): return [l for l in self.c.drain_logs() if 'rror' in str(l)][:3]


class Env:
    def __enter__(self):
        self.cloud = cloudmock.start()
        self.cloud.user('tokA', 'uid-a', 'Jonas'); self.cloud.user('tokB', 'uid-b', 'Petras')
        self.A = Comp(self.cloud, 'tokA', 'uid-a'); self.B = Comp(self.cloud, 'tokB', 'uid-b')
        return self

    def __exit__(self, *a):
        self.A.close(); self.B.close()
        try: self.cloud.srv.shutdown()
        except Exception: pass

    def W(self, i): return self.cloud.W(i)
    def ver_labels(self, i):
        d = self.cloud.ws_data('builder-ver-' + i) or {}
        return [(v.get('label') or '', (v.get('data') or {}).get('cabinets', [{}])[0].get('W')) for v in (d.get('v') or [])]


def has(ts, s): return any(s in t for t in ts)


def two(e, w=610):   # A makes the example and saves W; B has it from the cloud
    A, B = e.A, e.B
    A.boot(); x = A.sample(); A.set_w(w); A.save(); time.sleep(3)
    B.boot(); B.sync()
    return x


def main():
    P('1. changes made while viewing, then the lock')
    with Env() as e:
        A, B = e.A, e.B; x = two(e)
        ok(e.W(x) == 610, 'A\'s Save reaches the cloud (cloud W %s)' % e.W(x))
        B.open_card(x); B.choose('view')
        ok(B.ro() and 'peržiūra' in B.bar(), 'B opens what A edits: view only (%r)' % B.bar())
        B.set_w(555); B.home()
        ok('neišsaugota' in B.card(x), 'B\'s changes made while viewing are kept: "neišsaugota" (%r)' % B.card(x))
        A.leave(); B.open_card(x, 3)
        ok(not B.ro() and not B.asked() and B.W() == 555 and B.dirty(), 'A gone: B gets the lock, its kept changes on the screen (W %s, dirty %s)' % (B.W(), B.dirty()))
        t = B.now(); B.save(); time.sleep(4)
        ok(e.W(x) == 555, 'B\'s Save reaches the cloud (cloud W %s)' % e.W(x))
        ok(has(B.toasts(t), 'Išsaugota ir debesyje'), '"Išsaugota ir debesyje" said once it is there (%s)' % B.toasts(t))
    with Env() as e:   # the same, A saving 620 meanwhile
        A, B = e.A, e.B; x = two(e)
        B.open_card(x); B.choose('view'); B.set_w(555); B.home()
        A.set_w(620); A.save(); time.sleep(3); A.leave()
        B.open_card(x, 3)
        ok(B.W() == 555 and B.dirty(), 'A saved 620 meanwhile: B\'s kept changes stay on its screen (W %s)' % B.W())
        t = B.now(); B.save(); time.sleep(4)
        v = B.versions(x)
        ok(e.W(x) == 555 and B.recW(x) == 555, 'B\'s Save is the project, here and in the cloud (cloud %s, list %s)' % (e.W(x), B.recW(x)))
        ok(any(l == 'Išsaugota kitur' and w == 620 for _, l, w in v), 'A\'s 620 kept on B as a named version (%s)' % v)

    P('2. a save from the other computer is not overwritten unseen')
    with Env() as e:   # opened just after the other saved it, before this computer's next sync
        A, B = e.A, e.B; x = two(e)
        A.home(); B.open_card(x, 2.5)
        ok(not B.ro(), 'A on its start screen: B edits')
        B.set_w(650); B.save(); time.sleep(3); B.home()
        ok(e.W(x) == 650, 'B\'s 650 in the cloud (%s)' % e.W(x))
        before = A.recW(x); t = A.now(); A.open_card(x, 4)
        ok(A.W() == 650 and not A.dirty() and not A.dot(), 'A opens it: the newest save (W %s, list had %s), no dot' % (A.W(), before))
        if before == 610:
            ok(has(A.toasts(t), 'Atnaujinta'), 'said: updated from another computer (%s)' % A.toasts(t))
            ok(any(w == 610 for _, _, w in A.versions(x)), 'what A showed is a version (%s)' % A.versions(x))   # (the same as the last automatic one: that one)
        A.set_w(700); A.save(); time.sleep(3)
        ok(e.W(x) == 700, 'A\'s Save on top of it (%s)' % e.W(x))
    with Env() as e:   # a take-over race: both change it, A saves before it is told (B untouched would simply follow A's save)
        A, B = e.A, e.B; x = two(e)
        B.open_card(x); B.choose('take')
        ok(not B.ro(), 'B takes it over')
        B.set_w(705); A.set_w(700); A.save(); time.sleep(3)
        ok(e.W(x) == 700, 'A, not told yet, saves: it reaches the cloud (%s)' % e.W(x))
        B.set_w(710); t = B.now(); B.save(); time.sleep(4)
        v = B.versions(x)
        ok(e.W(x) == 710, 'B\'s later Save is the project (%s)' % e.W(x))
        ok(any(l == 'Išsaugota kitur' and w == 700 for _, l, w in v), 'A\'s 700 is kept as a named version (%s)' % v)
        ok(has(B.toasts(t), 'kitame kompiuteryje') or has(B.toasts(t), 'kitas langas ar kompiuteris'), 'and said (%s)' % B.toasts(t))
    with Env() as e:   # a save sent late (B cut off), older than the other's
        A, B = e.A, e.B; x = two(e)
        A.home(); B.open_card(x, 2.5)
        e.cloud.fail(r'builder_projects', status=503, who='Petras')
        B.set_w(650); t = B.now(); B.save(); time.sleep(3)
        ok(e.W(x) == 610 and has(B.toasts(t), 'nepavyko'), 'B cut off: not in the cloud, and said (%s)' % B.toasts(t))
        B.home(); time.sleep(1); A.open_card(x, 3); A.set_w(700); A.save(); time.sleep(3)
        t = B.now(); e.cloud.clear_fail(); B.sync(); time.sleep(1)   # counted from before the cloud is back (a sync already starting may take it)
        v = B.versions(x)
        ok(e.W(x) == 700 and B.recW(x) == 700, 'B back: A\'s later save stays the project (cloud %s, B\'s list %s)' % (e.W(x), B.recW(x)))
        ok(any(l == 'Išsaugota šiame kompiuteryje' and w == 650 for _, l, w in v), 'B\'s 650 kept as a named version (%s)' % v)
        ok(has(B.toasts(t), 'išsaugotas vėliau'), 'and said (%s)' % B.toasts(t))

    P('3. deletes')
    with Env() as e:
        A, B = e.A, e.B; x = two(e)
        A.home(); B.open_card(x, 2.5)
        A.delete_card(x); A.sync()
        ok(e.cloud.row(x)['deleted'], 'A deletes it: deleted in the cloud')
        B.sync(); time.sleep(0.5)
        ok(B.rec(x) is None and not B.dirty() and not B.dot(), 'B had it open, untouched: gone from its list, no dot')
        B.home(); B.sync(); A.sync()
        ok(not B.card(x) and A.rec(x) is None and e.cloud.row(x)['deleted'], 'it does not come back (B card %r, A %s)' % (B.card(x), A.rec(x)))
    with Env() as e:   # changed on B when deleted: Save is Save as
        A, B = e.A, e.B; x = two(e)
        A.home(); B.open_card(x, 2.5); B.set_w(640)
        A.delete_card(x); A.sync(); B.sync(); time.sleep(0.5)
        ok(B.rec(x) is None and B.dirty(), 'B changed it: its changes stay on the screen')
        B.save(); time.sleep(0.6)
        ok(B.layer() == 'as', 'B\'s Save is Save as (%r)' % B.layer())
    with Env() as e:   # a save the delete could not have seen
        A, B = e.A, e.B; x = two(e)
        A.home(); B.open_card(x, 2.5)
        e.cloud.fail(r'builder_projects', status=503, who='Petras')
        B.set_w(650); B.save(); time.sleep(3)
        A.delete_card(x); A.sync()
        t = B.now(); e.cloud.clear_fail(); B.sync(); time.sleep(1)   # counted from before the cloud is back (a sync already starting may take it)
        r = e.cloud.row(x)
        ok(not r['deleted'] and e.W(x) == 650, 'B\'s save made after what A had: the project comes back (deleted %s, W %s)' % (r['deleted'], e.W(x)))
        ok(has(B.toasts(t), 'grąžino'), 'said (%s; all, s from then: %s; B\'s requests: %s)' % (B.toasts(t), B.toasts_at(t), [l['m'] + ' ' + l['path'][:40] + ' ' + str(l['status']) for l in e.cloud.entries(who='Petras')][-8:]))
        A.sync(); ok(A.recW(x) == 650, 'A has it again (%s)' % A.recW(x))

    P('4. versions')
    with Env() as e:
        A, B = e.A, e.B; x = two(e)
        A.J("__dbk.VER.snap(__nv.S.proj, 'A VERSIJA', '').then(function(){return 1})", True); time.sleep(5.5)
        ok(('A VERSIJA', 610) in e.ver_labels(x), 'A\'s named version in the cloud (%s)' % e.ver_labels(x)[:4])
        A.home(); B.open_card(x, 2.5); B.set_w(620); B.save(); time.sleep(6.5)
        lv = e.ver_labels(x)
        ok(('A VERSIJA', 610) in lv and any(w == 620 for _, w in lv), 'B saved: the cloud has A\'s versions and B\'s (%s)' % lv[:5])

    P('5. view only follows; the editor leaving hands it over')
    with Env() as e:
        A, B = e.A, e.B; x = two(e)
        B.open_card(x); B.choose('view')
        for w in (620, 630, 640):
            A.set_w(w); A.save(); time.sleep(3); B.sync(); time.sleep(0.6)
            ok(B.W() == w and not B.dirty() and not B.dot() and B.hist() == 0, 'A saves %d: B shows it, no dot, nothing to undo into (W %s, dirty %s, undo %s)' % (w, B.W(), B.dirty(), B.hist()))
        t = B.now(); A.home()
        end = time.time() + 35
        while time.time() < end and B.ro(): time.sleep(1)
        ok(not B.ro() and not B.bar(), 'A goes to its start screen: B edits (ro %s, bar %r)' % (B.ro(), B.bar()))
        ok(has(B.toasts(t), 'baigė redaguoti'), 'said (%s)' % B.toasts(t))
        B.set_w(650); B.save(); time.sleep(3.5)
        ok(e.W(x) == 650, 'and B\'s Save reaches the cloud (%s)' % e.W(x))

    P('6. a duplicated tab')
    with Env() as e:
        from file2_test import Tab
        A = e.A; A.boot(); x = A.sample(); time.sleep(1)
        ss = A.J("JSON.stringify({d:sessionStorage.getItem('hub.lockdev.v1'),t:sessionStorage.getItem('dbKurejas.tabId'),p:sessionStorage.getItem('dbKurejas.tab')})")
        T = Tab(A.c)
        T.cmd("Page.addScriptToEvaluateOnNewDocument", {"source": A.init})
        T.cmd("Page.addScriptToEvaluateOnNewDocument", {"source": "try{if(!sessionStorage.getItem('dup')){var o=%s;sessionStorage.setItem('hub.lockdev.v1',o.d);sessionStorage.setItem('dbKurejas.tabId',o.t);sessionStorage.setItem('dbKurejas.tab',o.p);sessionStorage.setItem('dup','1')}}catch(e){}" % ss})
        T.goto(URL, wait=4)
        d0, d1 = json.loads(ss)['d'], T.eval("sessionStorage.getItem('hub.lockdev.v1')")
        ok(d1 and d1 != d0, 'the duplicate has a lock device of its own (%s / %s)' % (d0, d1))
        ok(T.eval("!!document.querySelector('.pl-bg')"), 'and is asked: the project is open in another window')
        T.close(); time.sleep(1.5)
        l = e.cloud.lock_of(x)
        ok(l and l.get('device') == d0, 'closing the duplicate leaves the first tab\'s lock (%s)' % (l and l.get('device')))

    P('7. the session refused')
    with Env() as e:
        B = e.B; B.boot()
        e.cloud.fail(r'builder_projects', status=401, who='Petras')
        st = B.sync(); time.sleep(0.5)
        ok(st == 'off' and 'iš naujo' in B.chip(), 'a 401: the chip says sign in again (%s, %r)' % (st, B.chip()))
        B.c.click('body > button.nv-cloudchip') if B.J("!!document.querySelector('body > button.nv-cloudchip')") else B.J("[].filter.call(document.querySelectorAll('body > button'),function(x){return /☁/.test(x.textContent)})[0].click(), true")
        time.sleep(1)
        ok(B.J("window.__confirms.length") == 0, 'clicking it does not ask "sign out?" (%s)' % B.J("window.__confirms"))
        ok('Kas jūs' in B.J("document.body.innerText") or 'Prisijungti' in B.J("document.body.innerText"), 'it offers the sign-in')

    P('8. a failure before the Save is not the Save\'s')
    with Env() as e:
        A, B = e.A, e.B; x = two(e); A.home(); B.open_card(x, 2.5)
        e.cloud.fail(r'^GET builder_projects\?select=id,name,n,updated_at,deleted$', status=500, delay=4, times=1, who='Petras')
        B.J("BuilderCloud.sync(), true"); time.sleep(0.3)
        B.set_w(650); t = B.now(); B.save(); time.sleep(7)
        ts = B.toasts(t)
        ok(e.W(x) == 650 and not has(ts, 'nepavyko') and has(ts, 'Išsaugota ir debesyje'), 'the sync running before the Save fails: not said of the Save; the Save reaches the cloud, said (%s)' % ts)
        ok('debesyje' in B.dot_title() and 'nepasiekiamas' not in B.dot_title(), 'the dot\'s words: in the cloud (%r)' % B.dot_title())

    P('9. a request that hangs')
    with Env() as e:
        A, B = e.A, e.B; x = two(e); A.home(); B.open_card(x, 2.5)
        e.cloud.fail(r'^GET builder_projects\?select=id,name,n,updated_at,deleted$', status=None, delay=45, times=1, who='Petras')
        B.set_w(660); t = B.now(); B.save(); time.sleep(34)
        ok(has(B.toasts(t), 'nepavyko'), 'no answer in 30 s: said (%s)' % B.toasts(t))
        B.set_w(670); t = B.now(); B.save(); time.sleep(4)
        ok(e.W(x) == 670 and has(B.toasts(t), 'Išsaugota ir debesyje') and not has(B.toasts(t), 'nepasiekiamas'), 'the next Save is not stopped by it, and says so (cloud %s, %s)' % (e.W(x), B.toasts(t)))

    P('10. the example project')
    with Env() as e:
        B = e.B; B.boot(); t = B.now(); x = B.sample(); time.sleep(3)
        ok(not has(B.toasts(t), 'Atnaujinta') and not any(y == 'prieš atnaujinant iš debesies' for y, _, _ in B.versions(x)), 'no "updated" for nothing (%s)' % B.toasts(t))

    P('11. signing out while viewing')
    with Env() as e:
        A, B = e.A, e.B; x = two(e)
        B.open_card(x); B.choose('view')
        B.J("WorkshopAuth.logout(), true"); time.sleep(1.5)
        ok(not B.ro() and not B.bar(), 'the view-only bar goes (ro %s, bar %r)' % (B.ro(), B.bar()))

    P('cloud_test: %d checks, %d failed' % (N[0], len(FAILS)))
    sys.exit(1 if FAILS else 0)


if __name__ == '__main__':
    main()
