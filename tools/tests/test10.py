# Levels 11-30: start each, play 4 s with aim, screenshot, collect errors.
import http.server, threading, functools
from playwright.sync_api import sync_playwright
ROOT = '/home/claude/gumli-rush'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8780), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 390, 'height': 844})
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.goto('http://127.0.0.1:8780/index.html?test'); pg.wait_for_timeout(1200)
    pg.evaluate("GR.S.lv=31; GR.S.up.rate=4; GR.S.up.multi=4; GR.S.up.champ=3")
    for n in range(11, 31):
        pg.evaluate(f"GR.start({n})"); pg.wait_for_timeout(100)
        pg.evaluate("""(()=>{GR.hold(true);const s=GR.sim;for(let k=0;k<240;k++){let tx=0,zz=-2;for(let i=0;i<s.E.n;i++) if(s.E.z[i]>zz){zz=s.E.z[i];tx=s.E.x[i];} if(zz===-2){const g=s.gates.filter(g=>g.op==='x'||g.op==='M').sort((a,b)=>b.z-a.z)[0];tx=g?g.x:0;} s.cx+=Math.max(-0.22,Math.min(0.22,tx-s.cx)); GR.tick(1/60,k===239);}})()""")
        pg.screenshot(path=f'/home/claude/L{n}.png')
    b.close()
print('ERRORS:', errs)
