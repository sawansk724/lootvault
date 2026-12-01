const express = require('express');
const router = express.Router();

// POST /api/orders — submit a Diamond Top-Up order with UPI UTR
router.post('/orders', async (req, res) => {
  try {
    const store = req.app.locals.store;
    const { uid, name, region, pack, price, payment, utr } = req.body || {};

    if (!uid || !/^\d{8,12}$/.test(String(uid).trim())) {
      return res.status(400).json({ success: false, error: 'A verified Player UID is required.' });
    }
    if (!pack || !price) {
      return res.status(400).json({ success: false, error: 'Top-up pack is required.' });
    }
    if (!utr || String(utr).trim().length < 6) {
      return res.status(400).json({ success: false, error: 'A valid UPI Reference / UTR number is required.' });
    }

    const order = await store.createOrder({
      uid: String(uid).trim(),
      playerName: name,
      region: region || 'IND',
      packTitle: pack,
      amount: Number(price),
      paymentMethod: payment,
      utrNumber: String(utr).trim(),
      status: 'Pending'
    });

    res.status(201).json({ success: true, order });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Unable to place order. Please try again.' });
  }
});

module.exports = router;