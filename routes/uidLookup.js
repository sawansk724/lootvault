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
    if (!/^\d{9,12}$/.test(uidTrimmed)) {
      if (!/^BGMI_CONFIRM_/.test(uidTrimmed) && !/^IND_CONFIRM_/.test(uidTrimmed)) {
        return res.status(400).json({ success: false, error: 'BGMI Character ID must be 9 to 12 digits, or use BGMI_CONFIRM_ format to confirm your name.' });
      }
    }
  } else {
    if (!/^\d{8,12}$/.test(uidTrimmed)) {
      return res.status(400).json({ success: false, error: 'UID must be 8 to 12 digits.' });
    }
  }

  let playerName = null;
  let success = false;
  let errorMsg = null;
  const displayGame = game || 'freefire';

  // Step 1 (Cache Check): Check Supabase / storage.js lookup logs for a previously verified/saved nickname for game + uid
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

// Step 1 (Cache Check) already done above


  // Step 2 (Free Fire Live Public Lookup) or Step 3 (BGMI Live API Lookup)
  let playerName = null;
  let success = false;
  let errorMsg = null;
    if (game === 'freefire' || game === 'ff') {
      // Free Fire lookup - use live public endpoints with 5s timeout
      let apiUrl;
      let apiHeaders;

      if (process.env.FF_LOOKUP_API_URL && !process.env.FF_LOOKUP_API_URL.includes('api.example.com')) {
        apiUrl = process.env.FF_LOOKUP_API_URL;
        apiHeaders = { 'Accept': 'application/json' };
      } else if (process.env.RAPIDAPI_KEY) {
        apiUrl = 'https://freefire-lookup.p.rapidapi.com';
        apiHeaders = {
          'X-Rapidapi-Key': process.env.RAPIDAPI_KEY,
          'X-Rapidapi-Host': 'freefire-lookup.p.rapidapi.com',
          'Accept': 'application/json'
        };
      } else {
        throw new Error('No Free Fire lookup API configured');
      }

      const lookupUrl = `${apiUrl}/player?uid=${uidTrimmed}&region=${region || 'IND'}`;
      const abortController = new AbortController();
      const timeoutId = setTimeout(() => abortController.abort(), 5000);

      const fetchRes = await fetch(lookupUrl, {
        headers: apiHeaders,
        signal: abortController.signal
      });
      clearTimeout(timeoutId);

      if (fetchRes.ok) {
        const data = await fetchRes.json();
        // Handle various possible response formats
        if (data.nickname) {
          playerName = data.nickname;
        } else if (data.name) {
          playerName = data.name;
        } else if (data.player?.name) {
          playerName = data.player.name;
        } else {
          // If no name found, playerName stays null (will trigger needsApiKey)
          playerName = null;
        }
        success = true;
      } else {
        throw new Error(`API returned ${fetchRes.status}`);
      }
    } else if (game === 'bgmi') {
      // BGMI lookup - check if API key is configured
      let apiUrl;
      let apiHeaders;

      if (process.env.BGMI_LOOKUP_API_URL && !process.env.BGMI_LOOKUP_API_URL.includes('api.example.com')) {
        apiUrl = process.env.BGMI_LOOKUP_API_URL;
        apiHeaders = { 'Accept': 'application/json' };
      } else if (process.env.RAPIDAPI_KEY) {
        apiUrl = 'https://bgmi-lookup.p.rapidapi.com';
        apiHeaders = {
          'X-Rapidapi-Key': process.env.RAPIDAPI_KEY,
          'X-Rapidapi-Host': 'bgmi-lookup.p.rapidapi.com',
          'Accept': 'application/json'
        };
      } else {
        // Step 4 (Clean Fallback if BGMI API Key Not Set Yet)
        return res.json({
          success: false,
          needsApiKey: true,
          uid: uidTrimmed,
          message: 'Live BGMI lookup API key not configured. Enter your exact in-game name to confirm.'
        });
      }

      const lookupUrl = `${apiUrl}/player?uid=${uidTrimmed}`;
      const abortController = new AbortController();
      const timeoutId = setTimeout(() => abortController.abort(), 5000);

      const fetchRes = await fetch(lookupUrl, {
        headers: apiHeaders,
        signal: abortController.signal
      });
      clearTimeout(timeoutId);

      if (fetchRes.ok) {
        const data = await fetchRes.json();
        // Handle various possible response formats
        if (data.nickname) {
          playerName = data.nickname;
        } else if (data.name) {
          playerName = data.name;
        } else if (data.player?.name) {
          playerName = data.player.name;
        } else {
          // If no name found, allow user to provide it with CONFIRM prefix
          playerName = `BGMI_CONFIRM_${uidTrimmed.slice(-4)}`;
        }
        success = true;
      } else {
        throw new Error(`API returned ${fetchRes.status}`);
      }
    }
  } catch (err) {
    // If external API fails for Free Fire, allow user to confirm their exact nickname
    if (game === 'freefire' || game === 'ff') {
      errorMsg = err.message || 'Unable to reach player lookup service';
      playerName = null;
      success = false;
    }
    // For BGMI, the Step 4 fallback already handles the no-API-key case
  }

  // If API failed, use a placeholder that indicates user confirmation needed
  const displayName = playerName || (game === 'bgmi' ? `BGMI_CONFIRM_${uidTrimmed.slice(-4)}` : null);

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

router.post('/', async (req, res) => {
  const { game, uid } = req.body;
  const store = req.app.locals.store;

  if (!game || !uid) {
    return res.status(400).json({ success: false, error: 'Game and UID are required.' });
  }

  const uidTrimmed = String(uid).trim().toString();

  // Check JSON store lookupLogs cache
  let cachedNickname = null;
  try {
    const logs = await store.getLookupLogs();
    const logEntry = logs.find(l => l.game === game && l.uid === uidTrimmed);
    if (logEntry && logEntry.playerName) {
      cachedNickname = logEntry.playerName;
    }
  } catch (err) {
    console.error('Cache check error (JSON):', err);
  }

  if (cachedNickname) {
    return res.json({
      success: true,
      verified: true,
      uid: uidTrimmed,
      nickname: cachedNickname,
      game
    });
  }

  // Check if API keys are configured
  const ffApiUrl = process.env.FF_LOOKUP_API_URL;
  const bgmiApiUrl = process.env.BGMI_LOOKUP_API_URL;
  const rapidapiKey = process.env.RAPIDAPI_KEY;

  const ffApiConfigured = ffApiUrl && !ffApiUrl.includes('api.example.com');
  const bgmiApiConfigured = bgmiApiUrl && !bgmiApiUrl.includes('api.example.com');
  const hasRapidapi = !!rapidapiKey;

  if (!ffApiConfigured && !bgmiApiConfigured && !hasRapidapi) {
    return res.json({
      success: false,
      needsApiKey: true,
      message: 'Enter your exact in-game nickname to confirm'
    });
  }

  let apiUrl, apiPath, apiHeaders;

  if (game === 'bgmi') {
    if (bgmiApiConfigured) {
      apiUrl = bgmiApiUrl;
      apiPath = '/player?uid=';
      apiHeaders = { 'Accept': 'application/json' };
    } else if (hasRapidapi) {
      apiUrl = 'https://bgmi-lookup.p.rapidapi.com';
      apiPath = '/lookup';
      apiHeaders = {
        'X-Rapidapi-Key': rapidapiKey,
        'X-Rapidapi-Host': 'bgmi-lookup.p.rapidapi.com',
        'Accept': 'application/json'
      };
    }
  } else {
    if (ffApiConfigured) {
      apiUrl = ffApiUrl;
      apiPath = '/player?uid=';
      apiHeaders = { 'Accept': 'application/json' };
    } else if (hasRapidapi) {
      apiUrl = 'https://freefire-lookup.p.rapidapi.com';
      apiPath = '/lookup';
      apiHeaders = {
        'X-Rapidapi-Key': rapidapiKey,
        'X-Rapidapi-Host': 'freefire-lookup.p.rapidapi.com',
        'Accept': 'application/json'
      };
    }
  }

  if (!apiUrl || !apiPath) {
    return res.json({
      success: false,
      needsApiKey: true,
      message: 'Enter your exact in-game nickname to confirm'
    });
  }

  try {
    const lookupUrl = `${apiUrl}${apiPath}${uidTrimmed}`;
    const abortController = new AbortController();
    const timeoutId = setTimeout(() => abortController.abort(), 5000);

    const fetchRes = await fetch(lookupUrl, {
      headers: apiHeaders,
      signal: abortController.signal
    });
    clearTimeout(timeoutId);

    if (fetchRes.ok) {
      const data = await fetchRes.json();

      let nickname = null;
      if (data.name) nickname = data.name;
      else if (data.player?.name) nickname = data.player.name;
      else if (data.nickname) nickname = data.nickname;

      if (!nickname || nickname.includes('Player_') || nickname.includes('BGMI_CONFIRM') || nickname.includes('IND_CONFIRM')) {
        return res.json({
          success: false,
          needsApiKey: true,
          message: 'Enter your exact in-game nickname to confirm'
        });
      }

      try {
        await store.createLookupLog({ uid: uidTrimmed, region: 'IND', playerName: nickname, game });
      } catch (err) {
        console.error('Cache save error:', err);
      }

      return res.json({
        success: true,
        verified: true,
        uid: uidTrimmed,
        nickname,
        game
      });
    } else {
      throw new Error(`API returned ${fetchRes.status}`);
    }
  } catch (err) {
    return res.json({
      success: false,
      needsApiKey: true,
      message: 'Enter your exact in-game nickname to confirm'
    });
  }
});

router.post('/confirm', async (req, res) => {
  const { game, uid, nickname } = req.body;
  const store = req.app.locals.store;

  if (!game || !uid || !nickname) {
    return res.status(400).json({ success: false, error: 'Game, UID, and nickname are required.' });
  }

  const uidTrimmed = String(uid).trim().toString();

  try {
    if (process.env.SUPABASE_URL && process.env.SUPABASE_KEY) {
      await store.supabase
        .from('verified_players')
        .upsert({ uid: uidTrimmed, game, nickname, updatedAt: new Date().toISOString() }, { onConflict: ['uid', 'game'] });
    } else {
      await store.createLookupLog({ uid: uidTrimmed, region: 'IND', playerName: nickname, game });
    }

    return res.json({
      success: true,
      verified: true,
      uid: uidTrimmed,
      nickname,
      game
    });
  } catch (err) {
    console.error('Confirm cache save error:', err);
    return res.status(500).json({ success: false, error: 'Failed to save confirmation.' });
  }
});

module.exports = router;