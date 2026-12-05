// DEFAULTS accessible via window.LootConfig.DEFAULTS (set by config.js)
const DEFAULTS = window.LootConfig.DEFAULTS;

// LootAPI accessible via window.LootAPI (set by api.js)
window.state = {
// state initialization
<!-- verified: false,
uid: '' -->,
name: '',
region: 'IND',
selectedPack: null,
payment: DEFAULTS.defaultPayment,
config: null
};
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
  window.LootUI.init();

  // Cache DOM references
  refs = {
    uidInput: document.getElementById('uidInput'),
    regionSelect: document.getElementById('regionSelect'),
    verifyBtn: document.getElementById('verifyBtn'),
    resetBtn: document.getElementById('resetPlayerBtn'),
    proceedBtn: document.getElementById('proceedBtn'),
    confirmBtn: document.getElementById('confirmOrderBtn'),
    supportForm: document.getElementById('supportForm'),
  };

  // Load live config from backend (with fallback to defaults)
  state.config = await window.loadConfig();

  // Initialize packs structure: { freefire, bgmi, unban }
  // Safely access packs - fall back to defaults if structure is wrong
  if (state.config && state.config.packs) {
    if (Array.isArray(state.config.packs)) {
      // Old array format - convert to normalized structure
      state.config.packs = {
        freefire: state.config.packs,
        bgmi: [],
        unban: []
      };
    }
    // Ensure all three categories exist
    state.config.packs.freefire = state.config.packs.freefire || DEFAULTS.packs.freefire;
    state.config.packs.bgmi = state.config.packs.bgmi || DEFAULTS.packs.bgmi;
    state.config.packs.unban = state.config.packs.unban || DEFAULTS.packs.unban;
  } else {
    state.config = { ...DEFAULTS, packs: { freefire: DEFAULTS.packs.freefire, bgmi: DEFAULTS.packs.bgmi, unban: DEFAULTS.packs.unban } };
  }

  // Select first pack from Free Fire category (default starting mode)
  state.selectedPack = state.config.packs.freefire[0];
  state.payment = state.config.defaultPayment;

  // Initial render - render Free Fire packs by default
  ui.renderPacks(state.config.packs.freefire, state.selectedPack.id);
  ui.updateSummary(state);

  // Tab switching
  const tabTopup = document.getElementById('tabTopup');
  const tabBGMI = document.getElementById('tabBGMI');
  const tabUnban = document.getElementById('tabUnban');

  if (tabTopup) tabTopup.addEventListener('click', () => {
    window.LootUI.switchTab('topup');
    window.LootUI.renderPacks(state.config.packs.freefire, state.selectedPack?.id || DEFAULTS.packs.freefire[0]?.id);
    ui.updateSummary(state);
  });
  if (tabBGMI) tabBGMI.addEventListener('click', () => {
    window.LootUI.switchTab('bgmi');
    ui.renderPacks(state.config.packs.bgmi, state.selectedPack?.id || DEFAULTS.packs.bgmi[0]?.id);
    ui.updateSummary(state);
  });
  if (tabUnban) tabUnban.addEventListener('click', () => {
    window.LootUI.switchTab('unban');
    ui.renderPacks(state.config.packs.unban, state.selectedPack?.id || DEFAULTS.packs.unban[0]?.id);
    ui.updateSummary(state);
  });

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
  if (refs.verifyBtn) refs.verifyBtn.addEventListener('click', () => window.LootAPI.verifyPlayer(refs.uidInput.value, refs.regionSelect.value));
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
    btn.addEventListener('click', () => ui.openModal(btn.dataModal));
  });

  // Modal closers
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => ui.closeModal(btn.dataset.close));
  });
}

function selectPack(id) {
  // Find the pack in the current tab's category
  const packs = state.config.packs;
  state.selectedPack = packs.freefire.find((p) => p.id === id) || 
                       packs.bgmi.find((p) => p.id === id) || 
                       packs.unban.find((p) => p.id === id) || 
                       packs.freefire[0];
  
  // Render packs for the current active tab
  const tab = document.querySelector('.nav-tab.active')?.dataset.tab;
  if (tab === 'bgmi') {
    ui.renderPacks(state.config.packs.bgmi, state.selectedPack.id);
  } else if (tab === 'unban') {
    ui.renderPacks(state.config.packs.unban, state.selectedPack.id);
  } else {
    ui.renderPacks(state.config.packs.freefire, state.selectedPack.id);
  }
  ui.updateSummary(state);
}

function selectPayment(method) {
  state.payment = method;
  ui.setPaymentSelection(method);
  ui.updateSummary(state);
}

async function verifyPlayer() {
  const uid = (refs.uidInput.value || '').trim();
  const region = (refs.regionSelect.value || 'IND').trim();
  ui.showUidError(false);
  ui.setVerifyBtn(true);

  if (!/^\d{8,12}$/.test(uid)) {
    ui.showUidError(true, 'Please enter a valid 8 to 12 digit numeric Player UID.');
    ui.setVerifyBtn(false);
    return;
  }

  try {
    const data = await api.verifyPlayer(uid, region);
    state.verified = true;
    state.uid = data.uid;
    state.name = data.name;
    state.region = data.region;

    document.getElementById('playerNameDisplay').textContent = data.name;
    document.getElementById('playerUidDisplay').textContent = data.uid;
    document.getElementById('playerRegionDisplay').textContent = data.region;

    ui.showPlayerCard(true);
    ui.updateSummary(state);
  } catch (err) {
    ui.showUidError(true, err.data?.error || 'Unable to verify UID. Please try again.');
  } finally {
    ui.setVerifyBtn(false);
  }
}

function resetPlayer() {
  state.verified = false;
  state.uid = '';
  state.name = '';
  ui.showPlayerCard(false);
  ui.updateSummary(state);
}

async function proceedCheckout() {
  if (!state.verified) {
    alert('Please verify your Player UID in Step 1 first.');
    if (refs.uidInput) refs.uidInput.focus();
    return;
  }
  window.LootUI.setCheckoutAmount(state.selectedPack.price);
  ui.openModal('checkoutModal');
}

async function confirmOrder() {
  const utr = (document.getElementById('utrInput').value || '').trim();
  if (utr.length < 6) {
    alert('Please enter a valid UPI Reference / UTR number.');
    return;
  }

  try {
    const order = {
      uid: state.uid,
      name: state.name,
      region: state.region,
      pack: state.selectedPack.title,
      price: state.selectedPack.price,
      payment: state.payment,
      utr
    };
    const result = await window.LootAPI.submitOrder(order);
    ui.closeModal('checkoutModal');
    if (refs.utrInput) refs.utrInput.value = '';
    alert(
      `Order Received!\nUID: ${state.uid}\nPack: ${state.selectedPack.title}\nUTR: ${utr}\nOrder ID: ${result.order.id}\nDiamonds will be credited shortly.`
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
    const result = await window.LootAPI.submitSupportTicket(ticket);
    ui.showTicketResult(true, result.ticketId);
    e.target.reset();
  } catch (err) {
    alert(err.data?.error || 'Unable to submit ticket. Please try again.');
  }
}

init();