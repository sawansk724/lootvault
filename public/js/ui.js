// DEFAULTS accessible via window.LootConfig.DEFAULTS (set by config.js)
const DEFAULTS = window.LootConfig.DEFAULTS;
const ui = window.LootUI;
window.LootUI = {
  init() {
    this.packsGrid = document.getElementById('packsGrid');
  },

  renderPacks(packs, selectedId) {
    if (!this.packsGrid) return;
    this.packsGrid.innerHTML = packs.map((p) => {
      const active = p.id === selectedId;
      return `
        <div class="cursor-pointer rounded-xl p-4 transition border-2 ${active ? 'pack-card--active' : 'pack-card'}"
             role="button" tabindex="0" data-pack-id="${p.id}">
          <div class="flex justify-between items-start mb-2">
            <span class="text-2xl">💎</span>
            ${p.tag ? `<span class="pack-tag">${p.tag}</span>` : ''}
          </div>
          <div class="font-extrabold text-sm">${p.title}</div>
          <div class="text-[11px] text-emerald-700 font-bold">${p.bonus}</div>
          <div class="mt-2 pt-2 border-t pack-divider font-extrabold text-base text-[#382417]">₹${p.price}</div>
        </div>
      `;
    }).join('');
  },

  updateSummary({ uid, name, pack, payment, price }) {
    const set = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    set('summaryUid', uid || 'Not Verified');
    set('summaryName', name || '—');
    set('summaryPack', pack ? pack.title : '100 Diamonds');
    set('summaryPay', payment || DEFAULTS.defaultPayment);
    set('summaryPrice', pack ? `₹${pack.price}` : '₹80');
  },

  showPlayerCard(show) {
    const el = document.getElementById('playerCard');
    if (el) el.classList.toggle('hidden', !show);
  },

  showUidError(show, message) {
    const el = document.getElementById('uidError');
    if (!el) return;
    el.textContent = message || '';
    el.classList.toggle('hidden', !show);
  },

  setVerifyBtn(loading) {
    const btn = document.getElementById('verifyBtn');
    if (!btn) return;
    btn.textContent = loading ? 'Checking...' : 'Check ID';
    btn.disabled = loading;
  },

  openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
    // Add overlay click-to-close if not already present
    const modal = document.getElementById(id);
    if (!modal.dataset.overlayBound) {
      modal.dataset.overlayBound = 'true';
      const overlay = el.querySelector('.bg-black/60') || el.parentElement?.querySelector('.fixed.inset-0');
      if (overlay) {
        overlay.onclick = (e) => {
          if (e.target === overlay) closeModal(id);
        };
      }
    }
  },

  closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  },

  switchTab(tab) {
    // Strict tab isolation: hide all sections first
    const sectionTopup = document.getElementById('sectionTopup');
    const sectionBGMI = document.getElementById('sectionBGMI');
    const sectionUnban = document.getElementById('sectionUnban');

    if (sectionTopup) sectionTopup.classList.add('hidden');
    if (sectionBGMI) sectionBGMI.classList.add('hidden');
    if (sectionUnban) sectionUnban.classList.add('hidden');

    // Then show only the active section
    if (tab === 'topup') {
      if (sectionTopup) sectionTopup.classList.remove('hidden');
    } else if (tab === 'bgmi') {
      if (sectionBGMI) sectionBGMI.classList.remove('hidden');
    } else if (tab === 'unban') {
      if (sectionUnban) sectionUnban.classList.remove('hidden');
    }

    // Update nav button states
    const isTopup = tab === 'topup';
    const isBGMI = tab === 'bgmi';
    const isUnban = tab === 'unban';

    const active = 'px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold bg-[#8FC9E8] text-[#1F150E] transition';
    const inactive = 'px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold text-[#D6C7B2] hover:text-white transition';

    const tabTopup = document.getElementById('tabTopup');
    const tabBGMI = document.getElementById('tabBGMI');
    const tabUnban = document.getElementById('tabUnban');

    if (tabTopup) tabTopup.className = isTopup ? active : inactive;
    if (tabBGMI) tabBGMI.className = isBGMI ? active : inactive;
    if (tabUnban) tabUnban.className = isUnban ? active : inactive;

    // Notify app.js to re-render packs for the new tab
    ui.notifyTabChange(tab);
  },

  setPaymentSelection(method) {
    document.querySelectorAll('.pay-btn').forEach((btn) => {
      const match = btn.dataset.payment === method;
      btn.classList.toggle('border-2', match);
      btn.classList.toggle('border-[#382417]', match);
      btn.classList.toggle('border', !match);
      btn.classList.toggle('border-[#D4C4AE]', !match);
    });
  },

  setCheckoutAmount(price) {
    const el = document.getElementById('modalAmount');
    if (el) el.textContent = `₹${price}`;
  },

  showTicketResult(show, ticketId) {
    const el = document.getElementById('ticketResult');
    const idEl = document.getElementById('ticketIdText');
    if (el) el.classList.toggle('hidden', !show);
    if (idEl && ticketId) idEl.textContent = ticketId;
  },

  // Notify app.js that the tab has changed so it can re-render packs
  notifyTabChange(tab) {
    // Method is called to signal tab change;
    // pack rendering is handled by app.js selectPack function
  }
};