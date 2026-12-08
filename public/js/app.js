// DEFAULTS accessible via window.LootConfig.DEFAULTS (set by config.js)
const DEFAULTS = window.LootConfig.DEFAULTS;
const ui = window.LootUI;
const api = window.LootAPI;

window.state = {
  verified: false,
  uid: '',
  name: '',
  region: 'IND',
  activeTab: 'topup',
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
    playerUidInput: document.getElementById('playerUidInput'),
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

 // Initialize packs structure: { topup, bgmi, unban }
  if (window.state.config && window.state.config.packs) {
    if (Array.isArray(window.state.config.packs)) {
      window.state.config.packs = {
        topup: window.state.config.packs,
        bgmi: DEFAULTS.packs.bgmi,
        unban: DEFAULTS.packs.unban
      };
    }
    window.state.config.packs.topup = window.state.config.packs.topup || DEFAULTS.packs.topup;
    window.state.config.packs.bgmi = window.state.config.packs.bgmi || DEFAULTS.packs.bgmi;
    window.state.config.packs.unban = window.state.config.packs.unban || DEFAULTS.packs.unban;
  } else {
    window.state.config = {
      ...DEFAULTS,
      packs: {
        topup: DEFAULTS.packs.topup,
        bgmi: DEFAULTS.packs.bgmi,
        unban: DEFAULTS.packs.unban
      }
    };
  }

  // Select first pack from topup category (default starting mode)
  window.state.selectedPack = window.state.config.packs.topup[0];
  window.state.payment = window.state.config.defaultPayment || DEFAULTS.defaultPayment;

  // Initial render - render topup packs by default
  ui.renderPacks(window.state.config.packs.topup, window.state.selectedPack?.id);
  ui.updateSummary(window.state);

  // Tab switching
  const tabTopup = document.getElementById('tabTopup');
  const tabBGMI = document.getElementById('tabBGMI');
  const tabUnban = document.getElementById('tabUnban');

  if (tabTopup) {
    tabTopup.addEventListener('click', (e) => {
      e.preventDefault();
      window.state.activeTab = 'topup';
      ui.switchTab('topup');
      const packs = window.state.config.packs[window.state.activeTab] || [];
      window.state.selectedPack = packs[0] || null;
      ui.renderPacks(packs, window.state.selectedPack?.id);
      ui.updateSummary(window.state);
    });
  }
  if (tabBGMI) {
    tabBGMI.addEventListener('click', (e) => {
      e.preventDefault();
      window.state.activeTab = 'bgmi';
      ui.switchTab('bgmi');
      const packs = window.state.config.packs[window.state.activeTab] || [];
      window.state.selectedPack = packs[0] || null;
      ui.renderPacks(packs, window.state.selectedPack?.id);
      ui.updateSummary(window.state);
    });
  }
  if (tabUnban) {
    tabUnban.addEventListener('click', (e) => {
      e.preventDefault();
      window.state.activeTab = 'unban';
      ui.switchTab('unban');
      const packs = window.state.config.packs[window.state.activeTab] || [];
      window.state.selectedPack = packs[0] || null;
      ui.renderPacks(packs, window.state.selectedPack?.id);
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
    btn.addEventListener('click', () => {
      window.state.payment = btn.dataset.payment || btn.innerText.trim();
      ui.setPaymentSelection(window.state.payment);
      ui.updateSummary(window.state);
    });
  });

  // Verify player
  if (refs.verifyBtn) refs.verifyBtn.addEventListener('click', verifyPlayer);
  if (refs.resetBtn) refs.resetBtn.addEventListener('click', resetPlayer);

  // Paste and debounced input listeners for auto-verification
  const uidInput = refs.playerUidInput || refs.uidInput;

  if (uidInput) {
    // Paste listener - immediately run verification
    uidInput.addEventListener('paste', async (e) => {
      e.preventDefault();
      // Allow default paste to happen, then trigger input handler
      setTimeout(() => handleUidInputChange(), 100);
    });

    // Debounced input listener (600ms)
    let inputTimeout = null;
    uidInput.addEventListener('input', (e) => {
      clearTimeout(inputTimeout);
      inputTimeout = setTimeout(handleUidInputChange, 600);
    });
  }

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
  const packs = window.state.config.packs[window.state.activeTab] || [];
  window.state.selectedPack =
    packs.find((p) => p.id === id) || packs[0] || null;

  ui.renderPacks(packs, window.state.selectedPack?.id);
  ui.updateSummary(window.state);
}

function selectPayment(method) {
  window.state.payment = method;
  ui.setPaymentSelection(method);
  ui.updateSummary(window.state);
}

function handleUidInputChange() {
  const uid = (refs.playerUidInput?.value || refs.uidInput?.value || '').trim();
  const region = (refs.regionSelect?.value || 'IND').trim();

  // Validate UID format: BGMI (9-11 digits) or Free Fire (8-12 digits)
  const isBgmi = /^\d{9,11}$/.test(uid);
  const isFF = /^\d{8,12}$/.test(uid);

  if (!isBgmi && !isFF) {
    ui.showUidError(true, 'Please enter a valid 8 to 12 digit numeric UID (Free Fire) or 9 to 11 digit (BGMI).');
    return;
  }

  ui.showUidError(false);
  ui.setVerifyBtn(true);

  // Call the API
  api.verifyPlayer(uid, region).then((data) => {
    window.state.verified = true;
    window.state.uid = data.uid || uid;
    window.state.name = data.name || '';
    window.state.region = data.region || region;

    // Handle needsApiKey response
    if (data.needsApiKey) {
      showNicknameConfirmation(data);
      ui.setVerifyBtn(false);
      return;
    }

    const nameEl = document.getElementById('playerNameDisplay');
    const uidEl = document.getElementById('playerUidDisplay');
    const regEl = document.getElementById('playerRegionDisplay');
    if (nameEl) nameEl.textContent = data.name;
    if (uidEl) uidEl.textContent = data.uid || uid;
    if (regEl) regEl.textContent = data.region;

    ui.showPlayerCard(true);
    ui.updateSummary(window.state);
  }).catch((err) => {
    // Handle needsApiKey case - show nickname confirmation
    if (err?.data?.needsApiKey) { showNicknameConfirmation(err.data); }
    else if (err?.data?.uid) { 
      // Show uid error with nickname confirmation inline
      const game = determineGame();
      ui.showUidError(true, err.data?.error || 'Enter your exact in-game nickname below to confirm:', err.data.uid, game, err.data?.region || 'IND'); 
    } else {
      ui.showUidError(true, err.data?.error || 'Unable to verify UID. Please try again.');
    }
  }).finally(() => {
    ui.setVerifyBtn(false);
  });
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

    // Handle needsApiKey response - show nickname confirmation instead of error
    if (data.needsApiKey) {
      showNicknameConfirmation({ uid: data.uid, region: data.region, game: determineGame() });
      window.state.verified = false;
      return;
    }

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
    // Only show generic error if not a needsApiKey case (handled above)
    if (err?.data?.needsApiKey || err?.data?.uid) { showNicknameConfirmation(err.data); } else { ui.showUidError(true, err.data?.error || err.data?.message || 'Enter your exact in-game nickname below to confirm:'); }
  } finally {
    ui.setVerifyBtn(false);
  }
}

function determineGame() {
  // Check if BGMI tab is active
  const tabBGMI = document.getElementById('tabBGMI');
  const tabTopup = document.getElementById('tabTopup');
  
  // Check active tab from the UI
  const activeTab = document.querySelector('.tab-button.active') || 
                    document.querySelector('[data-tab="bgmi"].active') ||
                    document.querySelector('[data-tab="topup"].active');
  
  if (activeTab && activeTab.dataset.tab === 'bgmi') {
    return 'bgmi';
  }
  // Default to free fire for topup/ff tab
  return 'freefire';
}

function showNicknameConfirmation(data) {
  // Remove any existing confirmation box
  const existing = document.getElementById('nicknameConfirmBox');
  if (existing) existing.remove();

  // Determine game from active tab
  const game = determineGame();

  // Create confirmation container
  const container = document.createElement('div');
  container.id = 'nicknameConfirmBox';
  container.style.position = 'relative';
  container.style.marginTop = '8px';
  container.style.padding = '8px';
  container.style.background = '#f0f9ff';
  container.style.border = '1px solid #3b82f6';
  container.style.borderRadius = '4px';
  container.style.maxWidth = '300px';

  // Display current nickname info
  const uid = data.uid || '';
  const currentMsg = document.createElement('div');
  currentMsg.style.fontSize = '12px';
  currentMsg.style.color = '#64748b';
  currentMsg.style.marginBottom = '4px';
  currentMsg.innerText = `UID: ${uid} - Enter exact in-game nickname:`;

  // Input field for nickname with placeholder
  const nicknameInput = document.createElement('input');
  nicknameInput.type = 'text';
  nicknameInput.style.width = '100%';
  nicknameInput.style.padding = '6px';
  nicknameInput.style.fontSize = '14px';
  nicknameInput.style.border = '1px solid #9ca3af';
  nicknameInput.style.borderRadius = '4px';
  nicknameInput.placeholder = 'Enter exact in-game nickname';
  // Pre-fill if we have a cached nickname, but allow editing
  nicknameInput.value = data.name || '';
  nicknameInput.focus();

  // Save button - Confirm & Save
  const saveBtn = document.createElement('button');
  saveBtn.innerText = 'Confirm & Save';
  saveBtn.style.marginTop = '6px';
  saveBtn.style.padding = '6px 12px';
  saveBtn.style.fontSize = '13px';
  saveBtn.style.background = '#1d4ed8';
  saveBtn.style.color = 'white';
  saveBtn.style.border = 'none';
  saveBtn.style.borderRadius = '4px';
  saveBtn.style.cursor = 'pointer';

  saveBtn.addEventListener('click', async () => {
    const nickname = nicknameInput.value.trim();
    if (!nickname) {
      alert('Please enter a nickname.');
      return;
    }

    // Save the confirmed nickname via POST /api/uid-lookup/confirm
    try {
      const res = await fetch('/api/uid-lookup/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          game,
          uid: data.uid,
          nickname
        })
      });
      const result = await res.json();
      
      if (res.ok && result.success) {
        // Update state with verified nickname
        window.state.name = nickname;
        window.state.verified = true;
        window.state.uid = data.uid;
        window.state.region = data.region;
        
        // Update Order Summary
        ui.updateSummary(window.state);
        
        // Enable Proceed to Pay button
        if (refs.proceedBtn) {
          refs.proceedBtn.disabled = false;
          refs.proceedBtn.style.opacity = '1';
          refs.proceedBtn.style.cursor = 'pointer';
        }
        
        // Show player card
        ui.showPlayerCard(true);
        
        // Remove the confirmation box
        if (container.parentNode) {
          container.parentNode.removeChild(container);
        }
      } else {
        alert(result.message || 'Failed to save nickname.');
      }
    } catch (err) {
      alert('Failed to save nickname. Please try again.');
    }
  });

  // Cancel button
  const cancelBtn = document.createElement('button');
  cancelBtn.innerText = 'Cancel';
  cancelBtn.style.marginLeft = '8px';
  cancelBtn.style.padding = '6px 12px';
  cancelBtn.style.fontSize = '13px';
  cancelBtn.style.background = 'transparent';
  cancelBtn.style.color = '#64748b';
  cancelBtn.style.border = '1px solid #64748b';
  cancelBtn.style.borderRadius = '4px';
  cancelBtn.style.background = 'none';
  cancelBtn.style.cursor = 'pointer';

  cancelBtn.addEventListener('click', () => {
    if (container.parentNode) {
      container.parentNode.removeChild(container);
    }
  });

  container.appendChild(currentMsg);
  container.appendChild(nicknameInput);
  container.appendChild(saveBtn);
  container.appendChild(cancelBtn);

  // Insert after the verify button or player card
  const target = refs.verifyBtn?.parentNode || document.body;
  target.appendChild(container);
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


(function() {
  const origFetch = window.fetch;
  window.fetch = async function(...args) {
    const res = await origFetch.apply(this, args);
    const url = typeof args[0] === 'string' ? args[0] : (args[0]?.url || '');
    if (url.includes('/uid-lookup') && !url.includes('/confirm')) {
      const clone = res.clone();
      clone.json().then((data) => {
        if (data && (data.needsApiKey || data.needsNicknameConfirm || !data.verified)) {
          setTimeout(() => renderInlineNicknameBox(data), 100);
        }
      }).catch(() => {});
    }
    return res;
  };

  function renderInlineNicknameBox(data) {
    const uidInput = document.querySelector('input[placeholder*="UID"], #playerUidInput, input[type="text"]');
    const uid = data.uid || (uidInput ? uidInput.value.trim() : '');
    if (!uid) return;

    let box = document.getElementById('lv-nickname-confirm-box');
    if (!box) {
      box = document.createElement('div');
      box.id = 'lv-nickname-confirm-box';
      box.style.cssText = 'margin-top:12px;padding:12px;background:#fff8eb;border:1px solid #d97706;border-radius:10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;';
      const card = uidInput ? uidInput.closest('div')?.parentElement : document.body;
      (card || document.body).appendChild(box);
    }

    box.innerHTML = `
      <input id="lv-nick-input" type="text" placeholder="Enter exact in-game nickname" style="flex:1;min-width:180px;padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:14px;" />
      <button id="lv-nick-save" type="button" style="padding:8px 16px;background:#1d4ed8;color:#fff;border:none;border-radius:8px;font-weight:600;cursor:pointer;">Confirm & Save</button>
    `;

    document.getElementById('lv-nick-save').onclick = async () => {
      const nick = document.getElementById('lv-nick-input').value.trim();
      if (!nick) return alert('Please enter your exact in-game nickname');
      const isBgmi = document.body.innerText.includes('BGMI UC Store') && document.querySelector('button.active, [aria-selected="true"]')?.innerText?.includes('BGMI');
      await origFetch('/api/uid-lookup/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid, nickname: nick, game: isBgmi ? 'bgmi' : 'freefire', region: 'IND' })
      });
      box.innerHTML = `<span style="color:#15803d;font-weight:600;">✓ Verified: ${nick} (UID: ${uid})</span>`;
      document.querySelectorAll('*').forEach(el => {
        if (el.children.length === 0 && el.textContent.trim() === 'Not Verified') el.textContent = uid;
        if (el.children.length === 0 && el.textContent.trim() === '—') el.textContent = nick;
      });
    };
  }
})();
