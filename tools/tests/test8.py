import http.server, threading, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8798), functools.partial(Q, directory='/home/claude/gumli-rush'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
errs=[]
MOCK="""window.__bought=false; window.Capacitor={Plugins:{NativePurchases:{
 isBillingSupported:()=>Promise.resolve({isBillingSupported:true}),
 getProducts:()=>Promise.resolve({products:[{identifier:'no_ads',priceString:'₺89,99'}]}),
 getPurchases:()=>Promise.resolve({purchases: window.__bought?[{productIdentifier:'no_ads',purchaseState:'1'}]:[]}),
 purchaseProduct:(o)=>{window.__bought=true; return Promise.resolve({productIdentifier:o.productIdentifier,purchaseState:'1'})},
 restorePurchases:()=>Promise.resolve()}}};"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':390,'height':844})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.add_init_script("localStorage.setItem('gumli_lang','tr');"+MOCK)
    pg.goto('http://127.0.0.1:8798/index.html?test'); pg.wait_for_timeout(1300)
    pg.evaluate("GR.S.lv=8; GR.S.coins=900; GR.refresh()"); pg.wait_for_timeout(200); pg.screenshot(path='/home/claude/l1.png')
    pg.evaluate("document.getElementById('toShop').click()"); pg.wait_for_timeout(500); pg.screenshot(path='/home/claude/l2.png')
    pg.evaluate("document.querySelector('#ups [data-a=buy]').click()"); pg.wait_for_timeout(600); pg.screenshot(path='/home/claude/l3.png')
    print('noAds', pg.evaluate("GR.S.noAds"))
    pg.evaluate("document.querySelector('#shop .back').click()"); pg.wait_for_timeout(900)
    pg.evaluate("document.getElementById('toMissions').click()"); pg.wait_for_timeout(300); pg.screenshot(path='/home/claude/l4.png')
    pg.evaluate("document.querySelector('#missions .back').click()"); pg.wait_for_timeout(900)
    pg.evaluate("GR.start(7)"); pg.evaluate("(()=>{GR.hold(true);for(let k=0;k<400;k++)GR.tick(1/60,false); GR.tick(1/60)})()"); pg.screenshot(path='/home/claude/l5.png')
    pg.evaluate("GR.finish()"); pg.evaluate("(()=>{for(let k=0;k<30;k++)GR.tick(1/60,false)})()"); pg.wait_for_timeout(3500); pg.screenshot(path='/home/claude/l6.png')
    b.close()
print('ERRORS:', errs)
