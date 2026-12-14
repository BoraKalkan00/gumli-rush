// Ads: Google AdMob in the Android app (via @capacitor-community/admob), a short simulated ad on the web.
// To go live, replace the TEST ids below with your own AdMob ad unit ids (and the app id in the build workflow).
export const ADS_CONFIG = {
  rewarded: 'ca-app-pub-3940256099942544/5224354917',      // Google test rewarded unit
  interstitial: 'ca-app-pub-3940256099942544/1033173712',  // Google test interstitial unit
  testing: true,
  firstInterstitialLevel: 4, levelsBetween: 2, minGapSec: 75,
};

const plugin = () => (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob) || null;
let ready = false, lastAd = 0, levelsSince = 0, busy = false;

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
export function showRewarded() {
  if (busy) return Promise.resolve(false);
  busy = true;
  const A = plugin();
  const finish = (ok) => { busy = false; lastAd = Date.now() / 1000; levelsSince = 0; if (A) preload(); return ok; };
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
export function maybeInterstitial(level) {
  levelsSince++;
  const now = Date.now() / 1000;
  if (level < ADS_CONFIG.firstInterstitialLevel || levelsSince < ADS_CONFIG.levelsBetween || now - lastAd < ADS_CONFIG.minGapSec || busy) return Promise.resolve(false);
  const A = plugin();
  busy = true;
  const finish = () => { busy = false; lastAd = Date.now() / 1000; levelsSince = 0; if (A) preload(); return true; };
  if (!A || !ready) return webAd(false).then(finish);
  return A.showInterstitial().catch(() => {}).then(finish);
}

// Web stand-in so the flow can be tried in a browser.
function webAd(rewarded) {
  return new Promise((resolve) => {
    const o = document.getElementById('adsim'); if (!o) { resolve(true); return; }
    let n = rewarded ? 3 : 2; o.querySelector('b').textContent = rewarded ? 'Rewarded ad (test)' : 'Ad (test)';
    const s = o.querySelector('span'); s.textContent = n; o.style.display = 'flex';
    const iv = setInterval(() => { n--; s.textContent = n; if (n <= 0) { clearInterval(iv); o.style.display = 'none'; resolve(true); } }, 1000);
  });
}
