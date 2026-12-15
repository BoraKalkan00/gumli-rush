// One-time "Remove Ads" purchase through Google Play Billing (@capgo/native-purchases). Product id: no_ads (create it in Play Console as a one-time product).
export const NO_ADS_ID = 'no_ads';
const plug = () => (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.NativePurchases) || null;
const owns = (list) => (list || []).some(p => p.productIdentifier === NO_ADS_ID && (p.purchaseState === undefined || String(p.purchaseState) === '1'));

// -> { available, price, owned }
export async function iapInit() {
  const A = plug(); if (!A) return { available: false };
  try {
    const sup = await A.isBillingSupported();
    if (!sup || !sup.isBillingSupported) return { available: false };
    let price = '', available = false, owned = false;
    try { const r = await A.getProducts({ productIdentifiers: [NO_ADS_ID], productType: 'inapp' }); const p = r && r.products && r.products[0]; if (p) { available = true; price = p.priceString || ''; } } catch (e) { /* product not set up yet */ }
    try { const r = await A.getPurchases({ productType: 'inapp' }); owned = owns(r && r.purchases); } catch (e) { /* ignore */ }
    return { available, price, owned };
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
