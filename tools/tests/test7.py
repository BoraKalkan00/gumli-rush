import http.server, threading, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8773), functools.partial(Q, directory='/home/claude/gumli-rush'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
errs=[]
def win(pg, lv):
    pg.evaluate(f"GR.start({lv})"); pg.evaluate("(()=>{GR.hold(true);for(let k=0;k<120;k++)GR.tick(1/60,false);})()")
    pg.evaluate("GR.finish()"); pg.evaluate("(()=>{for(let k=0;k<30;k++)GR.tick(1/60,false)})()"); pg.wait_for_timeout(3000)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':390,'height':844})
    pg.on('console', lambda m: errs.append(m.type+': '+m.text) if m.type=='error' else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
    pg.goto('http://127.0.0.1:8773/index.html?test'); pg.wait_for_timeout(1000)
    pg.evaluate("GR.S.coins=900; GR.S.champs.bomber.sh=12; GR.S.lv=8; GR.refresh()"); pg.wait_for_timeout(300)
    pg.screenshot(path='/home/claude/h1.png')
    pg.evaluate("document.getElementById('toChamps').click()"); pg.wait_for_timeout(300); pg.screenshot(path='/home/claude/h2.png')
    pg.evaluate("document.querySelector('#cgrid [data-a=unlock]').click()"); pg.wait_for_timeout(200)
    print('bomber own', pg.evaluate("GR.S.champs.bomber.own"), 'sel', pg.evaluate("GR.S.champSel"))
    pg.evaluate("document.querySelector('#champs .back').click()"); pg.wait_for_timeout(900)
    pg.evaluate("document.getElementById('toMissions').click()"); pg.wait_for_timeout(300); pg.screenshot(path='/home/claude/h3.png')
    pg.evaluate("document.querySelector('#missions .back').click()"); pg.wait_for_timeout(900)
    for i in range(3):
        win(pg, 8)
        if i==2: pg.screenshot(path='/home/claude/h4.png')
        pg.evaluate("document.getElementById('rNext').click()"); pg.wait_for_timeout(2500)
        print('after win', i, pg.evaluate("[GR.mode, GR.S.keys, document.querySelector('.scr.on').id]"))
    pg.screenshot(path='/home/claude/h5.png')
    pg.evaluate("document.getElementById('chBox').click()"); pg.wait_for_timeout(900); pg.screenshot(path='/home/claude/h6.png')
    pg.evaluate("document.getElementById('chDone').click()"); pg.wait_for_timeout(1500)
    print('end', pg.evaluate("[GR.mode, document.querySelector('.scr.on').id, GR.S.coins, JSON.stringify(GR.S.champs)]"))
    b.close()
print('ERRORS:', errs)
