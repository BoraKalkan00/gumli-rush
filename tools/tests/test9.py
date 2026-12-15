# Weekly Cup: home button, event screen, a real 60 s run with castles falling, result, prizes, chest, league, TR text.
import http.server, threading, functools, sys
from playwright.sync_api import sync_playwright
ROOT = '/home/claude/gumli-rush'; OUT = '/home/claude/'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8779), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
errs = []
lang = sys.argv[1] if len(sys.argv) > 1 else 'en'
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 390, 'height': 844})
    pg.add_init_script(f"localStorage.setItem('gumli_lang','{lang}')")
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.goto('http://127.0.0.1:8779/index.html?test'); pg.wait_for_timeout(1200)
    pg.screenshot(path=OUT + 'e0_locked.png')
    pg.evaluate("GR.S.lv=9; GR.S.up.rate=3; GR.S.up.multi=3; GR.S.up.champ=2; GR.refresh()"); pg.wait_for_timeout(300)
    pg.screenshot(path=OUT + 'e1_home.png')
    pg.evaluate("document.getElementById('toEvent').click()"); pg.wait_for_timeout(500)
    pg.screenshot(path=OUT + 'e2_event.png', full_page=True)
    print('tickets', pg.evaluate("document.getElementById('evTk').textContent"))
    pg.evaluate("document.getElementById('evPlay').click()"); pg.wait_for_timeout(1500)
    print('mode', pg.evaluate("[GR.mode, document.querySelector('.scr.on').id, GR.S.ev.used, !!GR.sim.L.event]"))
    # play with the bot aim for 60 s of sim time, screenshot mid-run and when a castle falls
    pg.evaluate("""(()=>{window.__evl=[];GR.hold(true);})()""")
    shot = 0
    for sec in range(62):
        r = pg.evaluate("""(()=>{const s=GR.sim; for(let k=0;k<60;k++){ if(GR.mode!=='play')break; let tx=0,zz=-2; for(let i=0;i<s.E.n;i++) if(s.E.z[i]>zz){zz=s.E.z[i];tx=s.E.x[i];} if(zz===-2){const g=s.gates.filter(g=>g.op==='x'||g.op==='M'||g.op==='R').sort((a,b)=>b.z-a.z)[0]; tx=g?g.x:0;} GR.setX(tx); GR.tick(1/60, k===59);} return [s.t.toFixed(1), s.castles, s.score(), GR.mode, s.state];})()""")
        if sec in (8, 25) or (r[1] >= 1 and shot == 0):
            if r[1] >= 1: shot = 1
            pg.screenshot(path=OUT + f'e3_run_{sec}.png')
        if r[3] != 'play': print('ended at', r); break
    print('final', r)
    pg.wait_for_timeout(2500)
    pg.screenshot(path=OUT + 'e4_result.png')
    print('result', pg.evaluate("[document.querySelector('.scr.on').id, GR.S.ev.best, GR.S.ev.bc, GR.S.ev.ms, GR.S.keys, GR.S.coins, GR.S.owned.join()]"))
    pg.evaluate("document.getElementById('erOk').click()"); pg.wait_for_timeout(1500)
    sc = pg.evaluate("document.querySelector('.scr.on').id"); print('after ok', sc)
    if sc == 'chest':
        pg.evaluate("document.getElementById('chBox').click()"); pg.wait_for_timeout(900); pg.screenshot(path=OUT + 'e5_chest.png')
        pg.evaluate("document.getElementById('chDone').click()"); pg.wait_for_timeout(1500)
    pg.screenshot(path=OUT + 'e6_event_after.png', full_page=True)
    # rewarded ticket, crown prize via a forced 8-castle score, week rollover prize
    pg.evaluate("document.getElementById('evAd').click()"); pg.wait_for_timeout(5500)
    pg.screenshot(path=OUT + 'e6b_adsim.png')
    print('ads', pg.evaluate("GR.S.ev.ads"), pg.evaluate("document.querySelector('.scr.on').id"))
    pg.evaluate("GR.event()"); pg.wait_for_timeout(300)
    pg.evaluate("(()=>{const s=GR.sim; for(let c=0;c<8;c++){ s.baseHP=0; for(let k=0;k<12;k++) GR.tick(1/60,false);} })()"); pg.wait_for_timeout(1600)
    pg.screenshot(path=OUT + 'e7_castle_rise.png')
    pg.evaluate("GR.evEnd(); GR.tick(1/60,false)"); pg.wait_for_timeout(2200)
    pg.screenshot(path=OUT + 'e8_crown.png')
    print('crown', pg.evaluate("[GR.S.ev.ms, GR.S.owned.includes('trophy'), GR.S.ev.bc]"))
    pg.evaluate("GR.S.ev.wk -= 1; GR.S.ev.end = Date.now()-1000;")
    pg.evaluate("document.getElementById('erOk').click()"); pg.wait_for_timeout(1500)
    if pg.evaluate("document.querySelector('.scr.on').id") == 'chest':
        pg.evaluate("document.getElementById('chBox').click()"); pg.wait_for_timeout(700); pg.evaluate("document.getElementById('chDone').click()"); pg.wait_for_timeout(1500)
    pg.evaluate("GR.buildEvent()"); pg.wait_for_timeout(400)
    pg.screenshot(path=OUT + 'e9_newweek.png')
    print('prev', pg.evaluate("JSON.stringify(GR.S.ev.prev)"), pg.evaluate("GR.S.ev.best"))
    c0 = pg.evaluate("GR.S.coins"); pg.evaluate("document.getElementById('evPrevB').click()"); pg.wait_for_timeout(300)
    print('rank prize coins +', pg.evaluate("GR.S.coins") - c0)
    pg.evaluate("document.getElementById('toShop')||0"); 
    b.close()
print('ERRORS:', errs)
