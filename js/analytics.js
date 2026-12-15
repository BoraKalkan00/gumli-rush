// Analytics: GameAnalytics (web SDK, works inside the app) + Firebase Analytics (Android app).
import { KEYS } from './keys.js';
let ga = null;
const queue = [];
const fb = () => (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.FirebaseAnalytics) || null;
export const lv = (n) => 'level_' + String(n).padStart(3, '0');

export function initAnalytics() {
  if (!KEYS.gaGameKey || !KEYS.gaSecretKey) return;
  const s = document.createElement('script'); s.src = 'lib/GameAnalytics.min.js';
  s.onload = () => {
    try {
      const G = window.gameanalytics.GameAnalytics;
      G.setEnabledInfoLog(false); G.configureBuild(KEYS.build);
      G.configureAvailableResourceCurrencies(['coins']); G.configureAvailableResourceItemTypes(['level', 'reward', 'upgrade', 'skin', 'building', 'daily', 'mine']);
      G.initialize(KEYS.gaGameKey, KEYS.gaSecretKey);
      ga = G; while (queue.length) queue.shift()();
    } catch (e) { ga = null; }
  };
  document.head.appendChild(s);
}
function gaCall(f) { if (ga) { try { f(ga); } catch (e) { /* ignore */ } } else if (KEYS.gaGameKey && queue.length < 200) queue.push(() => { try { f(ga); } catch (e) { /* ignore */ } }); }
function fbLog(name, params) { const F = fb(); if (F) F.logEvent({ name, params }).catch(() => {}); }

// status: 'start' | 'complete' | 'fail'
export function progression(status, n, score, extra = {}) {
  const st = status === 'start' ? 1 : status === 'complete' ? 2 : 3;
  gaCall(G => G.addProgressionEvent(st, lv(n), undefined, undefined, score === undefined ? undefined : Math.round(score)));
  if (status === 'start') fbLog('level_start', Object.assign({ level: n }, extra));
  else fbLog('level_end', Object.assign({ level: n, result: status }, extra));
}
export function design(id, value) { gaCall(G => (value === undefined ? G.addDesignEvent(id) : G.addDesignEvent(id, value))); }
// action: 'offer' | 'show' | 'reward' | 'fail'
export function adEvent(action, rewarded, placement) {
  if (action === 'offer') { design(`ad:${placement}:offer`); return; }
  const a = action === 'show' ? 2 : action === 'reward' ? 4 : 3;
  gaCall(G => G.addAdEvent(a, rewarded ? 2 : 4, 'admob', placement));
  fbLog('ad_' + action, { placement, type: rewarded ? 'rewarded' : 'interstitial' });
}
export function coins(source, amount, itemType, itemId) {
  if (!amount) return;
  gaCall(G => G.addResourceEvent(source ? 1 : 2, 'coins', Math.abs(Math.round(amount)), itemType, itemId));
  fbLog(source ? 'earn_virtual_currency' : 'spend_virtual_currency', { virtual_currency_name: 'coins', value: Math.abs(Math.round(amount)), item_name: itemId });
}
export function fbEvent(name, params) { fbLog(name, params || {}); }

let errCount = 0;
export function errorEvent(msg) {
  if (errCount++ > 8) return;
  const m = String(msg || 'unknown').slice(0, 200);
  gaCall(G => G.addErrorEvent(4, m));
  fbLog('js_error', { message: m.slice(0, 100) });
}
