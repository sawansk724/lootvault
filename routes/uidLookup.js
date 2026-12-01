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

  let playerName = null;
  let success = false;
  let errorMsg = null;

  // Try Free Fire player lookup with timeout
  try {
    const lookupUrl = `${FREEFIRE_API_BASE}/player?uid=${uidTrimmed}&region=${region || 'IND'}`;
    const abortController = new AbortController();
    const timeoutId = setTimeout(() => abortController.abort(), 8000);

    const fetchRes = await fetch(lookupUrl, {
      headers: FREEFIRE_HEADERS,
      signal: abortController.signal,
    });
    clearTimeout(timeoutId);

    if (fetchRes.ok) {
      const data = await fetchRes.json();
      // Handle various possible response formats
      if (data.name) {
        playerName = data.name;
      } else if (data.player?.name) {
        playerName = data.player.name;
      } else if (data.nickname) {
        playerName = data.nickname;
      } else {
        // If no name found, allow user to provide it
        playerName = `Player_${uidTrimmed}`;
      }
      success = true;
    } else {
      throw new Error(`API returned ${fetchRes.status}`);
    }
  } catch (err) {
    // If external API fails, allow user to confirm/edit their nickname
    errorMsg = err.message || 'Unable to reach player lookup service';
    playerName = null;
    success = false;
  }

  // If API failed, use a placeholder that indicates user confirmation needed
  const displayName = playerName || `IND_CONFIRM_${uidTrimmed.slice(-4)}`;

  // Log the lookup for admin visibility
  try {
    await store.createLookupLog({ uid: uidTrimmed, region: region || 'IND', playerName: displayName });
  } catch (err) {
    console.error('Lookup log error:', err);
  }

  res.json({
    success,
    uid: uidTrimmed,
    region: region || 'IND',
    name: displayName,
    verified: success,
    ...(errorMsg && { error: errorMsg }),
  });
});

module.exports = router;