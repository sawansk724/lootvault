import { DEFAULTS } from './config.js';

export const ui = {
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
    const isTopup = tab === 'topup';
    const topupSection = document.getElementById('sectionTopup');
    const supportSection = document.getElementById('sectionSupport');
    const topupBtn = document.getElementById('tabTopup');
    const supportBtn = document.getElementById('tabSupport');

    if (topupSection) topupSection.classList.toggle('hidden', !isTopup);
    if (supportSection) supportSection.classList.toggle('hidden', isTopup);

    const active = 'px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold bg-[#8FC9E8] text-[#1F150E] transition';
    const inactive = 'px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold text-[#D6C7B2] hover:text-white transition';

    if (topupBtn) topupBtn.className = isTopup ? active : inactive;
    if (supportBtn) supportBtn.className = !isTopup ? active : inactive;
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
  }
};