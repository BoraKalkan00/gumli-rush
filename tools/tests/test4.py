import http.server, threading, functools, json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8769), functools.partial(Q, directory='/home/claude/gumli-rush'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK="""
window.__log=[];
const L=(n)=>(...a)=>{window.__log.push(n+' '+JSON.stringify(a[0]||{}));return Promise.resolve();};
window.Capacitor={Plugins:{
 FirebaseAnalytics:{logEvent:L('fb')},
 FirebaseRemoteConfig:{fetchAndActivate:L('rc_fetch'),getBoolean:(o)=>Promise.resolve({value:true,source:'remote'}),getNumber:(o)=>Promise.resolve({value:o.key==='reward_mult'?4:(o.key==='inter_first_level'?5:NaN),source:o.key==='reward_mult'?'remote':'static'})},
 AdMob:{initialize:L('ad_init'),prepareRewardVideoAd:L('ad_prep_rw'),prepareInterstitial:L('ad_prep_in'),showRewardVideoAd:()=>{window.__log.push('ad_show_rw');return Promise.resolve({type:'coins',amount:1})},showInterstitial:L('ad_show_in'),addListener:(n,f)=>Promise.resolve({remove(){}})}
}};
"""
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':390,'height':844})
    pg.add_init_script(MOCK)
    pg.on('console', lambda m: errs.append(m.type+': '+m.text) if m.type=='error' else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
    pg.goto('http://127.0.0.1:8769/index.html?test'); pg.wait_for_timeout(1500)
    pg.evaluate("GR.start(2)"); pg.evaluate("(()=>{GR.hold(true);for(let k=0;k<200;k++)GR.tick(1/60,false);})()")
    pg.evaluate("GR.finish()"); pg.evaluate("(()=>{for(let k=0;k<10;k++)GR.tick(1/60,false)})()"); pg.wait_for_timeout(2600)
    print('x3 label', pg.inner_text('#rX3'))
    pg.evaluate("document.getElementById('rX3').click()"); pg.wait_for_timeout(3500)
    print('coins', pg.evaluate("GR.S.coins"))
    for l in pg.evaluate("window.__log"): print(' ', l[:110])
    b.close()
print('ERRORS:', errs)
