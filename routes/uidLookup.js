const express = require('express');
const router = express.Router();

// Free Fire API base and headers (placeholder - integrate with real API as needed)
const FREEFIRE_API_BASE = 'https://api.example.com/freefire';
const FREEFIRE_HEADERS = { 'Accept': 'application/json' };

// BGMI API base and headers (placeholder)
const BGMI_API_BASE = 'https://api.example.com/bgmi';
const BGMI_HEADERS = { 'Accept': 'application/json' };

// GET /api/lookup?uid=123456789&region=IND&game=freefire|bgmi
// Verifies a Player UID or BGMI Character ID and logs the lookup for admin audit.
router.get('/lookup', async (req, res) => {
  const { uid, region, game } = req.query;
  const store = req.app.locals.store;

  if (!uid || typeof uid !== 'string') {
    return res.status(400).json({ success: false, error: 'Player UID or BGMI ID is required.' });
  }

  const uidTrimmed = uid.trim();

  // BGMI mode: validate 9-12 digit numeric ID
  if (game === 'bgmi') {
    // Allow BGMI_CONFIRM_XXXX fallback so users can confirm their exact BGMI name
    if (!/^\d{9,12}$/.test(uidTrimmed)) {
      // Fall back to confirmation format
      if (!/^BGMI_CONFIRM_/.test(uidTrimmed) && !/^IND_CONFIRM_/.test(uidTrimmed)) {
        return res.status(400).json({ success: false, error: 'BGMI Character ID must be 9 to 12 digits, or use BGMI_CONFIRM_ format to confirm your name.' });
      }
    }
  } else {
    // Free Fire mode: validate 8-12 digit UID
    if (!/^\d{8,12}$/.test(uidTrimmed)) {
      return res.status(400).json({ success: false, error: 'UID must be 8 to 12 digits.' });
    }
  }

  let playerName = null;
  let success = false;
  let errorMsg = null;
  const displayGame = game || 'freefire';

  // Try player lookup based on game type
  try {
    if (displayGame === 'bgmi') {
      // BGMI lookup - attempt to fetch player info
      try {
        const lookupUrl = `${BGMI_API_BASE}/player?uid=${uidTrimmed}`;
        const fetchRes = await fetch(lookupUrl, { headers: BGMI_HEADERS });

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
            // If no name found, allow user to provide it with CONFIRM prefix
            playerName = `BGMI_CONFIRM_${uidTrimmed.slice(-4)}`;
          }
          success = true;
        } else {
          throw new Error(`API returned ${fetchRes.status}`);
        }
      } catch (err) {
        // If external API fails, allow user to confirm their exact BGMI name
        errorMsg = err.message || 'Unable to reach BGMI lookup service';
        playerName = `BGMI_CONFIRM_${uidTrimmed.slice(-4)}`;
        success = false;
      }
    } else {
      // Free Fire lookup (default)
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
    }
  } catch (err) {
    // Fallthrough - already handled above per game type
    errorMsg = err.message || 'Unable to reach player lookup service';
    playerName = null;
    success = false;
  }

  // If API failed, use a placeholder that indicates user confirmation needed
  const displayName = playerName || (game === 'bgmi' ? `BGMI_CONFIRM_${uidTrimmed.slice(-4)}` : `IND_CONFIRM_${uidTrimmed.slice(-4)}`);

  // Log the lookup for admin visibility
  try {
    await store.createLookupLog({ uid: uidTrimmed, region: region || 'IND', playerName: displayName, game });
  } catch (err) {
    console.error('Lookup log error:', err);
  }

  res.json({
    success,
    uid: uidTrimmed,
    region: region || 'IND',
    name: displayName,
    verified: success,
    game,
    ...(errorMsg && { error: errorMsg }),
  });
});

module.exports = router;