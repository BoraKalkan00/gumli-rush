import sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8768), functools.partial(Q, directory='/home/claude/gumli-rush'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
RUN="""(n)=>{GR.hold(true); for(let k=0;k<n;k++){ const s=GR.sim; if(!s||s.state!=='play') break; let tx=null,zz=-2; for(let j=0;j<s.E.n;j++) if(s.E.z[j]>zz){zz=s.E.z[j];tx=s.E.x[j];} if(tx===null){ tx = s.boss? s.boss.x : (s.gates[0]?s.gates[0].x:0);} s.cx+=Math.max(-.2,Math.min(.2,tx-s.cx)); GR.tick(1/60, k%30==0);} GR.tick(1/60); }"""
errs=[]
lv=int(sys.argv[1]) if len(sys.argv)>1 else 12
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':390,'height':844}, has_touch=True, is_mobile=True)
    pg.on('console', lambda m: errs.append(m.type+': '+m.text) if m.type=='error' else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
    pg.goto('http://127.0.0.1:8768/index.html?test'); pg.wait_for_timeout(1000)
    pg.evaluate("GR.S.up={rate:5,multi:4,champ:4,income:2}")
    pg.evaluate(f"GR.start({lv})"); pg.wait_for_timeout(100)
    pg.evaluate(RUN, int(sys.argv[2]) if len(sys.argv)>2 else 520); pg.wait_for_timeout(250); pg.screenshot(path="/home/claude/g1.png")
    pg.evaluate(RUN, 60); pg.screenshot(path='/home/claude/g2.png')
    print('state', pg.evaluate("[GR.sim.state, GR.sim.P.n, GR.sim.E.n, GR.sim.t.toFixed(0)]"))
    pg.evaluate("GR.finish()"); pg.evaluate("(()=>{for(let k=0;k<3;k++) GR.tick(1/60,false); GR.tick(1/60)})()")
    pg.evaluate("(()=>{for(let k=0;k<20;k++) GR.tick(1/60,false); GR.tick(1/60)})()"); pg.screenshot(path='/home/claude/g3.png')
    pg.evaluate("(()=>{for(let k=0;k<50;k++) GR.tick(1/60,false); GR.tick(1/60)})()"); pg.screenshot(path='/home/claude/g4.png')
    pg.wait_for_timeout(3200); pg.screenshot(path='/home/claude/g5.png')
    print('mode', pg.evaluate("GR.mode"), 'coins', pg.evaluate("GR.S.coins"), 'skinP', pg.evaluate("GR.S.skinP"))
    pg.evaluate("document.getElementById('rX3').click()"); pg.wait_for_timeout(3800); pg.screenshot(path='/home/claude/g6.png')
    pg.wait_for_timeout(2500)
    print('after x3', pg.evaluate("[GR.mode, GR.S.coins, GR.S.lv]"))
    b.close()
print('ERRORS:', errs)
