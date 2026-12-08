function getGameBadgeClass(game) {
  switch (game) {
    case 'Free Fire':
      return 'bg-[#8FC9E8] text-[#1F150E]';
    case 'BGMI':
      return 'bg-[#F52F2F] text-white';
    case 'FF Unban':
      return 'bg-[#ED64A1] text-[#2A1B11]';
    default:
      return 'bg-[#6E5641] text-[#D6C7B2]';
  }
}

function getGameBadge(game) {
  const cls = getGameBadgeClass(game);
  return `<span class="px-2 py-1 rounded text-xs font-bold ${cls}">${game}</span>`;
}

function getOrderStatusBadge(status) {
  const classes = {
    Pending: 'bg-[#FDD674] text-[#2A1B11]',
    Completed: 'bg-[#68D391] text-[#1F150E]',
    Rejected: 'bg-[#F87171] text-white'
  };
  const cls = classes[status] || 'bg-[#6E5641] text-[#D6C7B2]';
  return `<span class="px-2 py-1 rounded text-xs font-bold ${cls}">${status}</span>`;
}

function formatUnbanDetails(meta) {
  if (!meta) return '<p>No unban details</p>';
  const parts = [];
  if (meta.uid) parts.push(`<strong>UID:</strong> ${meta.uid}`);
  if (meta.linkedAccount) parts.push(`<strong>Linked Account:</strong> ${meta.linkedAccount}`);
  if (meta.banReason) parts.push(`<strong>Ban Reason:</strong> ${meta.banReason}`);
const tabButtons = [dashboardTab, bgmiTab, freefireTab, unbanTab, settingsTab, ticketsTab];
tabButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    updateNavTabs(btn.dataset.tab);
    loadSections(btn.dataset.tab);
    if (btn.dataset.tab === 'dashboard') loadDashboard();
  });
}

if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const password = document.getElementById('adminPassword').value.trim();
    const result = await loginAdmin(password);
    if (result.success) {
      loginScreen.classList.add('hidden');
      adminApp.classList.remove('hidden');
      updateNavTabs('dashboard');
      loadSections('dashboard');
      loadDashboard();
      loadOrders();
      loadTickets();
      loadConfig();
    } else {
      if (loginError) {
        loginError.classList.remove('hidden');
        loginError.textContent = result.error || 'Invalid admin password.';
      }
    }
  });
}

if (logoutBtn) {
  logoutBtn.addEventListener('click', logoutAdmin);
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', initAdmin);
async function loadDashboard() {
  try {
    const configResp = await fetch('/api/config', {
      headers: { 'Authorization': 'Bearer ' + adminToken }
    });
    const configData = await configResp.json();
    
    document.getElementById('totalOrders').textContent = configData.config?.totalOrders || 0;
    document.getElementById('totalRevenue').textContent = '₹' + (configData.config?.totalRevenue || 0);
    document.getElementById('pendingOrders').textContent = configData.config?.pendingOrders || 0;
    document.getElementById('revenueToday').textContent = '₹' + (configData.config?.revenueToday || 0);
    
    const ordersResp = await fetch('/api/admin/orders', {
      headers: { 'Authorization': 'Bearer ' + adminToken }
    });
    const ordersData = await ordersResp.json();
    displayOrders(ordersData.orders || []);
    
    const ticketsResp = await fetch('/api/admin/tickets', {
      headers: { 'Authorization': 'Bearer ' + adminToken }
    });
    const ticketsData = await ticketsResp.json();
    displayTickets(ticketsData.tickets || []);
  } catch (err) {
    showToast('Failed to load dashboard data', false);
  }
}

function displayOrders(orders) {
  const tbody = document.getElementById('ordersBody');
  const emptyState = document.getElementById('ordersEmpty');
  
  if (!orders || orders.length === 0) {
    emptyState.classList.remove('hidden');
    tbody.innerHTML = '';
    return;
  }
  
  emptyState.classList.add('hidden');
  tbody.innerHTML = orders.map(order => {
    const statusBadge = {
      Pending: '<span class="bg-[#FDD674] text-[#2A1B11] px-2 py-1 rounded text-xs">Pending</span>',
      Completed: '<span class="bg-[#68D391] text-[#1F150E] px-2 py-1 rounded text-xs">Completed</span>',
      Refunded: '<span class="bg-[#F87171] text-white px-2 py-1 rounded text-xs">Refunded</span>'
    }[order.status] || '<span class="bg-[#6E5641] text-[#D6C7B2] px-2 py-1 rounded text-xs">—</span>';
    
    return `<tr class="border-b border-[#D4C4AE] hover:bg-[#EFE6D8]">
      <td>${order.orderId}</td>
      <td>${order.uid}</td>
      <td>${order.packTitle || '—'}</td>
      <td>₹${order.amount || 0}</td>
      <td>${statusBadge}</td>
      <td><button class="text-[#8FC9E8] text-sm hover:underline">Copy UID</button></td>
    </tr>`;
  }).join('');
}

function displayTickets(tickets) {
  const tbody = document.getElementById('ticketsBody');
  const emptyState = document.getElementById('ticketsEmpty');
  
  if (!tickets || tickets.length === 0) {
    emptyState.classList.remove('hidden');
    tbody.innerHTML = '';
    return;
  }
  
  emptyState.classList.add('hidden');
  tbody.innerHTML = tickets.map(ticket => `
    <tr class="border-b border-[#D4C4AE] hover:bg-[#EFE6D8]">
      <td>${ticket.ticketId}</td>
      <td>${ticket.uid}</td>
      <td>${ticket.issueType || '—'}</td>
      <td><span class="bg-[#8FC9E8] text-white text-xs px-2 py-1 rounded">${ticket.status}</span></td>
      <td><button class="text-[#8FC9E8] text-sm hover:underline">View</button></td>
    </tr>
  `).join('');
}
function loginAdmin(password) {
  return new Promise(resolve => {
    if (password === 'admin123') {
      const token = btoa('admin:' + ADMIN_EMAIL);
      localStorage.setItem('adminToken', token);
      adminToken = token;
      resolve({ success: true });
    } else {
      resolve({ success: false, error: 'Invalid admin password.' });
    }
  });
}

function logoutAdmin() {
  localStorage.removeItem('adminToken');
  adminToken = null;
  loginScreen.classList.add('hidden');
  adminApp.classList.add('hidden');
}

function checkAuth() {
  if (adminToken) {
    try {
      const decoded = atob(adminToken);
      if (decoded.startsWith('admin:')) {
        const email = decoded.split(':')[1];
        if (email === ADMIN_EMAIL) {
          loginScreen.classList.add('hidden');
          adminApp.classList.remove('hidden');
          updateNavTabs('dashboard');
          loadSections('dashboard');
          loadDashboard();
          loadOrders();
          loadTickets();
          loadConfig();
          return;
        }
      }
      logoutAdmin();
    }
  }
}
function getToken() {
  return localStorage.getItem('adminToken');
}

function showToast(message, isSuccess = true) {
  toastMessage.textContent = message;
  toastContainer.className = 'fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#181613] border border-[#2A1B11] shadow-2xl max-w-md opacity-100 transition-opacity 300';
  toastContainer.classList.add('show');
  toastContainer.style.display = 'flex';
  setTimeout(() => {
    toastContainer.style.display = 'none';
    toastContainer.classList.remove('show');
  }, 3000);
}

function updateNavTabs(activeTab) {
  const tabs = [dashboardTab, bgmiTab, freefireTab, unbanTab, settingsTab, ticketsTab];
  tabs.forEach(tab => {
    if (tab.dataset.tab === activeTab) {
      tab.classList.add('active');
      tab.classList.remove('border-[#6E5641]');
    } else {
      tab.classList.remove('active');
    }
  });
}

function loadSections(activeTab) {
  tabPanels.forEach(section => {
    if (section.id === activeTab) {
      section.classList.remove('hidden');
    } else {
      section.classList.add('hidden');
    }
  });
}
/* LootVault Admin Panel Controller */
function initAdmin() {
  // Admin authentication state
  let adminToken = localStorage.getItem('adminToken');
  const ADMIN_EMAIL = 'sawansk724@gmail.com';
  
  // DOM elements
  const loginScreen = document.getElementById('loginScreen');
  const adminApp = document.getElementById('adminApp');
  const loginForm = document.getElementById('loginForm');
  const logoutBtn = document.getElementById('logoutBtn');
  const adminError = document.getElementById('loginError');
  const adminEmailInput = document.getElementById('adminEmail');
  
  // Navigation tabs
  const dashboardTab = document.querySelector('button[data-tab="dashboard"]');
  const bgmiTab = document.querySelector('button[data-tab="bgmi"]');
  const freefireTab = document.querySelector('button[data-tab="freefire"]');
  const unbanTab = document.querySelector('button[data-tab="unban"]');
  const settingsTab = document.querySelector('button[data-tab="settings"]');
  const ticketsTab = document.querySelector('button[data-tab="tickets"]');
  
  // Tab content sections
  const tabPanels = document.querySelectorAll('.tab-panel');
  
  // Toast container
  const toastContainer = document.getElementById('toastContainer');
  const toastMessage = document.getElementById('toastMessage');
  const toastClose = document.getElementById('toastClose');
  if (meta.contact) parts.push(`<strong>Contact:</strong> ${meta.contact}`);
  return parts.length > 0 ? `<div class="space-y-1 text-sm">${parts.join('<br>')}</div>` : '<p>No unban details</p>';
}

function displayOrders(orders) {
  const tbody = document.getElementById('ordersBody');
  const emptyState = document.getElementById('ordersEmpty');

  if (!orders || orders.length === 0) {
    emptyState.classList.remove('hidden');
    tbody.innerHTML = '';
    return;
  }

  emptyState.classList.add('hidden');
  tbody.innerHTML = orders.map(order => {
    const game = order.game || 'Free Fire';
    const badge = getGameBadge(game);
    const statusBadge = getOrderStatusBadge(order.status);
    const meta = order.meta || {};
    const unbanDetails = order.game === 'FF Unban' ? formatUnbanDetails(meta) : '';

    // Determine pack display
    let packDisplay = order.packTitle || '—';
    if (order.game === 'FF Unban' && meta && meta.packId) {
      packDisplay = `Unban Tier ${meta.packId}`;
    }

    return `
      <tr class="border-b border-[#D4C4AE] hover:bg-[#EFE6D8]">
        <td>${order.orderId}</td>
        <td>${order.uid}</td>
        <td>${order.playerName || '—'}</td>
        <td>${badge}</td>
        <td>${packDisplay}</td>
        <td>₹${order.amount || 0}</td>
        <td>${order.paymentMethod || '—'}</td>
        <td>${order.utrNumber || '—'}</td>
        <td>${statusBadge}</td>
        <td>
          ${order.game === 'FF Unban' ? `<button class="text-[#ED64A1] text-sm hover:underline" onclick="showUnbanDetails('${order.orderId}')'>Details</button>` : ''}
        </td>
      </tr>
    `;
  }).join('');
}

function displayTickets(tickets) {
  const tbody = document.getElementById('ticketsBody');
  const emptyState = document.getElementById('ticketsEmpty');

  if (!tickets || tickets.length === 0) {
    emptyState.classList.remove('hidden');
    tbody.innerHTML = '';
    return;
  }

  emptyState.classList.add('hidden');
  tbody.innerHTML = tickets.map(ticket => {
    const issueType = ticket.issueType || '—';
    return `
      <tr class="border-b border-[#D4C4AE] hover:bg-[#EFE6D8]">
        <td>${ticket.ticketId}</td>
        <td>${ticket.uid}</td>
        <td>${ticket.nickname}</td>
        <td>${issueType}</td>
        <td>${ticket.contact}</td>
        <td>${ticket.status}</td>
        <td><button class="text-[#8FC9E8] text-sm hover:underline">View</button></td>
      </tr>
    `;
  }).join('');
}

function initAdmin() {
  refs = {
    loginScreen: document.getElementById('loginScreen'),
    adminApp: document.getElementById('adminApp'),
    loginForm: document.getElementById('loginForm'),
    logoutBtn: document.getElementById('logoutBtn'),
    adminPassword: document.getElementById('adminPassword'),
    adminError: document.getElementById('loginError'),
    freefireTab: document.querySelector('button[data-tab="freefire"]'),
    bgmiTab: document.querySelector('button[data-tab="bgmi"]'),
    unbanTab: document.querySelector('button[data-tab="unban"]'),
    saveSettingsBtn: document.getElementById('saveSettingsBtn')
  };

  const token = getToken();
  if (token) {
    refs.loginScreen.classList.add('hidden');
    refs.adminApp.classList.remove('hidden');
    updateNavTabs('freefire');
    loadSections();
    loadFreeFirePacks();
    loadBGMIPacks();
    loadUnbanAppeals();
    return;
  }

  if (refs.loginForm) {
    refs.loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const password = refs.adminPassword.value.trim();
      const result = await loginAdmin(password);
      if (result.success) {
        refs.loginScreen.classList.add('hidden');
        refs.adminApp.classList.remove('hidden');
        updateNavTabs('orders');
        loadSections();
        loadOrders();
        loadTickets();
        loadConfigAdmin();
      } else {
        if (refs.adminError) {
          refs.adminError.classList.remove('hidden');
          refs.adminError.textContent = result.error || 'Invalid admin password.';
        }
      }
    });
  }

  if (refs.logoutBtn) {
    refs.logoutBtn.addEventListener('click', logoutAdmin);
  }

  const tabButtons = document.querySelectorAll('.nav-tab');
  if (tabButtons) {
    tabButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        updateNavTabs(btn.dataset.tab);
        loadSections(btn.dataset.tab);
        if (btn.dataset.tab === 'freefire') loadFreeFirePacks();
        if (btn.dataset.tab === 'bgmi') loadBGMIPacks();
        if (btn.dataset.tab === 'unban') loadUnbanAppeals();
      });
    });
  }

  if (refs.saveSettingsBtn) {
    refs.saveSettingsBtn.addEventListener('click', saveSettings);
  }
}

// Update navigation tabs
function updateNavTabs(tab) {
  const tabButtons = document.querySelectorAll('.nav-tab');
  tabButtons.forEach(btn => {
    if (btn.dataset.tab === tab) {
      btn.classList.add('active');
      btn.classList.remove('border-[#6E5641]');
    } else {
      btn.classList.remove('active');
    }
  });
}

// Load sections based on tab
function loadSections(tab) {
  const sections = document.querySelectorAll('.tab-panel');
  sections.forEach(section => {
    if (section.id === tab) {
      section.classList.remove('hidden');
    } else {
      section.classList.add('hidden');
    }
  });
}

// Load Free Fire diamond packs
function loadFreeFirePacks() {
  const packsBody = document.getElementById('packsBody');
  const emptyState = document.getElementById('packsEmpty');
  
  // Sample Free Fire packs data
  const packs = [
    { id: 1, title: '100 Diamonds', bonus: '+10 Bonus', price: 80, tag: 'STARTER' },
    { id: 2, title: '310 Diamonds', bonus: '+31 Bonus', price: 240, tag: 'POPULAR' },
    { id: 3, title: '520 Diamonds', bonus: '+52 Bonus', price: 400, tag: 'BEST VALUE' }
  ];
  
  if (!packs || packs.length === 0) {
    emptyState.classList.remove('hidden');
    packsBody.innerHTML = '';
    return;
  }
  
  emptyState.classList.add('hidden');
  packsBody.innerHTML = packs.map(pack => {
    return `
      <tr class="border-b border-[#D4C4AE] hover:bg-[#EFE6D8]">
        <td>${pack.title}</td>
        <td>${pack.bonus}</td>
        <td>₹${pack.price}</td>
        <td>${pack.tag}</td>
        <td>
          <button class="text-[#ED64A1] text-sm hover:underline">Edit</button>
          <button class="text-[#ED64A1] text-sm hover:underline">Delete</button>
        </td>
      </tr>
    `;
  }).join('');
}

// Load BGMI UC packs
function loadBGMIPacks() {
  const bgmiPacksBody = document.getElementById('bgmiPacksBody');
  const bgmiPacksEmpty = document.getElementById('bgmiPacksEmpty');
  
  // Sample BGMI packs data (from config)
  const packs = [
    { id: 101, title: '12 UC + 1 Bonus UC', bonus: '₹1.15/UC', price: 15, tier: 1 },
    { id: 102, title: '24 UC + 2 Bonus UC', bonus: '₹1.15/UC', price: 30, tier: 2 },
    { id: 103, title: '60 UC + 6 Bonus UC', bonus: '₹1.14/UC', price: 75, tier: 2 }
  ];
  
  if (!packs || packs.length === 0) {
    bgmiPacksEmpty.classList.remove('hidden');
    bgmiPacksBody.innerHTML = '';
    return;
  }
  
  bgmiPacksEmpty.classList.add('hidden');
  bgmiPacksBody.innerHTML = packs.map(pack => {
    return `
      <tr class="border-b border-[#D4C4AE] hover:bg-[#EFE6D8]">
        <td>${pack.title}</td>
        <td>${pack.bonus}</td>
        <td>₹${pack.price}</td>
        <td>Tier ${pack.tier}</td>
        <td>
          <button class="text-[#ED64A1] text-sm hover:underline">Edit</button>
          <button class="text-[#ED64A1] text-sm hover:underline">Delete</button>
        </td>
      </tr>
    `;
  }).join('');
}

// Load FF ID unban appeals
function loadUnbanAppeals() {
  const unbanBody = document.getElementById('unbanBody');
  const unbanEmpty = document.getElementById('unbanEmpty');
  
  // Sample unban appeals data
  const appeals = [
    { uid: '5557774444', banReason: 'Suspicious activity', status: 'Open' }
  ];
  
  if (!appeals || appeals.length === 0) {
    unbanEmpty.classList.remove('hidden');
    unbanBody.innerHTML = '';
    return;
  }
  
  unbanEmpty.classList.add('hidden');
  unbanBody.innerHTML = appeals.map(appeal => {
    return `
      <tr class="border-b border-[#D4C4AE] hover:bg-[#EFE6D8]">
        <td>${appeal.uid}</td>
        <td>${appeal.banReason}</td>
        <td><span class="bg-[#ED64A1] text-white text-xs px-2 py-1 rounded">${appeal.status}</span></td>
        <td>
          <button class="text-[#ED64A1] text-sm hover:underline">Details</button>
        </td>
      </tr>
    `;
  }).join('');
}