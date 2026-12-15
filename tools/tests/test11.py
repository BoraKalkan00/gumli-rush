# Armory cannons, Candy Meteor ultimate, Gumli Pass.
import http.server, threading, functools, sys
from playwright.sync_api import sync_playwright
ROOT = '/home/claude/gumli-rush'; OUT = '/home/claude/'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8781), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
errs = []
lang = sys.argv[1] if len(sys.argv) > 1 else 'en'
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True)
    pg.add_init_script(f"localStorage.setItem('gumli_lang','{lang}')")
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.goto('http://127.0.0.1:8781/index.html?test'); pg.wait_for_timeout(1200)
    pg.evaluate("GR.S.lv=12; GR.S.coins=5000; GR.S.cans.twin.sh=16; GR.refresh()"); pg.wait_for_timeout(300)
    pg.screenshot(path=OUT + 'a0_home.png')
    pg.evaluate("document.getElementById('toChamps').click()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('.atab[data-a=cans]').click()"); pg.wait_for_timeout(300)
    pg.screenshot(path=OUT + 'a1_cannons.png')
    pg.evaluate("document.querySelector('#cgrid [data-a=unlock]').click()"); pg.wait_for_timeout(300)
    print('twin', pg.evaluate("[GR.S.cans.twin.own, GR.S.canSel]"))
    pg.evaluate("document.querySelector('#cgrid [data-a=up]') && document.querySelector('#cgrid [data-a=up]').click()"); pg.wait_for_timeout(200)
    pg.screenshot(path=OUT + 'a2_cannons_after.png')
    pg.evaluate("document.querySelector('#champs .back').click()"); pg.wait_for_timeout(900)
    # level with twin cannon and the ultimate
    pg.evaluate("GR.start(12)"); pg.wait_for_timeout(200)
    pg.evaluate("""(()=>{GR.hold(true);const s=GR.sim;for(let k=0;k<600;k++){let tx=0,zz=-2;for(let i=0;i<s.E.n;i++) if(s.E.z[i]>zz){zz=s.E.z[i];tx=s.E.x[i];} if(zz===-2){const g=s.gates.filter(g=>g.op==='x').sort((a,b)=>b.z-a.z)[0];tx=g?g.x:0;} s.cx+=Math.max(-0.22,Math.min(0.22,tx-s.cx)); s.kills=Math.max(s.kills,(k/600)*80|0); GR.tick(1/60,k%30===0); if(s.ultCharge()>=1) break;}})()""")
    pg.screenshot(path=OUT + 'a3_ult_ready.png')
    print('ult', pg.evaluate("[GR.sim.ultOn, GR.sim.ultCharge(), document.getElementById('ult').className, GR.S.tutU]"))
    pg.tap('#ult', force=True); pg.wait_for_timeout(50)
    pg.evaluate("(()=>{for(let k=0;k<30;k++)GR.tick(1/60,k===29);})()")
    pg.screenshot(path=OUT + 'a4_meteors_fall.png')
    pg.evaluate("(()=>{for(let k=0;k<40;k++)GR.tick(1/60,k===39);})()")
    pg.screenshot(path=OUT + 'a5_meteors_hit.png')
    print('ult used', pg.evaluate("[GR.sim.ultUses, GR.sim.meteors.length, GR.sim.ultCharge()]"))
    pg.evaluate("GR.finish()"); pg.evaluate("(()=>{for(let k=0;k<30;k++)GR.tick(1/60,false)})()"); pg.wait_for_timeout(3000)
    print('xp after win', pg.evaluate("GR.S.pass.xp"))
    pg.evaluate("GR.S.pass.xp = 400; GR.S.ev.wk=-1;"); pg.evaluate("document.getElementById('rHome').click()"); pg.wait_for_timeout(1500)
    pg.screenshot(path=OUT + 'a6_home_pass.png')
    pg.evaluate("document.getElementById('toPass').click()"); pg.wait_for_timeout(500)
    pg.screenshot(path=OUT + 'a7_pass.png')
    c0 = pg.evaluate("GR.S.coins")
    pg.evaluate("document.getElementById('psClaim').click()"); pg.wait_for_timeout(800)
    for i in range(3):
        if pg.evaluate("document.querySelector('.scr.on').id") != 'chest': break
        pg.evaluate("document.getElementById('chBox').click()"); pg.wait_for_timeout(800)
        if i == 0: pg.screenshot(path=OUT + 'a8_pass_chest.png')
        pg.evaluate("document.getElementById('chDone').click()"); pg.wait_for_timeout(1200)
    print('pass claimed', pg.evaluate("[GR.S.pass.cf, GR.S.pass.cp, document.querySelector('.scr.on').id]"), 'coins +', pg.evaluate("GR.S.coins") - c0)
    pg.evaluate("GR.S.pass.prem = GR.S.pass.s; GR.buildEvent && 0"); pg.evaluate("document.querySelector('#pass .back').click()"); pg.wait_for_timeout(900)
    pg.evaluate("document.getElementById('toPass').click()"); pg.wait_for_timeout(500)
    pg.evaluate("document.getElementById('psClaim').click()"); pg.wait_for_timeout(800)
    while pg.evaluate("document.querySelector('.scr.on').id") == 'chest':
        pg.evaluate("document.getElementById('chBox').click()"); pg.wait_for_timeout(700); pg.evaluate("document.getElementById('chDone').click()"); pg.wait_for_timeout(1200)
    pg.screenshot(path=OUT + 'a9_pass_prem.png')
    print('prem', pg.evaluate("[GR.S.pass.cp, GR.S.owned.includes('neon')]"))
    pg.evaluate("document.querySelector('#pass .back').click()"); pg.wait_for_timeout(900)
    pg.evaluate("document.getElementById('toShop').click()"); pg.wait_for_timeout(300); pg.evaluate("document.querySelector('.tab[data-t=skins]').click()"); pg.wait_for_timeout(300)
    pg.screenshot(path=OUT + 'a10_skins.png', full_page=True)
    b.close()
print('ERRORS:', errs)
