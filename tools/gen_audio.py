# Generates Gumli Rush sound effects and the music loop (original, made from scratch) -> audio/*.mp3
# Run: python3 tools/gen_audio.py
import numpy as np, subprocess, os, wave
from scipy.signal import butter, lfilter

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', 'audio')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)

def t(d): return np.arange(int(SR * d)) / SR
def env(n, a=0.005, d=0.2, curve=4.0):
    x = np.arange(n) / SR
    e = np.minimum(1, x / max(a, 1e-4)) * np.exp(-curve * np.maximum(0, x - a) / max(d, 1e-4))
    return e
def sweep(f0, f1, d, kind='exp'):
    x = t(d); n = len(x)
    f = f0 * (f1 / f0) ** (x / d) if kind == 'exp' else f0 + (f1 - f0) * x / d
    return 2 * np.pi * np.cumsum(f) / SR
def lp(x, fc, order=2):
    b, a = butter(order, min(fc, SR / 2 - 100) / (SR / 2), 'low'); return lfilter(b, a, x)
def hp(x, fc, order=2):
    b, a = butter(order, fc / (SR / 2), 'high'); return lfilter(b, a, x)
def bp(x, lo, hi):
    b, a = butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band'); return lfilter(b, a, x)
def noise(d): return rng.uniform(-1, 1, int(SR * d))
def norm(x, peak=0.9): m = np.max(np.abs(x)) or 1; return x / m * peak
def pad(x, d): return np.concatenate([x, np.zeros(int(SR * d))])
def mix(*parts):
    n = max(len(p) for p in parts); out = np.zeros(n)
    for p in parts: out[:len(p)] += p
    return out
def at(x, start, total):
    out = np.zeros(int(SR * total)); s = int(SR * start); e = min(len(out), s + len(x)); out[s:e] += x[:e - s]; return out
def save(name, x, peak=0.9, stereo=None):
    x = norm(x, peak)
    wav = os.path.join('/tmp', name + '.wav')
    if stereo is not None:
        data = np.stack([x, norm(stereo, peak)], 1)
        ch = 2
    else:
        data = x[:, None]; ch = 1
    pcm = (np.clip(data, -1, 1) * 32767).astype('<i2')
    with wave.open(wav, 'wb') as w:
        w.setnchannels(ch); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libmp3lame', '-b:a', '128k' if ch == 2 else '96k', os.path.join(OUT, name + '.mp3')], check=True)

# ---- jelly pop (unit spawns / enemy pops)
def bloop(f0, f1, d, bright=0.3):
    ph = sweep(f0, f1, d); n = len(ph)
    s = np.sin(ph) + bright * np.sin(2 * ph) * np.exp(-t(d) * 40)
    click = hp(noise(0.012), 3000) * 0.25
    return mix(s * env(n, 0.002, d * 0.35, 3), click)
save('pop', mix(bloop(780, 260, 0.11), at(bloop(1300, 500, 0.05, 0.1) * 0.3, 0.012, 0.11)))
# squish: our Gumli dies
sq = mix(bloop(420, 140, 0.14, 0.5), lp(noise(0.12), 1800) * env(int(SR * 0.12), 0.002, 0.05, 3) * 0.5)
save('squish', sq)
# gate chime (bell FM)
def bell(fc, d, ratio=3.5, idx=2.2, decay=3.0):
    x = t(d); m = idx * np.exp(-x * decay * 2) * np.sin(2 * np.pi * fc * ratio * x)
    return np.sin(2 * np.pi * fc * x + m) * np.exp(-x * decay)
save('gate', mix(bell(1046, 0.45), bell(1568, 0.35, 2.0, 1.2, 5) * 0.35))
# trap buzz
x = t(0.18); buzz = np.sign(np.sin(sweep(160, 90, 0.18))) * env(len(x), 0.003, 0.08, 2)
save('trap', lp(buzz, 2200) + lp(noise(0.18), 900) * env(len(x), 0.002, 0.05, 3) * 0.3)
# blade shing
x = t(0.22); sh = bp(noise(0.22), 4000, 9000) * env(len(x), 0.001, 0.05, 2) + np.sin(2 * np.pi * 5200 * x) * env(len(x), 0.001, 0.08, 3) * 0.3
save('blade', sh, 0.6)
# coin
def coin():
    a = np.sign(np.sin(2 * np.pi * 988 * t(0.07))) * 0.5 * env(int(SR * 0.07), 0.001, 0.05, 2)
    b = np.sign(np.sin(2 * np.pi * 1319 * t(0.22))) * 0.5 * env(int(SR * 0.22), 0.001, 0.12, 3)
    shim = bell(2637, 0.3, 1.5, 0.6, 6) * 0.25
    return lp(mix(a, at(b, 0.06, 0.3), at(shim, 0.06, 0.36)), 7000)
save('coin', coin(), 0.75)
# castle hit thud
x = t(0.16); thud = np.sin(sweep(150, 55, 0.16)) * env(len(x), 0.002, 0.06, 2) + lp(noise(0.16), 1200) * env(len(x), 0.001, 0.03, 2) * 0.6
save('hit', thud)
# big explosion
x = t(1.6); n = len(x)
nz = noise(1.6)
cut = 3500 * np.exp(-x * 2.2) + 150
boom = np.zeros(n); seg = 2205
for i in range(0, n, seg):
    boom[i:i + seg] = lp(nz[i:i + seg], cut[i])
boom *= env(n, 0.005, 0.5, 2.2)
sub = np.sin(sweep(90, 32, 0.9)) * env(int(SR * 0.9), 0.003, 0.35, 2.5)
crack = hp(noise(0.05), 2000) * env(int(SR * 0.05), 0.001, 0.02, 2)
save('boom', mix(boom, sub * 1.2, crack * 0.6))
# small explosion (bombs, gate break)
x = t(0.5); sb = mix(lp(noise(0.5), 1600) * env(len(x), 0.002, 0.15, 2), np.sin(sweep(140, 45, 0.35)) * env(int(SR * 0.35), 0.002, 0.12, 2))
save('boom_s', sb)
# launch shot
x = t(0.09); shot = bp(noise(0.09), 250, 1400) * env(len(x), 0.002, 0.03, 2) + np.sin(sweep(260, 110, 0.09)) * env(len(x), 0.002, 0.04, 2) * 0.7
save('shot', shot, 0.7)
# champion launch: whoosh + power chord
x = t(0.7); wh = bp(noise(0.7), 300, 2500) * np.sin(np.pi * x / 0.7) ** 2 * 0.6
chord = sum(np.sign(np.sin(2 * np.pi * f * x)) for f in [110, 165, 220]) / 3
chord = lp(chord, 1800) * env(len(x), 0.01, 0.4, 2)
save('champ', mix(wh, at(chord, 0.15, 0.85)))
# giant stomp
x = t(0.5); st = mix(np.sin(sweep(80, 35, 0.5)) * env(len(x), 0.003, 0.2, 2), lp(noise(0.3), 500) * env(int(SR * 0.3), 0.002, 0.08, 2) * 0.7)
save('stomp', st)
# merge (jelly gulp, rising)
x = t(0.45); mg = np.sin(sweep(180, 720, 0.45)) * env(len(x), 0.02, 0.3, 1.5) + np.sin(sweep(90, 360, 0.45)) * 0.5 * env(len(x), 0.02, 0.3, 1.5)
save('merge', lp(mg + 0.3 * np.sin(3 * sweep(180, 720, 0.45)) * env(len(x), 0.02, 0.2, 2), 3000))
# star
def chime(f): return mix(bell(f, 0.6, 2.0, 1.5, 3.5), bell(f * 2, 0.4, 3.0, 0.8, 6) * 0.3)
save('star', chime(1318))
# praise sparkle arpeggio
arp = mix(*[at(chime(f) * 0.8, i * 0.06, 0.9) for i, f in enumerate([784, 988, 1175, 1568])])
save('praise', arp)
# UI click
x = t(0.05); save('click', np.sin(sweep(1400, 900, 0.05)) * env(len(x), 0.001, 0.015, 2), 0.6)
# whoosh (transition)
x = t(0.4); save('whoosh', bp(noise(0.4), 400, 3000) * np.sin(np.pi * x / 0.4) ** 3, 0.6)

# ---- win fanfare
def tone(f, d, kind='saw', v=1.0):
    x = t(d)
    if kind == 'saw': w = 2 * (x * f % 1) - 1
    elif kind == 'sq': w = np.sign(np.sin(2 * np.pi * f * x))
    else: w = np.sin(2 * np.pi * f * x)
    return lp(w, 3500) * env(len(x), 0.01, d * 0.6, 1.5) * v
notes = [(523, 0, .14), (659, .14, .14), (784, .28, .14), (1046, .42, .5), (988, .95, .12), (1046, 1.08, .6)]
fan = mix(*[at(tone(f, d + .1, 'sq', .5) + tone(f / 2, d + .1, 'saw', .4), s, 2.0) for f, s, d in notes])
kick = lambda: np.sin(sweep(120, 45, 0.18)) * env(int(SR * 0.18), 0.002, 0.07, 2)
fan = mix(fan, at(kick(), 0, 2), at(kick(), .42, 2), at(kick(), 1.08, 2), at(bp(noise(0.6), 3000, 9000) * env(int(SR * .6), .002, .3, 2) * .3, 1.08, 2))
save('win', fan)
# lose
lnotes = [(392, 0, .25), (370, .28, .25), (349, .56, .25), (330, .84, .7)]
lo = mix(*[at(tone(f, d + .1, 'saw', .6), s, 1.8) for f, s, d in lnotes])
save('lose', lo)

# ---- music loop: 120 bpm, 16 bars, C major / A minor pentatonic, bright & bouncy
BPM = 120; beat = 60 / BPM; bars = 16; L = bars * 4 * beat
N = int(SR * L); musL = np.zeros(N); musR = np.zeros(N)
def add(buf, x, s):
    i = int(SR * s); e = min(N, i + len(x)); buf[i:e] += x[:e - i]
def addst(x, s, pan=0.0):
    add(musL, x * (1 - max(0, pan)), s); add(musR, x * (1 + min(0, pan)), s)
chords = [[60, 64, 67], [57, 60, 64], [65, 69, 72], [67, 71, 74]]  # C Am F G
mf = lambda m: 440 * 2 ** ((m - 69) / 12)
for bar in range(bars):
    ch = chords[bar % 4]; t0 = bar * 4 * beat
    for b in range(4):  # drums
        addst(kick() * 0.9, t0 + b * beat)
        if b % 2 == 1: addst(bp(noise(0.15), 1500, 7000) * env(int(SR * .15), .001, .06, 2) * 0.45, t0 + b * beat)
        for h in range(2): addst(hp(noise(0.04), 7000) * env(int(SR * .04), .001, .015, 2) * 0.18, t0 + b * beat + h * beat / 2, 0.3)
    for b in range(8):  # bass
        f = mf(ch[0] - 24 + (7 if b % 4 == 3 else 0)); d = beat / 2 * 0.9
        x = t(d); w = 2 * (x * f % 1) - 1
        addst(lp(w, 700) * env(len(x), .005, .15, 2) * 0.55, t0 + b * beat / 2)
    for c in ch:  # pad
        x = t(4 * beat); w = (2 * (x * mf(c) % 1) - 1) + (2 * (x * mf(c) * 1.005 % 1) - 1)
        addst(lp(w, 1200) * np.minimum(1, x / 0.3) * np.minimum(1, (4 * beat - x) / 0.3) * 0.06, t0, -0.2 if c == ch[1] else 0.2)
mel = [72, 74, 76, 79, 76, 74, 72, 69, 72, 74, 76, 74, 72, 69, 67, 69]
for bar in range(bars):
    if bar % 8 >= 6: continue
    for k in range(4):
        m = mel[(bar * 4 + k) % len(mel)]; s = bar * 4 * beat + k * beat + (beat / 2 if k % 2 else 0)
        x = t(beat * 0.45); w = np.sign(np.sin(2 * np.pi * mf(m) * x)) * 0.5 + np.sin(2 * np.pi * mf(m) * 2 * x) * 0.3
        addst(lp(w, 4000) * env(len(x), .003, .12, 2) * 0.22, s, 0.15 if k % 2 else -0.15)
save('music', musL, 0.8, stereo=musR)
print('done', sorted(os.listdir(OUT)))
