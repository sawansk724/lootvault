import { api } from './js/api.js';

export function setToken(token) {
  localStorage.setItem('lootvault_admin_token', token);
}

export function getToken() {
  return localStorage.getItem('lootvault_admin_token');
}

export function loginAdmin(password) {
  return api.adminLogin(password);
}

export function logoutAdmin() {
  localStorage.removeItem('lootvault_admin_token');
}

let refs = {};

function showSection(sectionId) {
  document.querySelectorAll('.tab-panel').forEach(panel => {
    panel.classList.add('hidden');
  });
  const section = document.getElementById(sectionId);
  if (section) section.classList.remove('hidden');
}

function updateNavTabs(activeTab) {
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.tab === activeTab);
  });
}

async function loadConfigAdmin() {
  const token = getToken();
  if (!token) return;

  try {
    const result = await api.adminGetConfig(token);
    if (result.success && result.config) {
      const config = result.config;
      if (document.getElementById('bannerText')) {
        document.getElementById('bannerText').value = config.activeOfferBanner || '';
      }
      if (document.getElementById('settingUpiId')) {
        document.getElementById('settingUpiId').value = config.upiId || 'lootvault@upi';
      }
      if (document.getElementById('settingQrUrl')) {
        document.getElementById('settingQrUrl').value = config.qrCodeUrl || '';
      }
      if (document.getElementById('settingSupportEmail')) {
        document.getElementById('settingSupportEmail').value = config.supportEmail || 'support@lootvault.in';
      }
    }
  } catch (err) {
    console.error('Failed to load admin config:', err);
  }
}

async function saveSettings() {
  const token = getToken();
  if (!token) return;

  const config = {
    activeOfferBanner: document.getElementById('bannerText')?.value.trim(),
    upiId: document.getElementById('settingUpiId')?.value.trim(),
    qrCodeUrl: document.getElementById('settingQrUrl')?.value.trim(),
    supportEmail: document.getElementById('settingSupportEmail')?.value.trim()
  };

  try {
    const result = await api.adminSetConfig(config, token);
    if (result.success) {
      alert('Settings saved successfully!');
    } else {
      alert(result.error || 'Failed to save settings');
    }
  } catch (err) {
    alert('Failed to save settings. Please try again.');
  }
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
        const tab = btn.dataset.tab;
        updateNavTabs(tab);
        loadSections(tab);
        if (tab === 'orders') loadOrders();
        if (tab === 'tickets') loadTickets();
        if (tab === 'settings') loadConfigAdmin();
        if (tab === 'logs') loadTickets();
      });
    });
  }

  if (refs.saveSettingsBtn) {
    refs.saveSettingsBtn.addEventListener('click', saveSettings);
  }
}

function loadSections(activeTab) {
  showSection(`tab${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}`);
}

initAdmin();