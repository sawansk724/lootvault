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
    ordersTab: document.querySelector('button[data-tab="orders"]'),
    packsTab: document.querySelector('button[data-tab="packs"]'),
    settingsTab: document.querySelector('button[data-tab="settings"]'),
    logsTab: document.querySelector('button[data-tab="logs"]'),
    saveSettingsBtn: document.getElementById('saveSettingsBtn')
  };

  const token = getToken();
  if (token) {
    refs.loginScreen.classList.add('hidden');
    refs.adminApp.classList.remove('hidden');
    updateNavTabs('orders');
    loadSections();
    loadOrders();
    loadTickets();
    loadConfigAdmin();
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
        if (btn.dataset.tab === 'orders') loadOrders();
        if (btn.dataset.tab === 'tickets') loadTickets();
        if (btn.dataset.tab === 'settings') loadConfigAdmin();
        if (btn.dataset.tab === 'logs') loadTickets();
      });
    });
  }

  if (refs.saveSettingsBtn) {
    refs.saveSettingsBtn.addEventListener('click', saveSettings);
  }
}