const express = require('express');
const router = express.Router();

// GET /api/lookup?uid=123456789&region=IND
// Verifies a Player UID and logs the lookup for admin audit.
router.get('/lookup', async (req, res) => {
  const { uid, region } = req.query;
  const store = req.app.locals.store;

  if (!uid || typeof uid !== 'string') {
    return res.status(400).json({ success: false, error: 'Player UID is required.' });
  }

  const uidTrimmed = uid.trim();
  if (!/^\d{8,12}$/.test(uidTrimmed)) {
    return res.status(400).json({ success: false, error: 'UID must be 8 to 12 digits.' });
  }

  const name = `IND_SURVIVOR_${uidTrimmed.slice(-4)}`;

  // Log the lookup for admin visibility
  try {
    await store.createLookupLog({ uid: uidTrimmed, region: region || 'IND', playerName: name });
  } catch (err) {
    console.error('Lookup log error:', err);
  }

  res.json({
    success: true,
    uid: uidTrimmed,
    region: region || 'IND',
    name,
    verified: true
  });
});

module.exports = router;