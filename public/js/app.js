// DEFAULTS accessible via window.LootConfig.DEFAULTS (set by config.js)
const DEFAULTS = window.LootConfig.DEFAULTS;
const ui = window.LootUI;
const api = window.LootAPI;

window.state = {
  verified: false,
  uid: '',
  name: '',
  region: 'IND',
  selectedPack: null,
  payment: DEFAULTS.defaultPayment,
  config: null
};

let refs = {};

async function init() {
  ui.init();

  // Cache DOM references
  refs = {
    uidInput: document.getElementById('uidInput'),
    regionSelect: document.getElementById('regionSelect'),
    verifyBtn: document.getElementById('verifyBtn'),
    resetBtn: document.getElementById('resetPlayerBtn'),
    proceedBtn: document.getElementById('proceedBtn'),
    confirmBtn: document.getElementById('confirmOrderBtn'),
    supportForm: document.getElementById('supportForm'),
    utrInput: document.getElementById('utrInput')
  };

  // Load live config from backend (with fallback to defaults)
  window.state.config = await window.loadConfig();

  // Initialize packs structure: { freefire, bgmi, unban }
  if (window.state.config && window.state.config.packs) {
    if (Array.isArray(window.state.config.packs)) {
      window.state.config.packs = {
        freefire: window.state.config.packs,
        bgmi: DEFAULTS.packs.bgmi,
        unban: DEFAULTS.packs.unban
      };
    }
    window.state.config.packs.freefire = window.state.config.packs.freefire || DEFAULTS.packs.freefire;
    window.state.config.packs.bgmi = window.state.config.packs.bgmi || DEFAULTS.packs.bgmi;
    window.state.config.packs.unban = window.state.config.packs.unban || DEFAULTS.packs.unban;
  } else {
    window.state.config = {
      ...DEFAULTS,
      packs: {
        freefire: DEFAULTS.packs.freefire,
        bgmi: DEFAULTS.packs.bgmi,
        unban: DEFAULTS.packs.unban
      }
    };
  }

  // Select first pack from Free Fire category (default starting mode)
  window.state.selectedPack = window.state.config.packs.freefire[0];
  window.state.payment = window.state.config.defaultPayment || DEFAULTS.defaultPayment;

  // Initial render - render Free Fire packs by default
  ui.renderPacks(window.state.config.packs.freefire, window.state.selectedPack?.id);
  ui.updateSummary(window.state);

  // Tab switching
  const tabTopup = document.getElementById('tabTopup');
  const tabBGMI = document.getElementById('tabBGMI');
  const tabUnban = document.getElementById('tabUnban');

  if (tabTopup) {
    tabTopup.addEventListener('click', () => {
      ui.switchTab('topup');
      window.state.selectedPack = window.state.config.packs.freefire[0] || window.state.selectedPack;
      ui.renderPacks(window.state.config.packs.freefire, window.state.selectedPack?.id);
      ui.updateSummary(window.state);
    });
  }
  if (tabBGMI) {
    tabBGMI.addEventListener('click', () => {
      ui.switchTab('bgmi');
      window.state.selectedPack = window.state.config.packs.bgmi[0] || window.state.selectedPack;
      ui.renderPacks(window.state.config.packs.bgmi, window.state.selectedPack?.id);
      ui.updateSummary(window.state);
    });
  }
  if (tabUnban) {
    tabUnban.addEventListener('click', () => {
      ui.switchTab('unban');
      window.state.selectedPack = window.state.config.packs.unban[0] || window.state.selectedPack;
      ui.renderPacks(window.state.config.packs.unban, window.state.selectedPack?.id);
      ui.updateSummary(window.state);
    });
  }

  // Pack selection (event delegation) - renders packs for current tab
  const packsGrid = document.getElementById('packsGrid');
  if (packsGrid) {
    packsGrid.addEventListener('click', (e) => {
      const card = e.target.closest('[data-pack-id]');
      if (!card) return;
      selectPack(Number(card.dataset.packId));
    });
    packsGrid.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const card = e.target.closest('[data-pack-id]');
        if (card) selectPack(Number(card.dataset.packId));
      }
    });
  }

  // Payment selection
  document.querySelectorAll('.pay-btn').forEach((btn) => {
    btn.addEventListener('click', () => selectPayment(btn.dataset.payment));
  });

  // Verify player
  if (refs.verifyBtn) refs.verifyBtn.addEventListener('click', verifyPlayer);
  if (refs.resetBtn) refs.resetBtn.addEventListener('click', resetPlayer);

  // Proceed to checkout
  if (refs.proceedBtn) refs.proceedBtn.addEventListener('click', proceedCheckout);

  // Confirm order
  if (refs.confirmBtn) refs.confirmBtn.addEventListener('click', confirmOrder);

  // Support ticket
  if (refs.supportForm) {
    refs.supportForm.addEventListener('submit', submitSupportTicket);
  }

  // Modal openers
  document.querySelectorAll('[data-modal]').forEach((btn) => {
    btn.addEventListener('click', () => ui.openModal(btn.dataset.modal));
  });

  // Modal closers
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => ui.closeModal(btn.dataset.close));
  });
}

function selectPack(id) {
  const packs = window.state.config.packs;
  window.state.selectedPack =
    packs.freefire.find((p) => p.id === id) ||
    packs.bgmi.find((p) => p.id === id) ||
    packs.unban.find((p) => p.id === id) ||
    packs.freefire[0];

  const tab = document.querySelector('.nav-tab.active')?.dataset.tab;
  if (tab === 'bgmi') {
    ui.renderPacks(window.state.config.packs.bgmi, window.state.selectedPack.id);
  } else if (tab === 'unban') {
    ui.renderPacks(window.state.config.packs.unban, window.state.selectedPack.id);
  } else {
    ui.renderPacks(window.state.config.packs.freefire, window.state.selectedPack.id);
  }
  ui.updateSummary(window.state);
}

function selectPayment(method) {
  window.state.payment = method;
  ui.setPaymentSelection(method);
  ui.updateSummary(window.state);
}

async function verifyPlayer() {
  const uid = (refs.uidInput?.value || '').trim();
  const region = (refs.regionSelect?.value || 'IND').trim();
  ui.showUidError(false);
  ui.setVerifyBtn(true);

  if (!/^\d{8,12}$/.test(uid)) {
    ui.showUidError(true, 'Please enter a valid 8 to 12 digit numeric Player UID.');
    ui.setVerifyBtn(false);
    return;
  }

  try {
    const data = await api.verifyPlayer(uid, region);
    window.state.verified = true;
    window.state.uid = data.uid;
    window.state.name = data.name;
    window.state.region = data.region;

    const nameEl = document.getElementById('playerNameDisplay');
    const uidEl = document.getElementById('playerUidDisplay');
    const regEl = document.getElementById('playerRegionDisplay');
    if (nameEl) nameEl.textContent = data.name;
    if (uidEl) uidEl.textContent = data.uid;
    if (regEl) regEl.textContent = data.region;

    ui.showPlayerCard(true);
    ui.updateSummary(window.state);
  } catch (err) {
    ui.showUidError(true, err.data?.error || 'Unable to verify UID. Please try again.');
  } finally {
    ui.setVerifyBtn(false);
  }
}

function resetPlayer() {
  window.state.verified = false;
  window.state.uid = '';
  window.state.name = '';
  ui.showPlayerCard(false);
  ui.updateSummary(window.state);
}

async function proceedCheckout() {
  if (!window.state.verified) {
    alert('Please verify your Player UID in Step 1 first.');
    if (refs.uidInput) refs.uidInput.focus();
    return;
  }
  ui.setCheckoutAmount(window.state.selectedPack.price);
  ui.openModal('checkoutModal');
}

async function confirmOrder() {
  const utr = (document.getElementById('utrInput')?.value || '').trim();
  if (utr.length < 6) {
    alert('Please enter a valid UPI Reference / UTR number.');
    return;
  }

  try {
    const order = {
      uid: window.state.uid,
      name: window.state.name,
      region: window.state.region,
      pack: window.state.selectedPack.title,
      price: window.state.selectedPack.price,
      payment: window.state.payment,
      utr
    };
    const result = await api.submitOrder(order);
    ui.closeModal('checkoutModal');
    if (refs.utrInput) refs.utrInput.value = '';
    alert(
      `Order Received!\nUID: ${window.state.uid}\nPack: ${window.state.selectedPack.title}\nUTR: ${utr}\nOrder ID: ${result.order.id}\nDiamonds will be credited shortly.`
    );
  } catch (err) {
    alert(err.data?.error || 'Unable to place order. Please try again.');
  }
}

async function submitSupportTicket(e) {
  e.preventDefault();
  const ticket = {
    uid: document.getElementById('supportUid').value.trim(),
    nickname: document.getElementById('supportNick').value.trim(),
    type: document.getElementById('supportType').value,
    contact: document.getElementById('supportContact').value.trim(),
    description: document.getElementById('supportDesc').value.trim()
  };

  try {
    const result = await api.submitSupportTicket(ticket);
    ui.showTicketResult(true, result.ticketId);
    e.target.reset();
  } catch (err) {
    alert(err.data?.error || 'Unable to submit ticket. Please try again.');
  }
}

init();