const express = require('express');
const router = express.Router();

// GET /api/config — returns dynamic storefront config (packs, banner, UPI, etc.)
router.get('/config', async (_req, res) => {
  try {
    const store = _req.app.locals.store;
    const config = await store.getConfig();

    if (!config) {
      return res.status(404).json({ success: false, error: 'Store config not initialized.' });
    }

    res.json({ success: true, config });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Unable to load store config.' });
  }
});

module.exports = router;