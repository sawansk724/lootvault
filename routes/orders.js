const express = require('express');
const router = express.Router();

// POST /api/orders — submit a Diamond Top-Up order with UPI UTR
router.post('/orders', async (req, res) => {
  try {
    const store = req.app.locals.store;
    const { uid, name, region, pack, price, payment, utr, game, meta } = req.body || {};

    // Free Fire & BGMI require verified UID (8-12 digits)
    if (!uid || !/^\d{8,12}$/.test(String(uid).trim())) {
      return res.status(400).json({ success: false, error: 'A verified Player UID is required.' });
    }

    // FF Unban orders only need UID (any numeric string)
    if (game !== 'ff_unban' && !/^\d{8,12}$/.test(String(uid).trim())) {
      return res.status(400).json({ success: false, error: 'A verified Player UID is required.' });
    }

    // FF Unban orders don't require a pack/price, but do require UTR
    if (game === 'ff_unban') {
      if (!utr || String(utr).trim().length < 6) {
        return res.status(400).json({ success: false, error: 'A valid UPI Reference / UTR number is required.' });
      }

      // Store unban order with meta data
      const order = await store.createOrder({
        uid: String(uid).trim(),
        playerName: name,
        region: region || 'IND',
        packTitle: pack || 'Unban Assistance',
        amount: Number(price) || 0,
        paymentMethod: payment,
        utrNumber: String(utr).trim(),
        status: 'Pending',
        game: 'FF Unban',
        meta: meta || {}
      });

      res.status(201).json({ success: true, order });
      return;
    }

    // Diamond/UC top-up orders require pack and price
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
      status: 'Pending',
      game: game || 'Free Fire',
      meta: meta || {}
    });

    res.status(201).json({ success: true, order });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Unable to place order. Please try again.' });
  }
});

module.exports = router;