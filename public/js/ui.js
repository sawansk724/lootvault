// DEFAULTS accessible via window.LootConfig.DEFAULTS (set by config.js)
const DEFAULTS = window.LootConfig.DEFAULTS;

function getUcTicketSvg(tier = 2) {
  const defs = `
    <defs>
      <linearGradient id="ucGold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fde68a"/>
        <stop offset="45%" stop-color="#d97706"/>
        <stop offset="100%" stop-color="#92400e"/>
      </linearGradient>
      <linearGradient id="ucDark" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#451a03"/>
        <stop offset="100%" stop-color="#1c0a00"/>
      </linearGradient>
    </defs>
  `;

  const singleTicket = (x, y, rot = -18, scale = 1) => `
    <g transform="translate(${x}, ${y}) rotate(${rot}) scale(${scale})">
      <rect x="-18" y="-9" width="36" height="18" rx="3" fill="url(#ucDark)" stroke="url(#ucGold)" stroke-width="1.8"/>
      <rect x="-14" y="-6" width="28" height="12" rx="1.5" fill="none" stroke="#fbbf24" stroke-width="0.7" stroke-dasharray="2,1"/>
      <text x="0" y="3.5" text-anchor="middle" fill="#fde68a" font-family="Arial, sans-serif" font-weight="900" font-size="9.5" letter-spacing="0.5">UC</text>
    </g>
  `;

  if (tier === 1) {
    return `<svg viewBox="0 0 64 48" class="w-14 h-11 shrink-0 drop-shadow">${defs}${singleTicket(32, 25, -20, 1.15)}</svg>`;
  }
  if (tier === 2) {
    return `<svg viewBox="0 0 64 48" class="w-14 h-11 shrink-0 drop-shadow">${defs}
      ${singleTicket(28, 28, -22, 1.05)}
      ${singleTicket(36, 20, -14, 1.05)}
    </svg>`;
  }
  if (tier === 3) {
    return `<svg viewBox="0 0 64 48" class="w-14 h-11 shrink-0 drop-shadow">${defs}
      ${singleTicket(25, 31, -20, 1)}
      ${singleTicket(31, 26, -18, 1)}
      ${singleTicket(37, 21, -15, 1)}
      ${singleTicket(42, 29, 12, 0.92)}
    </svg>`;
  }
  if (tier === 4) {
    return `<svg viewBox="0 0 64 48" class="w-14 h-11 shrink-0 drop-shadow">${defs}
      ${singleTicket(21, 32, -20, 0.95)}
      ${singleTicket(23, 27, -20, 0.95)}
      ${singleTicket(25, 22, -20, 0.95)}
      ${singleTicket(40, 31, -14, 0.95)}
      ${singleTicket(42, 26, -14, 0.95)}
      ${singleTicket(44, 21, -14, 0.95)}
    </svg>`;
  }
  // Tier 5 (Large Vault Stack)
  return `<svg viewBox="0 0 64 48" class="w-14 h-11 shrink-0 drop-shadow">${defs}
    ${singleTicket(18, 34, -18, 0.88)}
    ${singleTicket(19, 29, -18, 0.88)}
    ${singleTicket(20, 24, -18, 0.88)}
    ${singleTicket(21, 19, -18, 0.88)}
    ${singleTicket(34, 33, -15, 0.88)}
    ${singleTicket(35, 28, -15, 0.88)}
    ${singleTicket(36, 23, -15, 0.88)}
    ${singleTicket(47, 34, 10, 0.85)}
    ${singleTicket(48, 29, 10, 0.85)}
  </svg>`;
}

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
    const isBgmi = list.some((p) => String(p.title || '').toUpperCase().includes('UC'));

    if (isBgmi) {
      this.packsGrid.className = 'grid grid-cols-1 sm:grid-cols-2 gap-3';
      this.packsGrid.innerHTML = list
        .map((p, idx) => {
          const active = p.id === selectedId;
          const isFullWidth = p.fullWidth || (list.length % 2 === 1 && idx === list.length - 1);
          const tier = p.tier || (idx === 0 ? 1 : idx <= 2 ? 2 : idx <= 4 ? 3 : idx <= 6 ? 4 : 5);
          const formattedPrice = Number(p.price || 0).toLocaleString('en-IN');
          const rateText = p.bonus ? ` (${p.bonus})` : '';

          return `
            <div class="cursor-pointer rounded-xl p-3.5 transition border-2 flex items-center gap-3.5 ${
              isFullWidth ? 'sm:col-span-2' : ''
            } ${active ? 'pack-card--active' : 'pack-card'}" role="button" tabindex="0" data-pack-id="${p.id}">
              ${getUcTicketSvg(tier)}
              <div class="min-w-0 flex-1">
                <div class="flex items-center justify-between gap-2">
                  <div class="font-extrabold text-sm sm:text-base truncate">${p.title}</div>
                  ${p.tag ? `<span class="pack-tag shrink-0">${p.tag}</span>` : ''}
                </div>
                <div class="text-xs sm:text-sm font-bold text-[#382417]/80 mt-0.5">₹${formattedPrice}${rateText}</div>
              </div>
            </div>
          `;
        })
        .join('');
      return;
    }

    this.packsGrid.className = 'grid grid-cols-2 sm:grid-cols-3 gap-3';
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

  showUidError(show, message = '', uid = '', game = 'freefire', region = 'IND') {
    const errEl = document.getElementById('uidError');
    const verifyCard = document.getElementById('playerCard');
    if (!errEl) return;
    
    // Remove any existing confirmation box inside the card
    const existingBox = document.getElementById('nicknameConfirmBox');
    if (existingBox) existingBox.remove();
    
    // Store data on the error element for later use
    errEl.dataset.uid = uid;
    errEl.dataset.game = game;
    errEl.dataset.region = region;
    
    if (show) {
      // Render inline confirmation box below the error message
      const container = document.createElement('div');
      container.id = 'nicknameConfirmBox';
      container.style.marginTop = '8px';
      container.style.padding = '8px';
      container.style.background = '#f0f9ff';
      container.style.border = '1px solid #3b82f6';
      container.style.borderRadius = '4px';
      container.style.maxWidth = '280px';
      container.style.fontSize = '13px';
      
      // Message text
      const msgDiv = document.createElement('div');
      msgDiv.style.fontSize = '12px';
      msgDiv.style.color = '#64748b';
      msgDiv.style.marginBottom = '4px';
      msgDiv.innerText = message;
      container.appendChild(msgDiv);
      
      // Input field
      const nicknameInput = document.createElement('input');
      nicknameInput.type = 'text';
      nicknameInput.style.width = '100%';
      nicknameInput.style.padding = '6px';
      nicknameInput.style.fontSize = '14px';
      nicknameInput.style.border = '1px solid #9ca3af';
      nicknameInput.style.borderRadius = '4px';
      nicknameInput.placeholder = 'Enter exact in-game nickname';
      nicknameInput.focus();
      container.appendChild(nicknameInput);
      
      // Confirm & Save button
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
        
        // Send POST /api/uid-lookup/confirm
        try {
          const res = await fetch('/api/uid-lookup/confirm', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              uid: errEl.dataset.uid || '',
              nickname,
              game: errEl.dataset.game || 'freefire',
              region: errEl.dataset.region || 'IND'
            })
          });
          const result = await res.json();
          
          if (res.ok && result.success) {
            // Replace box with verified badge
            container.innerHTML = `<span class="text-green-600 font-bold">✓ Verified: ${nickname}</span>`;
            
            // Update Order Summary
            const uidEl = document.getElementById('summaryUid');
            const nameEl = document.getElementById('summaryName');
            if (uidEl) uidEl.textContent = errEl.dataset.uid || '';
            if (nameEl) nameEl.textContent = nickname;
            
            // Show verified player card
            if (verifyCard) verifyCard.classList.remove('hidden');
          } else {
            alert(result.message || 'Failed to verify nickname.');
          }
        } catch (err) {
          alert('Failed to verify nickname. Please try again.');
        }
      });
      
      container.appendChild(saveBtn);
      
      // Insert after the error element
      errEl.parentNode.insertBefore(container, errEl.nextSibling);
    } else {
      errEl.textContent = message;
      errEl.classList.toggle('hidden', !show);
    }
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
  },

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
    // Update bundle section title based on tab
    const bundleSectionTitle = document.getElementById('bundleSectionTitle');
    if (bundleSectionTitle) {
      bundleSectionTitle.textContent = tab === 'bgmi' ? 'Select amount' : 'Select Top-Up Bundle';
    }

    const tabMap = {
      topup: document.getElementById('tabTopup'),
      bgmi: document.getElementById('tabBGMI'),
      unban: document.getElementById('tabUnban')
    };

    // First, strip ALL background and text classes from ALL tab buttons
    // This ensures only ONE tab has blue active styling at a time
    Object.entries(tabMap).forEach(([key, btn]) => {
      if (!btn) return;
      // Remove ALL possible active/blue/inactive classes
      btn.classList.remove('active');
      btn.classList.remove('bg-[#93c5fd]');
      btn.classList.remove('bg-sky-300');
      btn.classList.remove('bg-blue-300');
      btn.classList.remove('bg-[#8FC9E8]');
      btn.classList.remove('text-[#1e293b]');
      btn.classList.remove('text-[#1F150E]');
      btn.classList.remove('text-[#D6C7B2]');
      // Remove any inline style background overrides
      btn.style.backgroundColor = '';
      btn.style.color = '';
    });

    // Now apply active styling ONLY to the clicked tab
    Object.entries(tabMap).forEach(([key, btn]) => {
      if (!btn) return;
      const isActive = key === tab;
      btn.classList.toggle('active', isActive);
      btn.classList.toggle('bg-[#93c5fd]', isActive);
      btn.classList.toggle('text-[#1e293b]', isActive);
      // Apply style only to the active tab (via !important or inline style)
      if (isActive) {
        btn.style.backgroundColor = '#93c5fd';
        btn.style.color = '#1e293b';
      }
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