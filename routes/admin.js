const express = require('express');
const jwt = require('jsonwebtoken');
const router = express.Router();

// POST /api/admin/login — authenticate admin
router.post('/login', (req, res) => {
  const { password } = req.body || {};
  if (password === process.env.ADMIN_PASSWORD) {
    const token = jwt.sign({ admin: true }, req.app.locals.jwtSecret, { expiresIn: '8h' });
    return res.json({ success: true, token });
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

module.exports = router;