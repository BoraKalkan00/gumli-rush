import sys, http.server, threading, functools, json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8796), functools.partial(Q, directory='/home/claude/gumli-rush'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
tier = sys.argv[1] if len(sys.argv)>1 else 'high'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':390,'height':844})
    pg.goto('http://127.0.0.1:8796/index.html?test'); pg.wait_for_timeout(1200)
    cdp=pg.context.new_cdp_session(pg); cdp.send('Emulation.setCPUThrottlingRate', {'rate': 6})
    pg.evaluate(f"GR.setTier && GR.setTier('{tier}')")
    pg.evaluate("GR.S.up={rate:6,multi:5,champ:5,income:0}; GR.start(901); GR.capture(true); GR.sim.baseHP=GR.sim.baseMax=1e6; GR.sim.L.rate=5; GR.sim.L.burstCount=10; GR.hold(true)")
    # warm up to a big army
    pg.evaluate("(()=>{for(let k=0;k<900;k++){const s=GR.sim; let tx=0,zz=-2; for(let j=0;j<s.E.n;j++) if(s.E.z[j]>zz){zz=s.E.z[j];tx=s.E.x[j];} s.cx=0; GR.tick(1/60,false);}})()")
    r=pg.evaluate("""(()=>{const s=GR.sim; const t0=performance.now(); for(let k=0;k<120;k++){ GR.tick(1/60,false);} const js=(performance.now()-t0)/120;
      const t1=performance.now(); for(let k=0;k<20;k++){ GR.tick(1/60,true);} const all=(performance.now()-t1)/20;
      return {army:s.P.n, enemies:s.E.n, js_ms:+js.toFixed(2), with_render_ms:+all.toFixed(1), info:GR.renderInfo()}; })()""")
    print(tier, json.dumps(r))
    b.close()
