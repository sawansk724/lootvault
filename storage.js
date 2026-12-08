const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// **NEW**: Exact 9-tier BGMI UC Packs - must match public/js/config.js DEFAULT_BGMI_9_PACKS
const DEFAULT_BGMI_9_PACKS = [
  { id: 101, title: '12 UC + 1 Bonus UC', price: 15, bonus: '₹1.15/UC', tier: 1 },
  { id: 102, title: '24 UC + 2 Bonus UC', price: 30, bonus: '₹1.15/UC', tier: 2 },
  { id: 103, title: '60 UC + 6 Bonus UC', price: 75, bonus: '₹1.14/UC', tier: 2 },
  { id: 104, title: '300 UC + 60 Bonus UC', price: 380, bonus: '₹1.06/UC', tier: 3 },
  { id: 105, title: '600 UC + 120 Bonus UC', price: 750, bonus: '₹1.04/UC', tier: 3 },
  { id: 106, title: '1500 UC + 450 Bonus UC', price: 1900, bonus: '₹0.97/UC', tier: 4 },
  { id: 107, title: '3000 UC + 1050 Bonus UC', price: 3800, bonus: '₹0.94/UC', tier: 4 },
  { id: 108, title: '6000 UC + 2400 Bonus UC', price: 7500, bonus: '₹0.89/UC', tier: 5 },
  { id: 109, title: '13040 UC + 5140 Bonus UC', price: 16300, bonus: '₹0.90/UC', tier: 5, fullWidth: true }
];

const STORE_PATH = path.join(__dirname, 'data', 'store.json');
const DATA_DIR = path.join(__dirname, 'data');

function readJsonStore() {
  try {
    const data = fs.readFileSync(STORE_PATH, 'utf8');
    return JSON.parse(data);
  } catch {
    return { orders: [], supportTickets: [], config: null, lookupLogs: [] };
  }
}
function writeJsonStore(store) {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2));
  } catch (err) {
    console.warn('[Storage] Read-only FS fallback:', err.message);
  }
}

class JsonStore {
  async init() {
    // Ensure data directory exists (may fail on read-only FS like Vercel)
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    } catch (err) {
      console.warn('[Storage] Read-only FS fallback:', err.message);
    }

    // Try to write initial data if file doesn't exist; if it fails
    // (e.g., EROFS on Vercel), keep default state in memory and resolve cleanly
    if (!fs.existsSync(STORE_PATH)) {
      try {
        writeJsonStore({
          orders: [],
          supportTickets: [],
          lookupLogs: [],
          config: {
            diamondPacks: [
              { id: 1, title: '100 Diamonds', bonus: '+10 Bonus', price: 80, tag: 'STARTER' },
              { id: 2, title: '310 Diamonds', bonus: '+31 Bonus', price: 240, tag: 'POPULAR' },
              { id: 3, title: '520 Diamonds', bonus: '+52 Bonus', price: 400, tag: 'BEST VALUE' },
              { id: 4, title: '1060 Diamonds', bonus: '+106 Bonus', price: 800, tag: '' },
              { id: 5, title: '2180 Diamonds', bonus: '+218 Bonus', price: 1600, tag: '' },
              { id: 6, title: 'Weekly Membership', bonus: '450 Diamonds Total', price: 159, tag: 'VIP PASS' }
            ],
            activeOfferBanner: 'Instant Delivery Active — Verify UID & Top-Up Now!',
            upiId: process.env.UPI_ID || 'lootvault@upi',
            qrCodeUrl: '',
            supportEmail: process.env.SUPPORT_EMAIL || 'support@lootvault.in',
            updatedAt: new Date().toISOString()
          }
        });
      } catch (err) {
        console.warn('[Storage] Read-only FS fallback:', err.message);
        // Keep default seed state in memory; init resolves cleanly
      }
    }
  }
  async getConfig() {
    const store = readJsonStore();
    const c = store.config || {};
    
    // **VALIDATE**: Detect legacy 6-pack data from JSON and replace with 9-tier DEFAULT
    const legacyTitles = ['60 UC - ₹75', '300 + 25 UC - ₹380', '600 + 60 UC - ₹750', '1500 + 300 UC - ₹1900', '3000 + 850 UC - ₹3800', '6000 + 2100 UC - ₹7500'];
    const hasLegacyTitles = legacyTitles.some(t => String(c.bgmiPacks?.find(p)?.title || '').includes(t.split(' - ')[0]));
    const isWrongLength = c.bgmiPacks?.length !== 9;
    
    let bgmiPacks;
    if (hasLegacyTitles || isWrongLength) {
      console.warn('[Storage] Detected legacy 6-pack data from JSON, replacing with 9-tier DEFAULT_BGMI_9_PACKS');
      bgmiPacks = DEFAULT_BGMI_9_PACKS;
      // Sync the 9 packs into the JSON store so Admin Panel also shows/edits the 9 packs
      store.config.bgmiPacks = DEFAULT_BGMI_9_PACKS;
      writeJsonStore(store);
    } else {
      bgmiPacks = c.bgmiPacks || [];
    }
    
    return {
      diamondPacks: c.diamondPacks || [
        { id: 1, title: '100 Diamonds', bonus: '+10 Bonus', price: 80, tag: 'STARTER' },
        { id: 2, title: '310 Diamonds', bonus: '+31 Bonus', price: 240, tag: 'POPULAR' },
        { id: 3, title: '520 Diamonds', bonus: '+52 Bonus', price: 400, tag: 'BEST VALUE' },
        { id: 4, title: '1060 Diamonds', bonus: '+106 Bonus', price: 800, tag: '' },
        { id: 5, title: '2180 Diamonds', bonus: '+218 Bonus', price: 1600, tag: '' },
        { id: 6, title: 'Weekly Membership', bonus: '450 Diamonds Total', price: 159, tag: 'VIP PASS' }
      ],
      bgmiPacks: bgmiPacks,
      unbanPacks: c.unbanPacks || [
        { id: 1, title: 'Standard Ban Appeal & Official Ticket Filing - ₹199', bonus: '', price: 199 },
        { id: 2, title: 'Priority Review & Account Recovery Assistance - ₹499', bonus: '', price: 499 },
        { id: 3, title: 'VIP Deep Audit & Garena Support Escalation - ₹999', bonus: '', price: 999 }
      ],
      activeOfferBanner: c.activeOfferBanner,
      upiId: c.upiId,
      qrCodeUrl: c.qrCodeUrl,
      supportEmail: c.supportEmail,
      updatedAt: c.updatedAt
    };
  }
  async setConfig(config) {
    const store = readJsonStore();
    let diamondPacks = config.diamondPacks;
    let bgmiPacks = config.bgmiPacks;
    let unbanPacks = config.unbanPacks;

    // Handle backward compatibility: if old diamondPacks array is passed
    if (Array.isArray(config.diamondPacks) && !config.bgmiPacks) {
      diamondPacks = config.diamondPacks;
      bgmiPacks = [];
      unbanPacks = [];
    }

    // Ensure we always have valid packs arrays
    if (!Array.isArray(diamondPacks)) diamondPacks = [
      { id: 1, title: '100 Diamonds', bonus: '+10 Bonus', price: 80, tag: 'STARTER' },
      { id: 2, title: '310 Diamonds', bonus: '+31 Bonus', price: 240, tag: 'POPULAR' },
      { id: 3, title: '520 Diamonds', bonus: '+52 Bonus', price: 400, tag: 'BEST VALUE' },
      { id: 4, title: '1060 Diamonds', bonus: '+106 Bonus', price: 800, tag: '' },
      { id: 5, title: '2180 Diamonds', bonus: '+218 Bonus', price: 1600, tag: '' },
      { id: 6, title: 'Weekly Membership', bonus: '450 Diamonds Total', price: 159, tag: 'VIP PASS' }
    ];
    if (!Array.isArray(bgmiPacks)) bgmiPacks = [
      { id: 1, title: '60 UC - ₹75', bonus: '', price: 75, tag: 'STARTER' },
      { id: 2, title: '300 + 25 UC - ₹380', bonus: '', price: 380, tag: 'POPULAR' },
      { id: 3, title: '600 + 60 UC - ₹750', bonus: '', price: 750, tag: 'BEST VALUE' },
      { id: 4, title: '1500 + 300 UC - ₹1900', bonus: '', price: 1900, tag: '' },
      { id: 5, title: '3000 + 850 UC - ₹3800', bonus: '', price: 3800, tag: '' },
      { id: 6, title: '6000 + 2100 UC - ₹7500', bonus: '', price: 7500, tag: 'BEST VALUE' }
    ];
    if (!Array.isArray(unbanPacks)) unbanPacks = [
      { id: 1, title: 'Standard Ban Appeal & Official Ticket Filing - ₹199', bonus: '', price: 199 },
      { id: 2, title: 'Priority Review & Account Recovery Assistance - ₹499', bonus: '', price: 499 },
      { id: 3, title: 'VIP Deep Audit & Garena Support Escalation - ₹999', bonus: '', price: 999 }
    ];

    store.config = {
      diamondPacks,
      bgmiPacks,
      unbanPacks,
      activeOfferBanner: config.activeOfferBanner !== undefined ? config.activeOfferBanner : store.config.activeOfferBanner,
      upiId: config.upiId || store.config.upiId,
      qrCodeUrl: config.qrCodeUrl || store.config.qrCodeUrl,
      supportEmail: config.supportEmail || store.config.supportEmail,
      updatedAt: new Date().toISOString()
    };
    writeJsonStore(store);
    return store.config;
  }
  async getOrders() {
    const store = readJsonStore();
    return (store.orders || []).slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
  async createOrder(order) {
    const store = readJsonStore();
    const entry = {
      orderId: `LV-${Date.now()}`,
      ...order,
      status: order.status || 'Pending',
      createdAt: new Date().toISOString()
    };
    store.orders.push(entry);
    writeJsonStore(store);
    return entry;
  }
  async updateOrder(orderId, updates) {
    const store = readJsonStore();
    const idx = store.orders.findIndex(o => o.orderId === orderId);
    if (idx === -1) return null;
    store.orders[idx] = { ...store.orders[idx], ...updates };
    writeJsonStore(store);
    return store.orders[idx];
  }
  async getSupportTickets() {
    const store = readJsonStore();
    return (store.supportTickets || []).slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
  async createSupportTicket(ticket) {
    const store = readJsonStore();
    const entry = {
      ticketId: `LV-${Math.floor(100000 + Math.random() * 900000)}`,
      ...ticket,
      status: ticket.status || 'Open',
      createdAt: new Date().toISOString()
    };
    store.supportTickets.push(entry);
    writeJsonStore(store);
    return entry;
  }
  async updateSupportTicket(ticketId, updates) {
    const store = readJsonStore();
    const idx = store.supportTickets.findIndex(t => t.ticketId === ticketId);
    if (idx === -1) return null;
    store.supportTickets[idx] = { ...store.supportTickets[idx], ...updates };
    writeJsonStore(store);
    return store.supportTickets[idx];
  }
  async getLookupLogs() {
    const store = readJsonStore();
    return (store.lookupLogs || []).slice().sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 500);
  }
  async createLookupLog(log) {
    const store = readJsonStore();
    const entry = { id: Date.now(), ...log, timestamp: new Date().toISOString() };
    (store.lookupLogs = store.lookupLogs || []).push(entry);
    writeJsonStore(store);
    return entry;
  }
}

// ---------------------------------------------------------------------------
// Supabase store (cloud PostgreSQL)
// ---------------------------------------------------------------------------
class SupabaseStore {
  constructor() {
    this.supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
  }
  async init() {
    // Tables must be created via Supabase SQL editor or migrations.
  }
  async getConfig() {
    const { data, error } = await this.supabase.from('store_config').select('*').eq('id', 1).single();
    if (error || !data) return null;
    
    // **VALIDATE**: Detect legacy 6-pack data from DB and replace with 9-tier DEFAULT
    const legacyTitles = ['60 UC - ₹75', '300 + 25 UC - ₹380', '600 + 60 UC - ₹750', '1500 + 300 UC - ₹1900', '3000 + 850 UC - ₹3800', '6000 + 2100 UC - ₹7500'];
    const hasLegacyTitles = legacyTitles.some(t => String(data.diamond_packs?.find(p)?.title || '').includes(t.split(' - ')[0]));
    const isWrongLength = data.diamond_packs?.length !== 9;
    
    let diamondPacks;
    if (hasLegacyTitles || isWrongLength) {
      console.warn('[Supabase] Detected legacy 6-pack data from DB, replacing with 9-tier DEFAULT_BGMI_9_PACKS');
      diamondPacks = DEFAULT_BGMI_9_PACKS;
    } else {
      diamondPacks = data.diamond_packs ? JSON.parse(data.diamond_packs) : [];
    }
    
    return {
      diamondPacks: diamondPacks,
      activeOfferBanner: data.active_offer_banner,
      upiId: data.upi_id,
      qrCodeUrl: data.qr_code_url,
      supportEmail: data.support_email,
      updatedAt: data.updated_at
    };
  }
  async setConfig(config) {
    const updates = { updated_at: new Date().toISOString() };

    // Serialize packs into individual arrays for DB compatibility
    if (config.diamondPacks !== undefined) updates.diamond_packs = JSON.stringify(config.diamondPacks);
    if (config.bgmiPacks !== undefined) updates.bgmi_packs = JSON.stringify(config.bgmiPacks);
    if (config.unbanPacks !== undefined) updates.unban_packs = JSON.stringify(config.unbanPacks);
    if (config.activeOfferBanner !== undefined) updates.active_offer_banner = config.activeOfferBanner;
    if (config.upiId !== undefined) updates.upi_id = config.upiId;
    if (config.qrCodeUrl !== undefined) updates.qr_code_url = config.qrCodeUrl;
    if (config.supportEmail !== undefined) updates.support_email = config.supportEmail;

    const { data, error } = await this.supabase.from('store_config').upsert({ id: 1, ...updates }).select().single();
    if (error) throw error;
    return this.getConfig();
  }
  async getOrders() {
    const { data, error } = await this.supabase.from('orders').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  }
  async createOrder(order) {
    const orderId = `LV-${Date.now()}`;
    const { data, error } = await this.supabase.from('orders').insert({
      order_id: orderId,
      uid: order.uid,
      player_name: order.playerName,
      pack_title: order.packTitle,
      amount: order.amount,
      payment_method: order.paymentMethod,
      utr_number: order.utrNumber,
      status: order.status || 'Pending',
      created_at: new Date().toISOString()
    }).select().single();
    if (error) throw error;
    return data;
  }
  async updateOrder(orderId, updates) {
    const { data, error } = await this.supabase.from('orders').update(updates).eq('order_id', orderId).select().single();
    if (error) throw error;
    return data;
  }
  async getSupportTickets() {
    const { data, error } = await this.supabase.from('support_tickets').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  }
  async createSupportTicket(ticket) {
    const ticketId = `LV-${Math.floor(100000 + Math.random() * 900000)}`;
    const { data, error } = await this.supabase.from('support_tickets').insert({
      ticket_id: ticketId,
      uid: ticket.uid,
      nickname: ticket.nickname,
      issue_type: ticket.issueType,
      contact: ticket.contact,
      description: ticket.description,
      status: ticket.status || 'Open',
      created_at: new Date().toISOString()
    }).select().single();
    if (error) throw error;
    return data;
  }
  async updateSupportTicket(ticketId, updates) {
    const { data, error } = await this.supabase.from('support_tickets').update(updates).eq('ticket_id', ticketId).select().single();
    if (error) throw error;
    return data;
  }
  async getLookupLogs() {
    const { data, error } = await this.supabase.from('lookup_logs').select('*').order('timestamp', { ascending: false }).limit(500);
    if (error) throw error;
    return data || [];
  }
  async createLookupLog(log) {
    const { data, error } = await this.supabase.from('lookup_logs').insert({
      uid: log.uid,
      region: log.region,
      player_name: log.playerName,
      timestamp: new Date().toISOString()
    }).select().single();
    if (error) throw error;
    return data;
  }
}

// ---------------------------------------------------------------------------
// Auto-select store backend
// ---------------------------------------------------------------------------
function createStore() {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_KEY) {
    console.log('[Storage] Using Supabase backend');
    return new SupabaseStore();
  }
  console.log('[Storage] Using JSON fallback (data/store.json)');
  return new JsonStore();
}

module.exports = { createStore };