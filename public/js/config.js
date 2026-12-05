const DEFAULTS = {
  // Moved to window.LootConfig for browser global access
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
  // Default packs structure: { freefire: [...], bgmi: [...], unban: [...] }
  packs: {
    freefire: [
      { id: 1, title: '100 Diamonds', bonus: '+10 Bonus', price: 80, tag: 'STARTER' },
      { id: 2, title: '310 Diamonds', bonus: '+31 Bonus', price: 240, tag: 'POPULAR' },
      { id: 3, title: '520 Diamonds', bonus: '+52 Bonus', price: 400, tag: 'BEST VALUE' },
      { id: 4, title: '1060 Diamonds', bonus: '+106 Bonus', price: 800, tag: '' },
      { id: 5, title: '2180 Diamonds', bonus: '+218 Bonus', price: 1600, tag: '' },
      { id: 6, title: 'Weekly Membership', bonus: '450 Diamonds Total', price: 159, tag: 'VIP PASS' }
    ],
    bgmi: [
      { id: 1, title: '60 UC - ₹75', bonus: '', price: 75, tag: 'STARTER' },
      { id: 2, title: '300 + 25 UC - ₹380', bonus: '', price: 380, tag: 'POPULAR' },
      { id: 3, title: '600 + 60 UC - ₹750', bonus: '', price: 750, tag: 'BEST VALUE' },
      { id: 4, title: '1500 + 300 UC - ₹1900', bonus: '', price: 1900, tag: '' },
      { id: 5, title: '3000 + 850 UC - ₹3800', bonus: '', price: 3800, tag: '' },
      { id: 6, title: '6000 + 2100 UC - ₹7500', bonus: '', price: 7500, tag: 'BEST VALUE' }
    ],
    bgmi: [
      { id: 101, title: '12 UC + 1 Bonus UC', price: 15, bonus: '₹1.15/UC', tier: 1 },
      { id: 102, title: '24 UC + 2 Bonus UC', price: 30, bonus: '₹1.15/UC', tier: 2 },
      { id: 103, title: '60 UC + 6 Bonus UC', price: 75, bonus: '₹1.14/UC', tier: 2 },
      { id: 104, title: '300 UC + 60 Bonus UC', price: 380, bonus: '₹1.06/UC', tier: 3 },
      { id: 105, title: '600 UC + 120 Bonus UC', price: 750, bonus: '₹1.04/UC', tier: 3 },
      { id: 106, title: '1500 UC + 450 Bonus UC', price: 1900, bonus: '₹0.97/UC', tier: 4 },
      { id: 107, title: '3000 UC + 1050 Bonus UC', price: 3800, bonus: '₹0.94/UC', tier: 4 },
      { id: 108, title: '6000 UC + 2400 Bonus UC', price: 7500, bonus: '₹0.89/UC', tier: 5 },
      { id: 109, title: '13040 UC + 5140 Bonus UC', price: 16300, bonus: '₹0.90/UC', tier: 5, fullWidth: true }
    ],
    unban: [
      { id: 1, title: 'Standard Ban Appeal & Official Ticket Filing - ₹199', bonus: '', price: 199 },
      { id: 2, title: 'Priority Review & Account Recovery Assistance - ₹499', bonus: '', price: 499 },
      { id: 3, title: 'VIP Deep Audit & Garena Support Escalation - ₹999', bonus: '', price: 999 }
    ]
  }
};

// Fetch live store config from the backend. Falls back to defaults if the API is unavailable.
window.loadConfig = async function() {
  try {
    const res = await fetch(DEFAULTS.endpoints.config);
    const data = await res.json();
    if (data.success && data.config) {
      const c = data.config;
      // Normalize config packs into { freefire, bgmi, unban } structure
      const normalizedPacks = {
        freefire: Array.isArray(c.diamondPacks) && c.diamondPacks.length > 0 ? c.diamondPacks : DEFAULTS.packs.freefire,
        bgmi: Array.isArray(c.bgmiPacks) && c.bgmiPacks.length > 0 ? c.bgmiPacks : DEFAULTS.packs.bgmi,
        unban: Array.isArray(c.unbanPacks) && c.unbanPacks.length > 0 ? c.unbanPacks : DEFAULTS.packs.unban
      };
      return {
        ...DEFAULTS,
        upi: { id: c.upiId || DEFAULTS.upi.id, name: 'LootVault', handleDisplay: c.upiId || DEFAULTS.upi.id },
        defaultPayment: DEFAULTS.defaultPayment,
        paymentMethods: DEFAULTS.paymentMethods,
        packs: normalizedPacks,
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
window.LootConfig = { DEFAULTS };