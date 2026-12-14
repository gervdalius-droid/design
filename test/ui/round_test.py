#!/usr/bin/env python3
"""test/ui/round_test.py — a rounded end (75-round.js, round_patches.py): an open end unit whose top, bottom and shelves are a
quarter round seen from above, driven in headless Chrome.

    python3 test/ui/round_test.py
    NV_URL=http://127.0.0.1:8793/index.html python3 test/ui/round_test.py
    NV_SHOTS=/some/dir python3 test/ui/round_test.py      also saves pictures of the views

What it checks
  1. the chooser   "Apvali galinė lentyna" among the wall cabinets and among the base ones, each with its own picture
  2. the preset    a 3-D construction rounded on the right: that side and the front off, two fixed shelves; the top, the bottom
                   and the shelves have the curve as their outline, a router path outside it and the curve banded; no warning
                   that a board sticks out
  3. 3-D view      the rounded boards are drawn as their outline, not as boxes
  4. Shape         the Size topic has it: the right corner chosen, the radius empty (330 shown); the left corner moves the curve and
                   switches the boards over (and says so); a radius of 150 rounds only that much; square puts back the board it switched off
  5. the room      placed on a wall: its footprint on the plan and its boards in the 3-D room follow the curve
  6. drawings      the cabinet sheet draws the curve; the part sheet of a shelf draws its outline over the blank, R330 and a note
  7. no page errors
The dev server must be running (python3 tools/serve.py). Exit code 1 on any failure.
"""
import json, os, sys, time

R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(R, "tools"))
from cdp import Chrome  # noqa: E402

URL = os.environ.get("NV_URL", "http://127.0.0.1:8765/index.html")
SHOTS = os.environ.get("NV_SHOTS")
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


def shot(c, name):
    if SHOTS:
        os.makedirs(SHOTS, exist_ok=True)
        c.shot(os.path.join(SHOTS, name + ".png"))


PARTS = """(function(){var r=__nv.info()[__nv.S.sel].r;return {warn:r.warnings,parts:r.panels.map(function(p){
  var pa=(p.paths||[]).filter(function(q){return q.name==='APVALINIMAS'})[0];
  return {role:p.role,L:p.L,W:p.W,n:p.outline?p.outline.length:0,r:p.arc?p.arc.r:0,eb:p.arc?p.arc.eb:'',path:pa?pa.pts.length:0,depth:pa?pa.depth:0,T:p.T}})}})()"""


def board_on(c):
    return J(c, "(function(){var b=__nv.cur().box.boards,o={};Object.keys(b).forEach(function(k){o[k]=!!b[k].on});return o})()")


def toast(c):
    return J(c, "(document.getElementById('toast')||{}).textContent||''")


def main():
    with Chrome(1440, 900) as c:
        c.goto(URL, wait=1.5)
        js(c, "localStorage.clear()")
        c.goto(URL, wait=2)
        c.type("#np-name", "APVALI", commit=False)
        c.key("Enter")
        c.wait("window.__nv && __nv.S.proj && !__nv.S.home")
        time.sleep(0.4)
        js(c, "__nv.S.lang='lt';__nv.render()")
        time.sleep(0.3)

        print("1. the chooser")
        cards = J(c, """[].map.call(document.querySelectorAll('.nvh-pre[data-nv=nvhPreset]'),function(b){var k=__dbk.PRESETS[+b.getAttribute('data-i')].k;
          if(k!=='pRoundW'&&k!=='pRoundB')return null;var g=b.closest('.nvh-grp'),h=g&&g.querySelector('h3 b');
          return {k:k,i:+b.getAttribute('data-i'),grp:h?h.textContent:'',name:b.querySelector('b').textContent,paths:b.querySelectorAll('.nvh-pre-ico svg path').length,
            size:b.querySelector('small').textContent,d:(b.querySelector('.nvh-pre-d')||{}).textContent||''}}).filter(Boolean)""")
        byk = dict((x["k"], x) for x in cards)
        ok(set(byk) == {"pRoundW", "pRoundB"}, "both rounded end shelves are offered: %r" % [x["k"] for x in cards])
        ok(byk.get("pRoundW", {}).get("grp") == "Viršutinės" and byk.get("pRoundB", {}).get("grp") == "Apatinės",
           "… the wall one among Viršutinės, the base one among Apatinės: %r" % [(x["k"], x["grp"]) for x in cards])
        ok(all(x["name"] == "Apvali galinė lentyna" and x["paths"] == 4 and x["d"] for x in cards), "… called so, with a picture of curved shelves and a line on what it is: %r" % cards)
        ok("330" in byk.get("pRoundW", {}).get("size", "") and "560" in byk.get("pRoundB", {}).get("size", ""), "… and their sizes: %r" % [x["size"] for x in cards])
        shot(c, "1-chooser")

        print("2. the preset")
        c.click('[data-nv=nvhPreset][data-i="%d"]' % byk["pRoundW"]["i"], pause=2.5)
        c.wait("__nv.S.proj.cabinets.length === 1 && __nv.info() && __nv.info()[0]", timeout=10)
        cab = J(c, "(function(){var k=__nv.cur();return {kind:k.kind,type:k.type,W:k.W,D:k.D,round:k.box.round,space:k.box.space&&k.box.space.fill}})()")
        ok(cab["kind"] == "box" and cab["type"] == "PAKABINAMOS" and cab["round"]["side"] == "R", "a 3-D construction hung on the wall, rounded on the right: %r" % cab)
        ok(cab["space"] and cab["space"].get("in") == "shelves" and cab["space"].get("n") == 2 and cab["space"].get("adj") is False, "… two fixed shelves: %r" % cab["space"])
        on = board_on(c)
        ok(not on["right"] and not on["front"] and on["left"] and on["back"] and on["top"] and on["bottom"], "… the right side and the front off, the rest on: %r" % on)
        b = J(c, PARTS)
        rnd = [p for p in b["parts"] if p["n"]]
        ok(sorted(p["role"] for p in rnd) == ["DUGNAS", "LENTYNA", "LENTYNA", "VIRSUS"], "the top, the bottom and both shelves are rounded: %r" % [p["role"] for p in b["parts"]])
        ok(all(p["r"] == 330 and p["n"] > 20 and p["path"] > 10 and p["depth"] == p["T"] - 2 and p["eb"] for p in rnd), "… R330, a curve of many points, a router path through but 2 mm, the curve banded: %r" % rnd)
        ok(not [w for w in b["warn"] if "kyšo" in w] and [w for w in b["warn"] if "apvalinimas R330" in w], "no board sticks out; one note on routing the curve: %r" % [w for w in b["warn"] if "apval" in w or "kyšo" in w])

        print("3. 3-D view")
        js(c, "__nv.NV.view='3d';__nv.render()")
        c.wait("__nv.NV3 && __nv.NV3.root && (__nv.NV3.pick||[]).length > 3", timeout=20)
        time.sleep(1.0)
        g = J(c, "(function(){var n={ext:0,box:0};__nv.NV3.root.traverse(function(o){if(o.isMesh&&o.geometry){if(o.geometry.type==='ExtrudeGeometry')n.ext++;else if(o.geometry.type==='BoxGeometry')n.box++;}});return n})()")
        ok(g["ext"] >= 4, "the four rounded boards are drawn as their outline: %r" % g)
        shot(c, "3-view3d")

        print("4. Shape")
        js(c, "__nv.go({topic:'bx-dims'})")
        time.sleep(0.5)
        sh = J(c, """(function(){var g=document.getElementById('nr-shape');if(!g)return null;var i=document.getElementById('f-c-box-round-r');
          return {title:g.querySelector('h4').textContent,on:[].map.call(g.querySelectorAll('[data-nv=nrSide].on'),function(b){return b.getAttribute('data-v')}),
            n:g.querySelectorAll('[data-nv=nrSide]').length,r:i?i.value:null,ph:i?i.placeholder:null,note:(g.querySelector('.nv-hint')||{}).textContent||''}})()""")
        ok(sh and sh["title"].startswith("Forma") and sh["n"] == 3 and sh["on"] == ["R"], "the Size topic has Shape: square, left, right — right chosen: %r" % sh)
        ok(sh and sh["r"] == "" and sh["ph"] == "330" and "R330" in sh["note"], "… the radius empty, 330 shown, and what it does: %r" % sh)
        shot(c, "4-shape")
        c.click('[data-nv=nrSide][data-v="L"]', pause=0.8)
        on = board_on(c)
        ok(J(c, "__nv.cur().box.round.side") == "L" and not on["left"] and not on["front"] and on["right"], "the left corner: the curve moves, the left side goes off, the right one comes back: %r" % on)
        t = toast(c)
        ok("Apvalinta kairėje" in t and "kairė" in t and "grąžinta: dešinė" in t, "… and the message says so: %r" % t)
        c.type("#f-c-box-round-r", "150")
        time.sleep(0.8)
        b = J(c, PARTS)
        rnd = [p for p in b["parts"] if p["n"]]
        ok(len(rnd) == 4 and all(p["r"] == 150 for p in rnd), "a radius of 150: every rounded board has R150: %r" % [(p["role"], p["r"]) for p in rnd])
        ok(J(c, "document.getElementById('f-c-box-round-r').value") == "150" and "R150" in J(c, "(document.querySelector('#nr-shape .nv-hint')||{}).textContent||''"), "… the field and the note say 150")
        c.click('[data-nv=nrSide][data-v=""]', pause=0.8)
        on = board_on(c)
        ok(J(c, "__nv.cur().box.round || null") is None and on["left"] and on["right"] and not on["front"],
           "square again: no curve, the side it switched off back on; the front stays off (a construction starts without one): %r" % on)
        ok("Vėl stačiakampė" in toast(c) and "grąžinta: kairė" in toast(c), "… said: %r" % toast(c))
        ok(not [p for p in J(c, PARTS)["parts"] if p["n"]], "… and no board has an outline")
        c.click('[data-nv=nrSide][data-v="R"]', pause=0.8)
        js(c, "__nv.cur().box.round.r='';__dbk.saveNow();__nv.render()")
        time.sleep(0.6)
        on = board_on(c)
        ok(J(c, "__nv.cur().box.round.side") == "R" and not on["right"] and not on["front"] and on["left"], "rounded on the right again: %r" % on)
        ok(len([p for p in J(c, PARTS)["parts"] if p["r"] == 330]) == 4, "… R330 again")

        print("5. the room")
        js(c, """(function(){var S=__nv.S,k=__nv.cur(),RM=window.DBRoom;S.proj.layout=S.proj.layout||{};var L=S.proj.layout;
          if(!L.walls||!L.walls.length){L.walls=[{len:3000},{len:2500}];}L.items=L.items||{};var sp=RM.autoSpot(S.proj,k);L.items[k.id]={wall:sp.wall,x:sp.x};__dbk.saveNow();})()""")
        js(c, "__nv.go({tab:'room'})")
        time.sleep(0.8)
        placed = J(c, "(function(){var it=__nv.S.proj.layout.items[__nv.cur().id];return it?{wall:it.wall,x:it.x}:null})()")
        ok(placed is not None, "placed on a wall: %r" % placed)
        c.click("#room .rm-bar .seg button", nth=1, pause=0.8)
        fp = J(c, "(function(){var g=document.querySelector('#room .rm-stage svg g.rm-pcab polygon');return g?g.getAttribute('points').trim().split(/\\s+/).length:0})()")
        ok(fp > 20, "the plan: its footprint follows the curve (%d points)" % fp)
        shot(c, "5-plan")
        c.click("#room .rm-bar .seg button", nth=2, pause=1.2)
        f3 = J(c, """(function(){var sc=window.DBRoom&&window.DBRoom.items3d?window.DBRoom.items3d(__nv.S.proj,__nv.info()):[];return {items:sc.length,prism:sc.filter(function(q){return q.prism}).length}})()""")
        ok(f3["prism"] == 4, "the 3-D room and its realistic picture get the four boards as their outline: %r" % f3)
        ok(J(c, "!!document.querySelector('#room .rm3-canvas')"), "… the 3-D room is drawn")
        nf = J(c, """(function(){var sc=window.DBRoom._scene3d&&window.DBRoom._scene3d();if(!sc)return null;var F=sc.faces.filter(function(f){return f.cab!=null});
            return {n:F.length,weak:F.filter(function(f){return !(Math.abs(Math.hypot(f.n[0],f.n[1],f.n[2])-1)<1e-6)}).length}})()""")
        ok(nf and nf["n"] > 20 and nf["weak"] == 0, "… every face of the cabinet in the 3-D room has a normal (its shading): %r" % nf)
        shot(c, "5-room3d")
        # the same over 40 rounded ends of other sizes, radii, sides and shelves (both faces, the curve's sides, the cut ends):
        # every redraw of the 3-D room gives each face of the cabinet a normal; the cabinet is put back after
        sw = J(c, """(function(){var S=__nv.S,k=__nv.cur(),keep=JSON.stringify(k),seed=11,rnd=function(n){seed=(seed*1103515245+12345)&0x7fffffff;return seed%n},
            o={runs:0,stale:0,weak:0,noShape:0,faces:0,bad:[]};
            for(var r=0;r<40;r++){
              var side=rnd(2)?'L':'R',B=k.box.boards;k.W=[200,250,330,450,600][rnd(5)];k.D=[300,330,350,560][rnd(4)];k.H=[600,720,900][rnd(3)];k.thick=[16,18,25][rnd(3)];
              k.box.round={side:side,r:['',60,150,200,5000][rnd(5)],off:[]};B.left.on=side!=='L';B.right.on=side!=='R';B.front.on=false;
              if(k.box.space&&k.box.space.fill){k.box.space.fill.n=rnd(4);k.box.space.fill.adj=false;}
              __dbk.saveNow();var prev=window.DBRoom._scene3d();__nv.render();var sc=window.DBRoom._scene3d();
              if(!sc||sc===prev){o.stale++;continue}
              var F=sc.faces.filter(function(f){return f.cab!=null}),wk=F.filter(function(f){return !(Math.abs(Math.hypot(f.n[0],f.n[1],f.n[2])-1)<1e-6)}).length;
              var np=window.DBRoom.items3d(S.proj,__nv.info()).filter(function(q){return q.prism}).length;
              o.runs++;o.faces+=F.length;o.weak+=wk;if(!np)o.noShape++;if((wk||!np)&&o.bad.length<4)o.bad.push([k.W,k.D,k.H,k.thick,side,k.box.round.r,wk,np]);}
            var back=JSON.parse(keep);Object.keys(k).forEach(function(q){delete k[q]});Object.keys(back).forEach(function(q){k[q]=back[q]});__dbk.saveNow();__nv.render();
            return o})()""")
        print("   40 rounded ends in the 3-D room: %d redrawn, %d cabinet faces, %d without a normal, %d without shaped boards" % (sw["runs"], sw["faces"], sw["weak"], sw["noShape"]))
        ok(sw["runs"] == 40 and sw["weak"] == 0 and sw["noShape"] == 0, "… 40 other rounded ends redrawn in the 3-D room: every face has a normal, each has its shaped boards: %r" % sw)
        ok(J(c, "__nv.cur().box.round.side") == "R" and len([p for p in J(c, PARTS)["parts"] if p["r"] == 330]) == 4, "… and the cabinet is as it was (R330 on the right)")

        print("6. drawings")
        dr = J(c, """(function(){var D=window.DBDraw,out={};try{var a=D.sheets(__nv.S.proj,__nv.info(),{lang:'lt',RM:window.DBRoom});
            var p=D.sheets(__nv.S.proj,__nv.info(),{lang:'lt',RM:window.DBRoom,parts:true});
            var poly=function(svg){var m=svg.match(/<polygon points="[^"]+"/g)||[];return Math.max.apply(null,[0].concat(m.map(function(s){return s.split(' ').length})))};
            out.cab=a.map(function(s){return {t:s.title,err:s.error||'',big:poly(s.svg||'')}});
            out.parts=p.map(function(s){var v=s.svg||'';return {t:s.title,err:s.error||'',big:poly(v),r:/>R330</.test(v),note:/Lenktas kraštas R330/.test(v),blank:/stroke-dasharray="2 1"/.test(v),forma:/>Forma</.test(v)}});
          }catch(e){out.err=String(e&&e.stack||e)}return out})()""")
        ok(not dr.get("err"), "the sheets are made: %r" % dr.get("err"))
        ok(dr.get("cab") and all(not s["err"] for s in dr["cab"]) and max(s["big"] for s in dr["cab"]) > 20, "the cabinet sheets draw the curve: %r" % dr.get("cab"))
        sp = [s for s in dr.get("parts") or [] if s["r"]]
        ok(len(sp) >= 2 and all(s["big"] > 20 and s["note"] and s["blank"] and s["forma"] for s in sp),
           "part sheets: the outline over the blank, R330, its row and the note: %r" % dr.get("parts"))

        print("7. errors")
        e = errors(c)
        ok(not e, "no page errors: %r" % e[:5])

    print("%d checks, %d failed" % (DONE[0], len(FAIL)))
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
