const ADMIN_EMAIL = 'sawansk724@gmail.com';
const STORAGE_KEY = 'lootvault_admin_token';

const MIDASBUY_9_PACKS = [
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

let state = {
  token: localStorage.getItem(STORAGE_KEY) || '',
  config: {
    upiId: 'lootvault@upi',
    upiName: 'LootVault',
    qrUrl: '',
    supportContact: 'support@lootvault.in',
    brandName: 'LootVault.in',
    tagline: 'Digital Gaming Storefront',
    heroTitle: 'Direct Player UID Top-Up & Gaming Assistance',
    heroSubtitle: 'Verify your Player UID, choose your bundle, and pay securely via UPI or NetBanking. No account password required.',
    tab1Label: 'Diamond Top-Up',
    tab2Label: 'BGMI UC Store',
    tab3Label: 'FF ID Unban Service',
    banner: '',
    bgmiPacks: [...MIDASBUY_9_PACKS],
    diamondPacks: [],
    unbanPacks: []
  },
  orders: [],
  tickets: []
};

function showToast(msg, isErr = false) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.style.borderColor = isErr ? '#ef4444' : '#d8b979';
  t.style.color = isErr ? '#fca5a5' : '#f5e2b3';
  t.classList.remove('hidden');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.add('hidden'), 3200);
}

function authHeaders() {
  return {
    'Content-Type': 'application/json',
    'x-admin-email': ADMIN_EMAIL,
    'x-admin-token': state.token,
    'Authorization': 'Bearer ' + state.token
  };
}

function showDashboard() {
  document.getElementById('loginScreen').classList.add('hidden');
  document.getElementById('adminApp').classList.remove('hidden');
  loadAllData();
}

function showLogin() {
  document.getElementById('adminApp').classList.add('hidden');
  document.getElementById('loginScreen').classList.remove('hidden');
}

async function handleLogin(e) {
  e.preventDefault();
  const email = (document.getElementById('adminEmail').value || '').trim().toLowerCase();
  const password = (document.getElementById('adminPassword').value || '').trim();
  const errEl = document.getElementById('loginError');
  errEl.classList.add('hidden');

  if (email !== ADMIN_EMAIL) {
    errEl.textContent = 'Access denied. Only ' + ADMIN_EMAIL + ' is authorized.';
    errEl.classList.remove('hidden');
    return;
  }
  if (!password) {
    errEl.textContent = 'Please enter your admin password or PIN.';
    errEl.classList.remove('hidden');
    return;
  }

  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Invalid admin password');
    }
    state.token = data.token || password;
    localStorage.setItem(STORAGE_KEY, state.token);
    showToast('Welcome back, ' + ADMIN_EMAIL);
    showDashboard();
  } catch (err) {
    errEl.textContent = err.message || 'Login failed';
    errEl.classList.remove('hidden');
  }
}

async function loadAllData() {
  try {
    const cfgRes = await fetch('/api/config');
    const cfgData = await cfgRes.json();
    if (cfgData && cfgData.config) {
      const c = cfgData.config;
      state.config = {
        ...state.config,
        ...c,
        bgmiPacks: Array.isArray(c.bgmiPacks) && c.bgmiPacks.length ? c.bgmiPacks : [...MIDASBUY_9_PACKS],
        diamondPacks: Array.isArray(c.diamondPacks) ? c.diamondPacks : [],
        unbanPacks: Array.isArray(c.unbanPacks) ? c.unbanPacks : []
      };
    }
  } catch (_) {}

  try {
    const ordRes = await fetch('/api/admin/orders', { headers: authHeaders() });
    if (ordRes.status === 401 || ordRes.status === 403) {
      localStorage.removeItem(STORAGE_KEY);
      showLogin();
      return;
    }
    const ordData = await ordRes.json();
    state.orders = ordData.orders || [];
  } catch (_) {}

  try {
    const tktRes = await fetch('/api/admin/tickets', { headers: authHeaders() });
    const tktData = await tktRes.json();
    state.tickets = tktData.tickets || [];
  } catch (_) {}

  renderAll();
}

function renderAll() {
  renderOrders();
  renderBgmiEditor();
  renderSimplePackEditor('ffPacksEditor', state.config.diamondPacks, 'diamond');
  renderSimplePackEditor('unbanPacksEditor', state.config.unbanPacks, 'unban');
  fillBrandingFields();
  renderTickets();
}

function renderOrders() {
  const total = state.orders.length;
  const revenue = state.orders.reduce((s, o) => s + (Number(o.amount || o.price) || 0), 0);
  const pending = state.orders.filter(o => (o.status || 'Pending') === 'Pending').length;
  document.getElementById('statOrders').textContent = total;
  document.getElementById('statRevenue').textContent = '₹' + revenue.toLocaleString('en-IN');
  document.getElementById('statPending').textContent = pending;

  const tbody = document.getElementById('ordersBody');
  if (!state.orders.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="color:#a69c8b;text-align:center;">No orders yet.</td></tr>';
    return;
  }
  tbody.innerHTML = state.orders.map(o => `
    <tr>
      <td>${o.id || o.orderId || '-'}</td>
      <td>${o.game || 'Top-Up'}</td>
      <td><strong>${o.uid || o.playerUid || '-'}</strong></td>
      <td>${o.packTitle || o.pack || '-'}</td>
      <td>₹${o.amount || o.price || 0}</td>
      <td>
        <select onchange="updateOrderStatus('${o.id || o.orderId}', this.value)" style="background:#0e0d0b;color:#f4efe6;border:1px solid rgba(216,185,121,0.3);padding:5px 8px;border-radius:6px;">
          <option value="Pending" ${(o.status || 'Pending') === 'Pending' ? 'selected' : ''}>Pending</option>
          <option value="Completed" ${o.status === 'Completed' ? 'selected' : ''}>Completed</option>
          <option value="Refunded" ${o.status === 'Refunded' ? 'selected' : ''}>Refunded</option>
        </select>
      </td>
    </tr>
  `).join('');
}

window.updateOrderStatus = async function(id, status) {
  try {
    await fetch('/api/admin/orders/' + encodeURIComponent(id), {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ status })
    });
    showToast('Order status updated to ' + status);
  } catch (e) {
    showToast('Failed to update status', true);
  }
};

function renderBgmiEditor() {
  const wrap = document.getElementById('bgmiPacksEditor');
  wrap.innerHTML = state.config.bgmiPacks.map((p, idx) => `
    <div style="display:grid;grid-template-columns:2fr 1fr 1.2fr 1fr 2fr auto;gap:8px;align-items:center;margin-bottom:10px;background:#1d1a15;padding:10px;border-radius:10px;border:1px solid rgba(216,185,121,0.18);">
      <input type="text" value="${p.title || ''}" placeholder="Title (e.g. 60 UC + 6 Bonus UC)" onchange="updateBgmiField(${idx}, 'title', this.value)" style="background:#0e0d0b;color:#f4efe6;border:1px solid rgba(216,185,121,0.25);padding:8px;border-radius:8px;" />
      <input type="number" value="${p.price || 0}" placeholder="Price ₹" onchange="updateBgmiField(${idx}, 'price', Number(this.value))" style="background:#0e0d0b;color:#f4efe6;border:1px solid rgba(216,185,121,0.25);padding:8px;border-radius:8px;" />
      <input type="text" value="${p.bonus || ''}" placeholder="Rate (₹1.15/UC)" onchange="updateBgmiField(${idx}, 'bonus', this.value)" style="background:#0e0d0b;color:#f4efe6;border:1px solid rgba(216,185,121,0.25);padding:8px;border-radius:8px;" />
      <select onchange="updateBgmiField(${idx}, 'tier', Number(this.value))" style="background:#0e0d0b;color:#f4efe6;border:1px solid rgba(216,185,121,0.25);padding:8px;border-radius:8px;">
        <option value="1" ${(p.tier || 2) === 1 ? 'selected' : ''}>Icon Tier 1</option>
        <option value="2" ${(p.tier || 2) === 2 ? 'selected' : ''}>Icon Tier 2</option>
        <option value="3" ${(p.tier || 2) === 3 ? 'selected' : ''}>Icon Tier 3</option>
        <option value="4" ${(p.tier || 2) === 4 ? 'selected' : ''}>Icon Tier 4</option>
        <option value="5" ${(p.tier || 2) === 5 ? 'selected' : ''}>Icon Tier 5</option>
      </select>
      <input type="text" value="${p.iconUrl || ''}" placeholder="Custom Icon URL (optional)" onchange="updateBgmiField(${idx}, 'iconUrl', this.value)" style="background:#0e0d0b;color:#f4efe6;border:1px solid rgba(216,185,121,0.25);padding:8px;border-radius:8px;" />
      <button type="button" class="btn-danger" onclick="deleteBgmiPack(${idx})">Delete</button>
    </div>
  `).join('');
}

window.updateBgmiField = function(idx, key, val) {
  if (state.config.bgmiPacks[idx]) state.config.bgmiPacks[idx][key] = val;
};

window.deleteBgmiPack = function(idx) {
  state.config.bgmiPacks.splice(idx, 1);
  renderBgmiEditor();
};

function renderSimplePackEditor(elId, list, type) {
  const wrap = document.getElementById(elId);
  if (!list.length) {
    wrap.innerHTML = '<p style="color:#a69c8b;font-size:13px;">No packs configured yet. Click + Add to create one.</p>';
    return;
  }
  wrap.innerHTML = list.map((p, idx) => `
    <div style="display:grid;grid-template-columns:2fr 1fr 1.5fr 1fr auto;gap:8px;align-items:center;margin-bottom:10px;background:#1d1a15;padding:10px;border-radius:10px;border:1px solid rgba(216,185,121,0.18);">
      <input type="text" value="${p.title || ''}" placeholder="Title" onchange="updateSimpleField('${type}', ${idx}, 'title', this.value)" style="background:#0e0d0b;color:#f4efe6;border:1px solid rgba(216,185,121,0.25);padding:8px;border-radius:8px;" />
      <input type="number" value="${p.price || 0}" placeholder="Price ₹" onchange="updateSimpleField('${type}', ${idx}, 'price', Number(this.value))" style="background:#0e0d0b;color:#f4efe6;border:1px solid rgba(216,185,121,0.25);padding:8px;border-radius:8px;" />
      <input type="text" value="${p.bonus || ''}" placeholder="Bonus / Subtitle" onchange="updateSimpleField('${type}', ${idx}, 'bonus', this.value)" style="background:#0e0d0b;color:#f4efe6;border:1px solid rgba(216,185,121,0.25);padding:8px;border-radius:8px;" />
      <input type="text" value="${p.tag || ''}" placeholder="Badge (e.g. POPULAR)" onchange="updateSimpleField('${type}', ${idx}, 'tag', this.value)" style="background:#0e0d0b;color:#f4efe6;border:1px solid rgba(216,185,121,0.25);padding:8px;border-radius:8px;" />
      <button type="button" class="btn-danger" onclick="deleteSimplePack('${type}', ${idx})">Delete</button>
    </div>
  `).join('');
}

window.updateSimpleField = function(type, idx, key, val) {
  const arr = type === 'diamond' ? state.config.diamondPacks : state.config.unbanPacks;
  if (arr[idx]) arr[idx][key] = val;
};

window.deleteSimplePack = function(type, idx) {
  const arr = type === 'diamond' ? state.config.diamondPacks : state.config.unbanPacks;
  arr.splice(idx, 1);
  renderSimplePackEditor(type === 'diamond' ? 'ffPacksEditor' : 'unbanPacksEditor', arr, type);
};

function fillBrandingFields() {
  const c = state.config;
  document.getElementById('cfgUpiId').value = c.upiId || '';
  document.getElementById('cfgUpiName').value = c.upiName || '';
  document.getElementById('cfgQrUrl').value = c.qrUrl || '';
  document.getElementById('cfgSupportContact').value = c.supportContact || '';
  document.getElementById('cfgBrandName').value = c.brandName || '';
  document.getElementById('cfgTagline').value = c.tagline || '';
  document.getElementById('cfgHeroTitle').value = c.heroTitle || '';
  document.getElementById('cfgHeroSubtitle').value = c.heroSubtitle || '';
  document.getElementById('cfgTab1').value = c.tab1Label || '';
  document.getElementById('cfgTab2').value = c.tab2Label || '';
  document.getElementById('cfgTab3').value = c.tab3Label || '';
  document.getElementById('cfgBanner').value = c.banner || '';
}

function renderTickets() {
  const tbody = document.getElementById('ticketsBody');
  if (!state.tickets.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="color:#a69c8b;text-align:center;">No support tickets yet.</td></tr>';
    return;
  }
  tbody.innerHTML = state.tickets.map(t => `
    <tr>
      <td>${t.id || '-'}</td>
      <td>${t.uid || t.email || '-'}</td>
      <td>${t.message || t.issue || '-'}</td>
      <td>${t.status || 'Open'}</td>
      <td><button type="button" class="btn-outline" onclick="resolveTicket('${t.id}')">Mark Resolved</button></td>
    </tr>
  `).join('');
}

window.resolveTicket = async function(id) {
  try {
    await fetch('/api/admin/tickets/' + encodeURIComponent(id), {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ status: 'Resolved' })
    });
    showToast('Ticket marked Resolved');
    loadAllData();
  } catch (_) {
    showToast('Could not update ticket', true);
  }
};

async function saveAllChanges() {
  state.config.upiId = document.getElementById('cfgUpiId').value.trim();
  state.config.upiName = document.getElementById('cfgUpiName').value.trim();
  state.config.qrUrl = document.getElementById('cfgQrUrl').value.trim();
  state.config.supportContact = document.getElementById('cfgSupportContact').value.trim();
  state.config.brandName = document.getElementById('cfgBrandName').value.trim();
  state.config.tagline = document.getElementById('cfgTagline').value.trim();
  state.config.heroTitle = document.getElementById('cfgHeroTitle').value.trim();
  state.config.heroSubtitle = document.getElementById('cfgHeroSubtitle').value.trim();
  state.config.tab1Label = document.getElementById('cfgTab1').value.trim();
  state.config.tab2Label = document.getElementById('cfgTab2').value.trim();
  state.config.tab3Label = document.getElementById('cfgTab3').value.trim();
  state.config.banner = document.getElementById('cfgBanner').value.trim();

  try {
    const res = await fetch('/api/admin/config', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(state.config)
    });
    const data = await res.json();
    if (!res.ok || data.success === false) {
      throw new Error(data.message || 'Save failed');
    }
    showToast('Saved to Live Store!');
  } catch (err) {
    showToast(err.message || 'Error saving config', true);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('loginForm').addEventListener('submit', handleLogin);
  document.getElementById('logoutBtn').addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEY);
    state.token = '';
    showLogin();
  });
  document.getElementById('saveAllTopBtn').addEventListener('click', saveAllChanges);

  document.getElementById('resetBgmi9Btn').addEventListener('click', () => {
    state.config.bgmiPacks = JSON.parse(JSON.stringify(MIDASBUY_9_PACKS));
    renderBgmiEditor();
    showToast('Reset to 9 Midasbuy Packs — click Save All Changes');
  });

  document.getElementById('addBgmiPackBtn').addEventListener('click', () => {
    state.config.bgmiPacks.push({ id: Date.now(), title: 'New UC Pack', price: 100, bonus: '', tier: 2 });
    renderBgmiEditor();
  });

  document.getElementById('addFfPackBtn').addEventListener('click', () => {
    state.config.diamondPacks.push({ id: Date.now(), title: '100 Diamonds', price: 80, bonus: '+10 Bonus', tag: '' });
    renderSimplePackEditor('ffPacksEditor', state.config.diamondPacks, 'diamond');
  });

  document.getElementById('addUnbanPackBtn').addEventListener('click', () => {
    state.config.unbanPacks.push({ id: Date.now(), title: 'Standard ID Review', price: 199, bonus: '24-48h', tag: '' });
    renderSimplePackEditor('unbanPacksEditor', state.config.unbanPacks, 'unban');
  });

  document.querySelectorAll('#adminNavTabs .nav-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#adminNavTabs .nav-tab').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
      btn.classList.add('active');
      const target = document.getElementById('tab-' + btn.dataset.tab);
      if (target) target.classList.remove('hidden');
    });
  });

  if (state.token) {
    showDashboard();
  } else {
    showLogin();
  }
});
