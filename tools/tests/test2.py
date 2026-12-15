import http.server, threading, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8766), functools.partial(Q, directory='/home/claude/gumli-rush'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':390,'height':844}, has_touch=True, is_mobile=True)
    pg.on('console', lambda m: errs.append(m.type+': '+m.text) if m.type=='error' else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
    pg.goto('http://127.0.0.1:8766/index.html?test'); pg.wait_for_timeout(1200)
    pg.evaluate("localStorage.clear()")
    # daily gift
    pg.evaluate("GR.S.coins=20000"); 
    pg.evaluate("document.getElementById('toVillage').click()"); pg.wait_for_timeout(600)
    pg.screenshot(path='/home/claude/v_empty.png')
    # tap each pad via projected coords
    for i in range(4):
        xy = pg.evaluate(f"GR.padXY({i})")
        pg.mouse.click(xy[0], xy[1]); pg.wait_for_timeout(150)
        for k in range(3): pg.evaluate("document.getElementById('vBuy').click()")
    pg.wait_for_timeout(500)
    pg.screenshot(path='/home/claude/v_built.png')
    print('buildings', pg.evaluate("JSON.stringify(GR.S.b)"), 'coins', pg.evaluate("GR.S.coins"))
    pg.evaluate("document.querySelector('#village .back').click()"); pg.wait_for_timeout(1000)
    pg.screenshot(path='/home/claude/v_daily.png')
    pg.evaluate("document.getElementById('dClaim').click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.getElementById('toShop').click()"); pg.evaluate("document.querySelector('.tab[data-t=skins]').click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelectorAll('#ups .btn')[1].click()"); pg.wait_for_timeout(200)
    pg.screenshot(path='/home/claude/v_skins.png')
    print('skin', pg.evaluate("GR.S.skin"))
    pg.evaluate("document.querySelector('#shop .back').click()"); pg.wait_for_timeout(1000)
    pg.evaluate("GR.start(5)"); pg.wait_for_timeout(200)
    pg.evaluate("""(()=>{GR.hold(true); for(let k=0;k<900;k++){ const s=GR.sim; let tx=null,zz=2; for(let j=0;j<s.E.n;j++) if(s.E.z[j]>zz){zz=s.E.z[j];tx=s.E.x[j];} if(tx===null) tx=s.boss.x; s.cx+=Math.max(-.2,Math.min(.2,tx-s.cx)); GR.tick(1/60, k%30==0);} GR.tick(0.001);})()""")
    pg.screenshot(path='/home/claude/v_boss.png')
    print('boss', pg.evaluate("[GR.mode, GR.sim.state, GR.sim.boss.hp, GR.sim.shield, GR.sim.t.toFixed(0)]"))
    b.close()
print('ERRORS:', errs)
