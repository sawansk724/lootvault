const express = require('express');
const jwt = require('jsonwebtoken');
const router = express.Router();

// Admin configuration from env vars with strict fallbacks
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'sawansk724@gmail.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

// POST /api/admin/login — authenticate admin with email + password
router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  
  // Strict email validation: ONLY sawansk724@gmail.com allowed
  if (email !== ADMIN_EMAIL) {
    return res.status(401).json({ success: false, error: 'Access denied: Admin email not authorized.' });
  }
  
  if (password === ADMIN_PASSWORD) {
    const token = jwt.sign({ admin: true, email }, req.app.locals.jwtSecret, { expiresIn: '8h' });
    // Store token in localStorage on client side; also set as HTTP-only cookie alternative
    return res.json({ success: true, token, adminEmail: email });
  }
  
  res.status(401).json({ success: false, error: 'Invalid admin password.' });
});

// --- Protected admin routes ---
function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({ success: false, error: 'Admin authentication required.' });
  try {
    jwt.verify(token, req.app.locals.jwtSecret);
    next();
  } catch {
    res.status(401).json({ success: false, error: 'Invalid or expired admin token.' });
  }
}

// GET /api/admin/orders — list all orders
router.get('/orders', requireAdmin, async (req, res) => {
  try {
    const orders = await req.app.locals.store.getOrders();
    res.json({ success: true, orders });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Unable to load orders.' });
  }
});

// PATCH /api/admin/orders/:id — mark order delivered / rejected
router.patch('/orders/:id', requireAdmin, async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!['Pending', 'Completed', 'Rejected'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid status.' });
    }
    const order = await req.app.locals.store.updateOrder(req.params.id, { status });
    if (!order) return res.status(404).json({ success: false, error: 'Order not found.' });
    res.json({ success: true, order });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Unable to update order.' });
  }
});

// GET /api/admin/tickets — list all support tickets
router.get('/tickets', requireAdmin, async (req, res) => {
  try {
    const tickets = await req.app.locals.store.getSupportTickets();
    res.json({ success: true, tickets });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Unable to load tickets.' });
  }
});

// PATCH /api/admin/tickets/:id — resolve ticket
router.patch('/tickets/:id', requireAdmin, async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!['Open', 'Resolved'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid status.' });
    }
    const ticket = await req.app.locals.store.updateSupportTicket(req.params.id, { status });
    if (!ticket) return res.status(404).json({ success: false, error: 'Ticket not found.' });
    res.json({ success: true, ticket });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Unable to update ticket.' });
  }
});

// GET /api/admin/config — get store config (admin view)
router.get('/config', requireAdmin, async (req, res) => {
  try {
    const config = await req.app.locals.store.getConfig();
    res.json({ success: true, config });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Unable to load config.' });
  }
});

// PUT /api/admin/config — update store config (packs, banner, UPI, etc.)
router.put('/config', requireAdmin, async (req, res) => {
  try {
    const config = await req.app.locals.store.setConfig(req.body || {});
    res.json({ success: true, config });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Unable to save config.' });
  }
});

// GET /api/admin/logs — UID lookup logs
router.get('/logs', requireAdmin, async (req, res) => {
  try {
    const logs = await req.app.locals.store.getLookupLogs();
    res.json({ success: true, logs });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Unable to load lookup logs.' });
  }
});

// GET /api/admin/status — check admin auth status and email
router.get('/status', (req, res) => {
  res.json({ adminEmail: ADMIN_EMAIL, authorized: true });
});

module.exports = router;