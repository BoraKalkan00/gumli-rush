// Remote config: defaults live here; Firebase Remote Config (Android app) can override any of them.
export const DEFAULTS = {
  inter_first_level: 5, inter_level_gap: 2, inter_min_sec: 75, inter_skip_after_reward_sec: 60, inter_skip_after_losses: 2,
  reward_mult: 3, revive_enabled: true, revive_sec: 5, revive_shield: 5, free_coins_cd_min: 5,
  coin_mult: 1, upgrade_cost_mult: 1, difficulty_mult: 1, skin_per_win: 34, max_units: 1500, perf_auto: true,
  hook_merge: true, hook_roulette: true, hook_chain: true, hook_mega100: true,
};
const KEY = 'gumli_rc_v1';
export const CFG = Object.assign({}, DEFAULTS);
try { const c = JSON.parse(localStorage.getItem(KEY) || 'null'); if (c && typeof c === 'object') for (const k in DEFAULTS) if (typeof c[k] === typeof DEFAULTS[k]) CFG[k] = c[k]; } catch (e) { /* ignore */ }

// Fetch new values in the background; they apply from the next level (cached for the next launch too).
export async function fetchRemote() {
  const RC = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.FirebaseRemoteConfig;
  if (!RC) return;
  try {
    await RC.fetchAndActivate();
    for (const k in DEFAULTS) {
      const d = DEFAULTS[k];
      try {
        if (typeof d === 'boolean') { const r = await RC.getBoolean({ key: k }); if (r && r.source !== 'static') CFG[k] = !!r.value; }
        else if (typeof d === 'number') { const r = await RC.getNumber({ key: k }); if (r && r.source !== 'static' && Number.isFinite(r.value)) CFG[k] = r.value; }
      } catch (e) { /* keep default */ }
    }
    localStorage.setItem(KEY, JSON.stringify(CFG));
  } catch (e) { /* offline or not configured */ }
}
