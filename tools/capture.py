# Records 9:16 ad/store videos of real gameplay (no fake footage): python3 tools/capture.py OUT_DIR
# Each video: real level played by a bot, captions, the game's own sounds placed at the real event times, end card.
import sys, os, subprocess, http.server, threading, functools, shutil, json
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'store', 'videos'))
os.makedirs(OUT, exist_ok=True)
FPS = 30

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8790), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()

# bot policies (run inside the page each frame)
BOT = {
  'center': "s.cx += Math.max(-.25, Math.min(.25, 0 - s.cx));",
  'defend': "let tx=0,zz=2; for(let j=0;j<s.E.n;j++) if(s.E.z[j]>zz){zz=s.E.z[j];tx=s.E.x[j];} s.cx += Math.max(-.25, Math.min(.25, tx - s.cx));",
}
SCENES = [
  dict(name='gumli_1_to_1000', hp=6000, level=901, bot='center', rate=1.2, burst=0, secs=11.0,
       caps=[(0, '1 GUMLI...'), (2.5, 'HOW MANY<br>CAN YOU MAKE?'), (7.5, '<em>OVER 1000!</em>')]),
  dict(name='gumli_giant_merge', hp=2600, level=902, bot='center', rate=1.6, burst=6, secs=12.5,
       caps=[(0, 'MERGE 40 GUMLIS...'), (4.0, '...INTO A <em>GIANT!</em>'), (8.5, 'STOMP THE CASTLE!')]),
  dict(name='gumli_roulette_x10', hp=4500, level=903, bot='center', rate=1.2, burst=0, secs=11.0,
       caps=[(0, '<em>×10</em> OR 💀 ?'), (3.5, 'TIME YOUR SHOT!'), (7.5, 'JACKPOT ARMY!')]),
]
SFX = {'gate': ('gate', 0.35, 0.12), 'giant': ('merge', 0.9, 0.5), 'stomp': ('stomp', 0.8, 0.3), 'champ': ('champ', 0.6, 0.5),
       'pop': ('pop', 0.35, 0.07), 'bomb': ('boom_s', 0.6, 0.15), 'rouletteHit': ('gate', 0.4, 0.15), 'giantgrow': ('merge', 0.6, 0.4)}

def end_card(path):
    html = f"""<html><body style="margin:0;width:360px;height:640px;overflow:hidden;background:radial-gradient(circle at 50% 38%,#8d58f0,#2b1747 75%);font-family:'Arial Rounded MT Bold',Arial,sans-serif;text-align:center;color:#fff">
    <div style="margin-top:70px;font-size:72px;font-weight:900;color:#3ff0b8;text-shadow:0 6px 0 #0b5b45;line-height:.9">GUMLI</div>
    <div style="font-size:58px;font-weight:900;color:#ffd23d;text-shadow:0 6px 0 #a3530a;transform:rotate(-3deg)">RUSH!</div>
    <img src="file://{ROOT}/assets/icon-foreground.png" style="width:300px;margin-top:-10px">
    <div style="margin:0 auto;width:250px;padding:18px 0;border-radius:22px;font-size:30px;font-weight:900;background:linear-gradient(#3ff0b8,#17b886);box-shadow:0 7px 0 rgba(0,0,0,.3)">PLAY FREE</div>
    </body></html>"""
    open('/tmp/endcard.html', 'w').write(html)
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 360, 'height': 640}, device_scale_factor=3)
        pg.goto('file:///tmp/endcard.html'); pg.wait_for_timeout(300); pg.screenshot(path=path); b.close()

def record(scene, pg):
    fr = f'/tmp/cap_{scene["name"]}'; shutil.rmtree(fr, ignore_errors=True); os.makedirs(fr)
    pg.evaluate(f"GR.start({scene['level']})"); pg.wait_for_timeout(150)
    pg.evaluate(f"GR.capture(true); GR.sim.L.rate={scene['rate']}; GR.sim.L.burstCount={scene['burst']}; GR.sim.baseHP=GR.sim.baseMax={scene['hp']}; GR.evlog(); GR.hold(true)")
    events = []; caps = list(scene['caps']); frames = int(scene['secs'] * FPS)
    win_at = None; f = 0; total = frames + int(3.2 * FPS)
    while f < total:
        t = f / FPS
        while caps and caps[0][0] <= t: pg.evaluate("(h)=>GR.caption(h)", caps.pop(0)[1])
        if win_at is None:
            if pg.evaluate("GR.sim.state") == 'win' or f >= frames:
                pg.evaluate("GR.caption(''); if (GR.sim.state==='play') GR.finish()"); win_at = t; total = f + int(3.2 * FPS); caps = []
        pg.evaluate("""(bot)=>{ const s=GR.sim; if(s && s.state==='play'){ """ + "eval(bot)" + """ } GR.tick(1/60,false); GR.tick(1/60,true); }""", BOT[scene['bot']])
        for e in pg.evaluate("GR.evlog()"): events.append((t, e[1], e[2], e[3]))
        pg.screenshot(path=f'{fr}/{f:05d}.jpg', type='jpeg', quality=88)
        f += 1
    return fr, events, win_at, total

def mux(scene, fr, events, win_at, total, card):
    # end card frames
    for k in range(int(1.6 * FPS)): shutil.copy(card, f'{fr}/{total + k:05d}.jpg')
    dur = (total + int(1.6 * FPS)) / FPS
    last = {}; cues = [(0.0, 'whoosh', 0.6)]
    for t, k, c, d in events:
        if k == 'pop' and c == 0: continue
        if k == 'basehit' and d > 1: k = 'bomb'
        if k not in SFX: continue
        name, vol, gap = SFX[k]
        if t - last.get(k, -9) < gap: continue
        last[k] = t; cues.append((t, name, vol))
    if win_at is not None: cues += [(win_at, 'boom', 1.0), (win_at + 0.5, 'coin', 0.7), (win_at + 0.8, 'coin', 0.6), (win_at + 1.2, 'win', 0.8)]
    cues.append((total / FPS, 'whoosh', 0.6)); cues.append((total / FPS + 0.3, 'praise', 0.7))
    cues = cues[:70]
    A = os.path.join(ROOT, 'audio')
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', f'{fr}/%05d.jpg', '-i', f'{A}/music.mp3']
    for _, n, _ in cues: cmd += ['-i', f'{A}/{n}.mp3']
    parts = [f'[1:a]volume=0.35,atrim=0:{dur:.2f}[m]']
    for i, (t, n, v) in enumerate(cues):
        ms = int(t * 1000); parts.append(f'[{i + 2}:a]volume={v},adelay={ms}|{ms}[a{i}]')
    parts.append(''.join(f'[a{i}]' for i in range(len(cues))) + f'[m]amix=inputs={len(cues) + 1}:normalize=0,atrim=0:{dur:.2f},alimiter=limit=0.9[aout]')
    out = os.path.join(OUT, scene['name'] + '.mp4')
    cmd += ['-filter_complex', ';'.join(parts), '-map', '0:v', '-map', '[aout]', '-vf', 'scale=1080:1920:flags=lanczos',
            '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', out]
    subprocess.run(cmd, check=True)
    return out

if __name__ == '__main__':
    card = '/tmp/endcard.png'; end_card(card)
    from PIL import Image
    Image.open(card).convert('RGB').resize((720, 1280)).save('/tmp/endcard.jpg', quality=90)
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = b.new_page(viewport={'width': 360, 'height': 640}, device_scale_factor=2)
        pg.goto('http://127.0.0.1:8790/index.html?test'); pg.wait_for_timeout(1500)
        pg.evaluate("GR.S.up={rate:6,multi:5,champ:5,income:0}; GR.S.sound=0")
        only = set(sys.argv[2:])
        for sc in SCENES:
            if only and sc['name'] not in only: continue
            fr, ev, win_at, total = record(sc, pg)
            print('recorded', sc['name'], len(ev), 'events')
            print('wrote', mux(sc, fr, ev, win_at, total, '/tmp/endcard.jpg'))
        b.close()
