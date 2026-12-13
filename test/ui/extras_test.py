#!/usr/bin/env python3
"""test/ui/extras_test.py — an extra board with joints (Priedai → "＋ Plokštė su jungtimis") in the 3-D picture and in Priedai,
driven in headless Chrome.

    python3 test/ui/extras_test.py
    NV_URL=http://127.0.0.1:8793/index.html python3 test/ui/extras_test.py

What it checks
  1. its card     clicked in 3-D, the board has a card of its own: its name, "Papildoma plokštė", its size as its settings
                  name it (length × width × thickness, for every way it lies), how many alike, how it is used in the picture
                  (drag, an edge, Shift, its joints), its settings and removing it — not a shelf's "Visi nustatymai → Vidus"
  2. settings     "Plokštės nustatymai →" opens Priedai with this board's card in view and lit; from the expanded 3-D view too
  3. show in 3-D  its card in Priedai says what kind of part it is and shows it in the picture: 3-D, the board marked, its card open
  4. remove       "Pašalinti" removes it and the message brings it back
  5. once used    after the first drag the card says how in one line
  6. others       the card of a cabinet part is as it was; no page errors
The dev server must be running (python3 tools/serve.py). Exit code 1 on any failure.
"""
import json, os, sys, time

R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(R, "tools"))
from cdp import Chrome  # noqa: E402

URL = os.environ.get("NV_URL", "http://127.0.0.1:8765/index.html")
FAIL, DONE = [], [0]


def ok(cond, what):
    DONE[0] += 1
    if not cond:
        FAIL.append(what)
        print("  FAIL  " + what)
    return cond


def js(c, expr):
    v = c.eval(expr)
    if isinstance(v, dict) and "__error" in v:
        raise RuntimeError("js: %s\n   in: %s" % (v["__error"], expr[:300]))
    return v


def J(c, expr):
    return json.loads(js(c, "JSON.stringify((function(){return %s})())" % expr))


def errors(c):
    return [l for l in c.drain_logs() if "favicon" not in l and ("[pageerror]" in l or "[error]" in l)]


def card(c):
    """the open part card: its title, its line under the title, whether it is a board's own, its buttons"""
    return J(c, """(function(){var d=document.querySelector('.nvp-card');if(!d)return null;
      return {title:d.querySelector('.nvp-h b').textContent,sub:(d.querySelector('.nvp-h small')||{}).textContent||'',x:d.classList.contains('nvp-x'),
        how:d.querySelectorAll('.nvp-how li').length,short:!!d.querySelector('.nvp-how.short'),how_text:(d.querySelector('.nvp-how')||{}).textContent||'',
        acts:[].map.call(d.querySelectorAll('[data-nvp]'),function(b){return b.getAttribute('data-nvp')})}})()""")


def xy(c, expr):
    """the screen point of the middle of a built part (expr: a test on the part q)"""
    return J(c, """(function(){var N=__nv.NV3,T=N.T,r=__nv.info()[__nv.S.sel].r,p=r.panels.filter(function(q){return %s})[0];if(!p)return null;
      var pl=p.place,m=[0,1,2].map(function(i){return pl.o[i]+pl.u[i]*p.L/2+pl.v[i]*p.W/2-pl.n[i]*p.T/2});
      N.root.updateMatrixWorld(true);var v=new T.Vector3(m[0],m[1],m[2]).applyMatrix4(N.root.matrixWorld).project(N.cam),rc=N.R.domElement.getBoundingClientRect();
      return [rc.left+(v.x+1)/2*rc.width,rc.top+(1-v.y)/2*rc.height]})()""" % expr)


def click_part(c, expr):
    p = xy(c, expr)
    if not p:
        return False
    c.click_at(p[0], p[1], pause=0.5)
    return True


def board_set(c, xi, **kv):
    js(c, "(function(){var x=__nv.cur().extras[%d];Object.assign(x,%s);__dbk.save();__nv.render()})()" % (xi, json.dumps(kv)))
    time.sleep(0.5)


def show_from_addons(c, xi):
    """Priedai → its card → "Rodyti 3D vaizde": the picture, the board marked, its card open"""
    js(c, "__nv.go({topic:'addons'})"); time.sleep(0.3)
    c.click('[data-nvx3="%d"]' % xi)
    return c.wait("!!document.querySelector('.nvp-card.nvp-x')", timeout=8)


def main():
    with Chrome(1440, 900) as c:
        c.goto(URL)
        js(c, "localStorage.removeItem('dbKurejas.xdragUsed')")
        try:
            c.click_text("Dirbti be prisijungimo")
        except Exception:
            pass
        c.click_text("Atidaryti pavyzdį")
        c.wait("window.__nv && __nv.S.proj && __nv.S.proj.cabinets.length === 3")
        time.sleep(0.4)
        js(c, "__nv.S.lang='lt';__nv.render()")
        n0 = J(c, "__nv.cur().extras.length")
        js(c, "__nv.go({topic:'addons'})"); time.sleep(0.3)
        c.click('[data-act="addx"][data-v="board"]'); time.sleep(0.4)
        xi = J(c, "__nv.cur().extras.length-1")
        ok(xi == n0 and J(c, "__nv.cur().extras[%d].kind" % xi) == "board", "a board with joints is added")
        board_set(c, xi, at="L", z=450)
        X = "q.xi===%d&&!q.xrep" % xi

        print("1. its card")
        js(c, "__nv.NV.view='3d';__nv.render()")
        c.wait("__nv.NV3 && __nv.NV3.root && __nv.NV3.cam && (__nv.NV3.pick||[]).length > 5", timeout=20); time.sleep(1.0)
        ok(click_part(c, X), "the board is in the picture")
        k = card(c)
        ok(k and k["x"], "a click on it opens its own card")
        if k:
            nm = J(c, "__nv.cur().extras[%d].name" % xi)
            ok(k["title"] == nm, "the card is called by the board's name (%r, not a shelf): %r" % (nm, k["title"]))
            ok(k["sub"].startswith("Papildoma plokštė · 300 × 535 × 18 mm"), "… an extra board, its length × width × thickness as its settings say: %r" % k["sub"])
            ok(k["how"] == 4 and not k["short"] and "Tempkite" in k["how_text"] and "Shift" in k["how_text"] and "konfirmatai" in k["how_text"],
               "… how it is used: drag, an edge, Shift, its joints (%d rows)" % k["how"])
            ok("xset" in k["acts"] and "xrm" in k["acts"] and not any(a.startswith("go:") for a in k["acts"]), "… its settings and removing it, not a shelf's settings: %r" % k["acts"])
            ok("edges" in k["acts"] and "sketch" in k["acts"] and any(a.startswith("grain:") for a in k["acts"]), "… edges, drawing on it and its grain stay")
        ok(J(c, "!!__nv.NV3.mark"), "the board is marked in the picture")

        print("2. settings")
        js(c, "__nv.go({topic:'size'})"); time.sleep(0.3)
        if not card(c):
            click_part(c, X)
        c.click('.nvp-card [data-nvp="xset"]'); time.sleep(0.9)
        ok(not card(c), "the card closes")
        ok(J(c, "__nv.NV.topic") == "addons" and J(c, "__nv.NV.view") == "3d", "Priedai opens; the picture stays 3-D")
        vis = J(c, """(function(){var e=document.getElementById('nvt-x-%d');if(!e)return null;var s=e.parentElement;
          while(s&&s!==document.body&&!(s.scrollHeight>s.clientHeight+2&&/(auto|scroll)/.test(getComputedStyle(s).overflowY)))s=s.parentElement;
          var a=e.getBoundingClientRect(),b=(s&&s!==document.body?s:document.documentElement).getBoundingClientRect();
          return {top:a.top-b.top,h:b.height,lit:e.classList.contains('nv-flash')}})()""" % xi)
        ok(vis and 0 <= vis["top"] < vis["h"] * 0.5, "this board's card is brought into view: %r" % vis)
        ok(vis and vis["lit"], "… and lit")
        ok(J(c, "__nv.NV3.mark && __nv.NV3.markPart && __nv.NV3.markPart.name") == J(c, "__nv.info()[__nv.S.sel].r.panels.filter(function(q){return %s})[0].name" % X),
           "… and the board is lit in the picture as long")
        time.sleep(1.6)
        ok(not J(c, "!!__nv.NV3.mark"), "… then no longer")
        top = J(c, "document.querySelector('#nvt-x-%d .nvt-x-top').textContent" % xi)
        ok(top.startswith("Plokštė su jungtimis") and "Rodyti 3D vaizde" in top, "its card in Priedai says what kind of part it is: %r" % top)
        ok(J(c, "document.querySelectorAll('#nvt-x-%d .nvt-x-how .nvp-how li').length" % xi) == 4, "… and how it is used in the picture")
        ids = J(c, "[].map.call(document.querySelectorAll('[id^=\"nvt-x-\"]'),function(e){return e.id})")
        ok(len(ids) == len(set(ids)) and "nvt-x-%d" % xi in ids, "each extra part's card has its own id: %r" % ids)
        # from the expanded 3-D view
        js(c, "__nv.NV3.full=true;__nv.render()"); time.sleep(0.8)
        click_part(c, X)
        if ok(card(c) and card(c)["x"], "expanded: its card opens"):
            c.click('.nvp-card [data-nvp="xset"]'); time.sleep(0.8)
            ok(not J(c, "__nv.NV3.full") and J(c, "__nv.NV.topic") == "addons" and J(c, "!!document.getElementById('nvt-x-%d')" % xi),
               "expanded: the view steps back so its card in Priedai is seen")

        print("3. show in 3-D")
        js(c, "__nv.NV.view='front';__nv.render()"); time.sleep(0.4)
        ok(show_from_addons(c, xi), "\"Rodyti 3D vaizde\" opens its card")
        ok(J(c, "__nv.NV.view") == "3d" and J(c, "!!__nv.NV3.mark"), "… in the 3-D picture, the board marked")
        k = card(c)
        ok(k and k["title"] == J(c, "__nv.cur().extras[%d].name" % xi), "… the card of this board")
        # every way it lies: the size in its settings' own words; how many alike; its joints
        board_set(c, xi, **{"or": "V", "L": 600, "W": 400})
        show_from_addons(c, xi); k = card(c)
        ok(k and "600 × 400 × 18 mm" in k["sub"], "as a side: length (up) × width (depth) × thickness: %r" % (k and k["sub"]))
        board_set(c, xi, **{"or": "F", "L": 500, "W": 300})
        show_from_addons(c, xi); k = card(c)
        ok(k and "500 × 300 × 18 mm" in k["sub"], "as a back: length × width (up) × thickness: %r" % (k and k["sub"]))
        board_set(c, xi, **{"or": "H", "L": 300, "W": 535, "n": 3, "step": 200, "join": "none"})
        show_from_addons(c, xi); k = card(c)
        ok(k and "300 × 535 × 18 mm · 3 vienodos" in k["sub"], "three alike are said: %r" % (k and k["sub"]))
        ok(k and "Be jungčių" in k["how_text"], "no joints are said: %r" % (k and k["how_text"][-60:]))
        board_set(c, xi, n=1, join="confirmat")
        js(c, "__nv.S.lang='en';__nv.render()")
        show_from_addons(c, xi); k = card(c)
        ok(k and k["sub"].startswith("Extra board · 300 × 535 × 18 mm") and "xset" in k["acts"] and "Drag it" in k["how_text"],
           "in English: %r" % (k and k["sub"]))
        ok(J(c, "document.querySelector('.nvp-card [data-nvp=\"xset\"]').textContent") == "Board settings →", "… \"Board settings →\"")
        js(c, "__nv.S.lang='lt';__nv.render()")

        print("4. remove")
        show_from_addons(c, xi)
        c.click('.nvp-card [data-nvp="xrm"]'); time.sleep(0.6)
        ok(J(c, "__nv.cur().extras.length") == xi and not card(c), "\"Pašalinti\" removes it")
        ok(J(c, "!!document.querySelector('#toast:not([hidden]) .toast-act')"), "… and offers to bring it back")
        c.click('#toast .toast-act'); time.sleep(0.6)
        ok(J(c, "__nv.cur().extras.length") == xi + 1 and J(c, "__nv.cur().extras[%d].kind" % xi) == "board", "… which brings it back")

        print("5. once used")
        js(c, "__nv.go({topic:'size'})"); time.sleep(0.3)
        js(c, "__nv.NV.view='3d';__nv.render()"); time.sleep(0.8)
        ok(not J(c, "localStorage.getItem('dbKurejas.xdragUsed')"), "not dragged yet")
        p = xy(c, X); x0 = J(c, "JSON.stringify(__nv.cur().extras[%d])" % xi)
        c.drag(p[0], p[1], p[0], p[1] - 70, steps=14); time.sleep(0.9)
        ok(J(c, "JSON.stringify(__nv.cur().extras[%d])" % xi) != x0, "a drag moves it")
        ok(J(c, "localStorage.getItem('dbKurejas.xdragUsed')") == "1", "… and is remembered")
        click_part(c, X); k = card(c)
        ok(k and k["x"] and k["short"] and k["how"] == 2, "now its card says how in one line (and its joints): %r" % (k and k["how_text"]))

        print("6. others")
        js(c, "(function(){var d=document.querySelector('.nvp-card [data-nvp=close]');if(d)d.click()})()"); time.sleep(0.2)
        ok(click_part(c, "q.role==='KAIRE'"), "the left side is in the picture")
        k = card(c)
        ok(k and not k["x"] and k["title"] == "Kairys šonas" and "go:body" in k["acts"] and k["how"] == 0, "a cabinet part's card is as it was: %r" % (k and [k["title"], k["acts"]]))
        e = errors(c)
        ok(not e, "no page errors: %r" % e[:3])
    print("extras_test: %d checks, %d failed" % (DONE[0], len(FAIL)))
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
