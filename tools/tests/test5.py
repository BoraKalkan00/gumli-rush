import sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8770), functools.partial(Q, directory='/home/claude/gumli-rush'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
errs=[]
lv=int(sys.argv[1]) if len(sys.argv)>1 else 7
RUN="""(n)=>{GR.hold(true); for(let k=0;k<n;k++){ const s=GR.sim; if(!s||s.state!=='play') break; const m=s.gates.find(g=>g.op==='M'); let tx=m?m.x:0; let zz=4; for(let j=0;j<s.E.n;j++) if(s.E.z[j]>zz){zz=s.E.z[j];tx=s.E.x[j];} s.cx+=Math.max(-.2,Math.min(.2,tx-s.cx)); GR.tick(1/60, false); let g=false; for(let i=0;i<s.P.n;i++) if(s.P.t[i]===3) g=true; if(g && window.__shot===undefined){window.__shot=k;} if(window.__shot!==undefined && k>=window.__shot+40) {GR.tick(1/60); return k;} } GR.tick(1/60); return -1; }"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':390,'height':844})
    pg.on('console', lambda m: errs.append(m.type+': '+m.text) if m.type=='error' else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
    pg.goto('http://127.0.0.1:8770/index.html?test'); pg.wait_for_timeout(1000)
    pg.evaluate("GR.S.up={rate:4,multi:3,champ:3,income:1}")
    pg.evaluate(f"GR.start({lv})"); pg.wait_for_timeout(100)
    print('giant at frame', pg.evaluate(RUN, 3000)); pg.wait_for_timeout(200); pg.screenshot(path='/home/claude/m1.png')
    pg.evaluate("delete window.__shot"); pg.evaluate("(()=>{for(let k=0;k<100;k++) GR.tick(1/60,false); GR.tick(1/60)})()"); pg.screenshot(path='/home/claude/m2.png')
    print(pg.evaluate("[GR.sim.state, GR.sim.P.n, GR.sim.baseHP, GR.sim.t.toFixed(0)]"))
    b.close()
print('ERRORS:', errs)
