// DEFAULTS accessible via window.LootConfig.DEFAULTS (set by config.js)
const DEFAULTS = window.LootConfig.DEFAULTS;

window.LootUI = {
  init() {
    this.packsGrid = document.getElementById('packsGrid');
  },

  renderPacks(packs, selectedId) {
    if (!this.packsGrid) {
      this.packsGrid = document.getElementById('packsGrid');
    }
    if (!this.packsGrid) return;

    const list = Array.isArray(packs) ? packs : [];
    this.packsGrid.innerHTML = list
      .map((p) => {
        const active = p.id === selectedId;
        return `
          <div class="cursor-pointer rounded-xl p-4 transition border-2 ${
            active ? 'pack-card--active' : 'pack-card'
          }" role="button" tabindex="0" data-pack-id="${p.id}">
            <div class="flex justify-between items-start mb-2">
              <span class="text-2xl">💎</span>
              ${p.tag ? `<span class="pack-tag">${p.tag}</span>` : ''}
            </div>
            <div class="font-extrabold text-sm">${p.title}</div>
            <div class="text-[11px] text-emerald-700 font-bold">${p.bonus || ''}</div>
            <div class="mt-2 pt-2 border-t pack-divider font-extrabold text-base text-[#382417]">₹${p.price}</div>
          </div>
        `;
      })
      .join('');
  },

  updateSummary(state) {
    const uidEl = document.getElementById('summaryUid');
    const nameEl = document.getElementById('summaryName');
    const packEl = document.getElementById('summaryPack');
    const payEl = document.getElementById('summaryPayment');
    const totalEl = document.getElementById('summaryTotal');

    if (uidEl) uidEl.textContent = state.verified ? state.uid : 'Not Verified';
    if (nameEl) nameEl.textContent = state.verified ? state.name : '—';
    if (packEl) packEl.textContent = state.selectedPack ? state.selectedPack.title : '—';
    if (payEl) payEl.textContent = state.payment || DEFAULTS.defaultPayment;
    if (totalEl) totalEl.textContent = `₹${state.selectedPack ? state.selectedPack.price : 0}`;
  },

  setPaymentSelection(method) {
    document.querySelectorAll('.pay-btn').forEach((btn) => {
      const isSelected = btn.dataset.payment === method;
      btn.classList.toggle('pay-btn--active', isSelected);
      btn.classList.toggle('border-[#382417]', isSelected);
    });
  },

  showUidError(show, message = '') {
    const errEl = document.getElementById('uidError');
    if (!errEl) return;
    errEl.textContent = message;
    errEl.classList.toggle('hidden', !show);
  },

  setVerifyBtn(loading) {
    const btn = document.getElementById('verifyBtn');
    if (!btn) return;
    btn.disabled = loading;
    btn.textContent = loading ? 'Checking...' : 'Check ID';
  },

  showPlayerCard(show) {
    const card = document.getElementById('verifiedPlayerCard');
    if (card) card.classList.toggle('hidden', !show);
  },

  setCheckoutAmount(amount) {
    const amtEl = document.getElementById('checkoutAmount');
    if (amtEl) amtEl.textContent = `₹${amount}`;
  },

  openModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.remove('hidden');
  },

  closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.add('hidden');
  },

  showTicketResult(show, ticketId = '') {
    const resEl = document.getElementById('ticketResult');
    if (!resEl) return;
    if (show) {
      resEl.textContent = `Support Ticket Submitted! Ticket ID: ${ticketId}`;
      resEl.classList.remove('hidden');
    } else {
      resEl.classList.add('hidden');
    }
  }

  const ui = window.LootUI;,

  notifyTabChange(tab) {
    const uidInput = document.getElementById('uidInput');
    if (uidInput) {
      if (tab === 'bgmi') {
        uidInput.placeholder = 'Enter BGMI Character ID (e.g. 5123456789)';
      } else if (tab === 'unban') {
        uidInput.placeholder = 'Enter Suspended Free Fire UID';
      } else {
        uidInput.placeholder = 'Enter Player UID (e.g. 284910472)';
      }
    }
  },

  switchTab(tab) {
    const tabMap = {
      topup: document.getElementById('tabTopup'),
      bgmi: document.getElementById('tabBGMI'),
      unban: document.getElementById('tabUnban')
    };

    Object.entries(tabMap).forEach(([key, btn]) => {
      if (!btn) return;
      const isActive = key === tab;
      btn.classList.toggle('active', isActive);
      btn.classList.toggle('bg-[#93c5fd]', isActive);
      btn.classList.toggle('text-[#1e293b]', isActive);
    });

    const sectionTopup = document.getElementById('sectionTopup');
    const sectionBGMI = document.getElementById('sectionBGMI');
    const sectionUnban = document.getElementById('sectionUnban');

    if (sectionTopup) sectionTopup.classList.remove('hidden');
    if (sectionBGMI) sectionBGMI.classList.add('hidden');
    if (sectionUnban) sectionUnban.classList.toggle('hidden', tab !== 'unban');

    this.notifyTabChange(tab);
  }
};

const ui = window.LootUI;