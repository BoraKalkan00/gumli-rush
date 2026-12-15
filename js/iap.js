// Purchases: "Remove Ads" (one-time, no_ads) and the Gumli Pass (consumable, gumli_pass, bought once per season).
// One-time "Remove Ads" purchase through Google Play Billing (@capgo/native-purchases). Product id: no_ads (create it in Play Console as a one-time product).
export const NO_ADS_ID = 'no_ads', PASS_ID = 'gumli_pass';
const plug = () => (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.NativePurchases) || null;
const owns = (list) => (list || []).some(p => p.productIdentifier === NO_ADS_ID && (p.purchaseState === undefined || String(p.purchaseState) === '1'));

// -> { available, price, owned }
export async function iapInit() {
  const A = plug(); if (!A) return { available: false };
  try {
    const sup = await A.isBillingSupported();
    if (!sup || !sup.isBillingSupported) return { available: false };
    let price = '', available = false, owned = false;
    let passPrice = '';
    try { const r = await A.getProducts({ productIdentifiers: [NO_ADS_ID, PASS_ID], productType: 'inapp' }); for (const p of (r && r.products) || []) { if (p.identifier === PASS_ID || p.productIdentifier === PASS_ID) passPrice = p.priceString || ''; else { available = true; price = p.priceString || ''; } } } catch (e) { /* products not set up yet */ }
    try { const r = await A.getPurchases({ productType: 'inapp' }); owned = owns(r && r.purchases); } catch (e) { /* ignore */ }
    return { available, price, owned, passPrice };
  } catch (e) { return { available: false }; }
}
export async function buyNoAds() {
  const A = plug(); if (!A) return false;
  try {
    const tr = await A.purchaseProduct({ productIdentifier: NO_ADS_ID, productType: 'inapp', quantity: 1, isConsumable: false, autoAcknowledgePurchases: true });
    return !!tr && (tr.purchaseState === undefined || String(tr.purchaseState) === '1');
  } catch (e) { return false; }
}
export async function restoreNoAds() {
  const A = plug(); if (!A) return false;
  try { await A.restorePurchases(); const r = await A.getPurchases({ productType: 'inapp' }); return owns(r && r.purchases); } catch (e) { return false; }
}
export async function buyPass() {
  const A = plug(); if (!A) return false;
  try {
    const tr = await A.purchaseProduct({ productIdentifier: PASS_ID, productType: 'inapp', quantity: 1, isConsumable: true, autoAcknowledgePurchases: true });
    return !!tr && (tr.purchaseState === undefined || String(tr.purchaseState) === '1');
  } catch (e) { return false; }
}
