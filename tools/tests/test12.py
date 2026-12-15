# Gumli types: armory tab, Shield and Archer Gumlis in a level (helmets, hoods, arrows).
import http.server, threading, functools, sys
from playwright.sync_api import sync_playwright
ROOT = '/home/claude/gumli-rush'; OUT = '/home/claude/'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8783), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
errs = []
lang = sys.argv[1] if len(sys.argv) > 1 else 'en'
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 390, 'height': 844})
    pg.add_init_script(f"localStorage.setItem('gumli_lang','{lang}')")
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.goto('http://127.0.0.1:8783/index.html?test'); pg.wait_for_timeout(1200)
    pg.evaluate("GR.S.lv=20; GR.S.coins=3000; GR.S.mobs.knight.sh=21; GR.S.mobs.archer.sh=31; GR.S.daily.last=new Date().toDateString(); GR.refresh()")
    pg.evaluate("document.getElementById('toChamps').click()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('.atab[data-a=mobs]').click()"); pg.wait_for_timeout(300)
    pg.screenshot(path=OUT + 'm1_mobs.png')
    pg.evaluate("document.querySelectorAll('#cgrid [data-a=unlock]')[0].click()"); pg.wait_for_timeout(300)
    print('knight', pg.evaluate("[GR.S.mobs.knight.own, GR.S.mobSel]"))
    for mob, shot in (('knight', 'm2_knight'), ('archer', 'm3_archer')):
        pg.evaluate(f"GR.S.mobs.{mob}.own=1; GR.S.mobSel='{mob}'; GR.start(18)"); pg.wait_for_timeout(200)
        r = pg.evaluate("""(()=>{GR.hold(true);const s=GR.sim;let arrows=0;for(let k=0;k<420;k++){let tx=0,zz=-2;for(let i=0;i<s.E.n;i++) if(s.E.z[i]>zz){zz=s.E.z[i];tx=s.E.x[i];} if(zz===-2){const g=s.gates.filter(g=>g.op==='x').sort((a,b)=>b.z-a.z)[0];tx=g?g.x:0;} s.cx+=Math.max(-0.22,Math.min(0.22,tx-s.cx)); GR.tick(1/60,k===419);} return [s.unitHP, s.arrowCd, s.P.n];})()""")
        print(mob, r)
        pg.screenshot(path=OUT + shot + '.png')
        pg.evaluate("GR.cam && 0")
    b.close()
print('ERRORS:', errs)
