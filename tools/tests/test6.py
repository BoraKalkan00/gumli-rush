import sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8772), functools.partial(Q, directory='/home/claude/gumli-rush'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
RUN="""(n)=>{GR.hold(true); for(let k=0;k<n;k++){ const s=GR.sim; if(!s||s.state!=='play') break; let tx=null,zz=-2; for(let j=0;j<s.E.n;j++) if(s.E.z[j]>zz){zz=s.E.z[j];tx=s.E.x[j];} if(tx===null){ tx = s.boss? s.boss.x : (s.gates[0]?s.gates[0].x:0);} s.cx+=Math.max(-.2,Math.min(.2,tx-s.cx)); GR.tick(1/60, false);} GR.tick(1/60); }"""
errs=[]; lv=int(sys.argv[1]) if len(sys.argv)>1 else 3; pre=int(sys.argv[2]) if len(sys.argv)>2 else 600
shots=[]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':390,'height':844})
    pg.on('console', lambda m: errs.append(m.type+': '+m.text) if m.type=='error' else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
    pg.goto('http://127.0.0.1:8772/index.html?test'); pg.wait_for_timeout(1000)
    pg.evaluate("GR.S.up={rate:4,multi:3,champ:3,income:1}")
    pg.evaluate(f"GR.start({lv})"); pg.wait_for_timeout(100)
    pg.evaluate(RUN, pre); pg.screenshot(path='/home/claude/c1.png')
    print(pg.evaluate("[GR.sim.state, GR.sim.baseHP, GR.sim.baseMax]"))
    pg.evaluate("GR.finish()")
    for i,(n,name) in enumerate([(8,'c2'),(30,'c3'),(60,'c4'),(120,'c5')]):
        pg.evaluate(f"(()=>{{for(let k=0;k<{n};k++) GR.tick(1/60,false); GR.tick(1/60)}})()"); pg.screenshot(path=f'/home/claude/{name}.png')
    b.close()
print('ERRORS:', errs)
