export const DEFAULTS = {
  apiBase: '/api',
  endpoints: {
    lookup: '/api/lookup',
    orders: '/api/orders',
    support: '/api/support',
    config: '/api/config'
  },
  upi: {
    id: 'lootvault@upi',
    name: 'LootVault',
    handleDisplay: 'lootvault@upi'
  },
  defaultPayment: 'UPI QR / GPay / PhonePe',
  paymentMethods: [
    { label: 'UPI / QR', value: 'UPI QR / GPay / PhonePe', hint: 'Instant Zero Fee' },
    { label: 'Paytm', value: 'Paytm Wallet', hint: 'Wallet & UPI' },
    { label: 'Cards', value: 'Debit / Credit Card', hint: 'Visa / RuPay' },
    { label: 'NetBanking', value: 'NetBanking', hint: 'All Indian Banks' }
  ],
  packs: [
    { id: 1, title: '100 Diamonds', bonus: '+10 Bonus', price: 80, tag: 'STARTER' },
    { id: 2, title: '310 Diamonds', bonus: '+31 Bonus', price: 240, tag: 'POPULAR' },
    { id: 3, title: '520 Diamonds', bonus: '+52 Bonus', price: 400, tag: 'BEST VALUE' },
    { id: 4, title: '1060 Diamonds', bonus: '+106 Bonus', price: 800, tag: '' },
    { id: 5, title: '2180 Diamonds', bonus: '+218 Bonus', price: 1600, tag: '' },
    { id: 6, title: 'Weekly Membership', bonus: '450 Diamonds Total', price: 159, tag: 'VIP PASS' }
  ]
};

// Fetch live store config from the backend. Falls back to DEFAULTS if the API is unavailable.
export async function loadConfig() {
  try {
    const res = await fetch(DEFAULTS.endpoints.config);
    const data = await res.json();
    if (data.success && data.config) {
      const c = data.config;
      return {
        ...DEFAULTS,
        upi: { id: c.upiId || DEFAULTS.upi.id, name: 'LootVault', handleDisplay: c.upiId || DEFAULTS.upi.id },
        defaultPayment: DEFAULTS.defaultPayment,
        paymentMethods: DEFAULTS.paymentMethods,
        packs: Array.isArray(c.diamondPacks) && c.diamondPacks.length > 0 ? c.diamondPacks : DEFAULTS.packs,
        activeOfferBanner: c.activeOfferBanner,
        qrCodeUrl: c.qrCodeUrl,
        supportEmail: c.supportEmail || DEFAULTS.supportEmail || 'support@lootvault.in'
      };
    }
  } catch (err) {
    console.warn('Using default config (API unavailable):', err.message);
  }
  return { ...DEFAULTS };
}