// Ads: Google AdMob in the Android app (via @capacitor-community/admob), a short simulated ad on the web.
// To go live, replace the TEST ids below with your own AdMob ad unit ids (and the app id in the build workflow).
import { CFG } from './config.js';
import { adEvent } from './analytics.js';
import { t } from './i18n.js';
export const ADS_CONFIG = {
  rewarded: 'ca-app-pub-3940256099942544/5224354917',      // Google test rewarded unit
  interstitial: 'ca-app-pub-3940256099942544/1033173712',  // Google test interstitial unit
  testing: true,
};

const plugin = () => (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob) || null;
let noAds = false;
export function setNoAds(v) { noAds = !!v; }
let ready = false, lastAd = 0, lastReward = 0, levelsSince = 0, busy = false, losses = 0;

export async function initAds() {
  const A = plugin(); if (!A) return;
  try { await A.initialize({ initializeForTesting: ADS_CONFIG.testing }); ready = true; preload(); } catch (e) { ready = false; }
}
async function preload() {
  const A = plugin(); if (!A || !ready) return;
  try { await A.prepareRewardVideoAd({ adId: ADS_CONFIG.rewarded, isTesting: ADS_CONFIG.testing }); } catch (e) { /* will retry on show */ }
  try { await A.prepareInterstitial({ adId: ADS_CONFIG.interstitial, isTesting: ADS_CONFIG.testing }); } catch (e) { /* ignore */ }
}

// Resolves true only if the player watched the ad to the end.
export function showRewarded(placement = 'unknown') {
  if (busy) return Promise.resolve(false);
  busy = true; adEvent('show', true, placement);
  const A = plugin();
  const finish = (ok) => { busy = false; lastAd = lastReward = Date.now() / 1000; levelsSince = 0; adEvent(ok ? 'reward' : 'fail', true, placement); if (A) preload(); return ok; };
  if (!A || !ready) return webAd(true).then(finish);
  return new Promise((resolve) => {
    let rewarded = false, settled = false; const subs = [];
    const done = () => { if (settled) return; settled = true; subs.forEach(s => s.then ? s.then(h => h.remove()) : s.remove && s.remove()); resolve(finish(rewarded)); };
    try {
      subs.push(A.addListener('onRewardedVideoAdReward', () => { rewarded = true; }));
      subs.push(A.addListener('onRewardedVideoAdDismissed', () => setTimeout(done, 100)));
      subs.push(A.addListener('onRewardedVideoAdFailedToShow', done));
      subs.push(A.addListener('onRewardedVideoAdFailedToLoad', done));
    } catch (e) { /* ignore */ }
    A.prepareRewardVideoAd({ adId: ADS_CONFIG.rewarded, isTesting: ADS_CONFIG.testing }).catch(() => {})
      .then(() => A.showRewardVideoAd())
      .then((item) => { if (item && (item.amount !== undefined || item.type)) rewarded = true; setTimeout(done, 300); })
      .catch(done);
    setTimeout(done, 90000);
  });
}

// Called after each finished level; shows an interstitial when the pacing rules allow it.
export function noteReward() { lastReward = Date.now() / 1000; }
export function maybeInterstitial(level, lost = false) {
  levelsSince++; losses = lost ? losses + 1 : 0;
  const now = Date.now() / 1000;
  if (noAds || level < CFG.inter_first_level || levelsSince < CFG.inter_level_gap || now - lastAd < CFG.inter_min_sec || now - lastReward < CFG.inter_skip_after_reward_sec || losses >= CFG.inter_skip_after_losses || busy) return Promise.resolve(false);
  const A = plugin();
  busy = true; adEvent('show', false, 'level_end');
  const finish = () => { busy = false; lastAd = Date.now() / 1000; levelsSince = 0; if (A) preload(); return true; };
  if (!A || !ready) return webAd(false).then(finish);
  return A.showInterstitial().catch(() => {}).then(finish);
}

// Web stand-in so the flow can be tried in a browser.
function webAd(rewarded) {
  return new Promise((resolve) => {
    const o = document.getElementById('adsim'); if (!o) { resolve(true); return; }
    let n = rewarded ? 3 : 2; o.querySelector('b').textContent = t(rewarded ? 'Rewarded ad (test)' : 'Ad (test)');
    const s = o.querySelector('span'); s.textContent = n; o.style.display = 'flex';
    const iv = setInterval(() => { n--; s.textContent = n; if (n <= 0) { clearInterval(iv); o.style.display = 'none'; resolve(true); } }, 1000);
  });
}
