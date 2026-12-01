const express = require('express');
const router = express.Router();

// POST /api/support — submit an Account Recovery / Support ticket
router.post('/support', async (req, res) => {
  try {
    const store = req.app.locals.store;
    const { uid, nickname, type, contact, description } = req.body || {};

    if (!uid || !nickname || !contact || !description) {
      return res.status(400).json({ success: false, error: 'All required fields must be filled.' });
    }

    const ticket = await store.createSupportTicket({
      uid: String(uid).trim(),
      nickname: String(nickname).trim(),
      issueType: type || 'Account Suspension / Ban Appeal',
      contact: String(contact).trim(),
      description: String(description).trim(),
      status: 'Open'
    });

    res.status(201).json({ success: true, ticketId: ticket.ticketId, status: ticket.status });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Unable to submit ticket. Please try again.' });
  }
});

module.exports = router;