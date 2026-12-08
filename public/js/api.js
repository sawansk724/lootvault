// DEFAULTS accessible via window.LootConfig.DEFAULTS (set by config.js)
const DEFAULTS = window.LootConfig.DEFAULTS;

async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  // Return needsApiKey response directly so caller can handle it
  if (data && data.needsApiKey) {
    return data;
  }
  if (!res.ok) {
    const err = new Error(data.error || 'Request failed');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

window.LootAPI = {
  async fetchConfig() {
    return request(DEFAULTS.endpoints.config);
  },

  async verifyPlayer(uid, region) {
    return request(
      `${DEFAULTS.endpoints.lookup}?uid=${encodeURIComponent(uid)}&region=${encodeURIComponent(region)}`
    );
  },

  async submitOrder(order) {
    return request(DEFAULTS.endpoints.orders, {
      method: 'POST',
      body: JSON.stringify(order)
    });
  },

  async submitSupportTicket(ticket) {
    return request(DEFAULTS.endpoints.support, {
      method: 'POST',
      body: JSON.stringify(ticket)
    });
  },

  // Admin API (requires Bearer token)
  async adminLogin(password) {
    return request('/api/admin/login', { method: 'POST', body: JSON.stringify({ password }) });
  },

  async adminGetOrders(token) {
    return request('/api/admin/orders', { headers: { Authorization: `Bearer ${token}` } });
  },

  async adminUpdateOrder(orderId, status, token) {
    return request(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status })
    });
  },

  async adminGetTickets(token) {
    return request('/api/admin/tickets', { headers: { Authorization: `Bearer ${token}` } });
  },

  async adminUpdateTicket(ticketId, status, token) {
    return request(`/api/admin/tickets/${ticketId}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status })
    });
  },

  async adminGetConfig(token) {
    return request('/api/admin/config', { headers: { Authorization: `Bearer ${token}` } });
  },

  async adminSetConfig(config, token) {
    return request('/api/admin/config', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(config)
    });
  },

  async adminGetLogs(token) {
    return request('/api/admin/logs', { headers: { Authorization: `Bearer ${token}` } });
  }
};