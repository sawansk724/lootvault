const express = require('express');
const router = express.Router();
const storage = require('../storage');

const manualCache = new Map();

async function findCachedNickname(game, uid) {
  const key = `${game}:${uid}`;
  if (manualCache.has(key)) return manualCache.get(key);
  try {
    if (typeof storage.getLookupLogs === 'function') {
      const logs = await storage.getLookupLogs();
      if (Array.isArray(logs)) {
        const hit = logs.find(
          (l) => String(l.uid) === String(uid) && (!l.game || l.game === game) && (l.nickname || l.name)
        );
        if (hit) {
          const nick = hit.nickname || hit.name;
          manualCache.set(key, nick);
          return nick;
        }
      }
    }
  } catch (_) {}
  // Also check Supabase uid_cache table
  try {
    if (storage.supabase && typeof storage.supabase.from === 'function') {
      const { data } = await storage.supabase
        .from('uid_cache')
        .select('nickname')
        .eq('uid', String(uid))
        .eq('game', game)
        .maybeSingle();
      if (data && data.nickname) {
        manualCache.set(key, data.nickname);
        return data.nickname;
      }
    }
  } catch (_) {}
  return null;
}

async function saveCachedNickname(game, uid, nickname, region = 'IND') {
  const key = `${game}:${uid}`;
  manualCache.set(key, nickname);
  try {
    if (typeof storage.createLookupLog === 'function') {
      await storage.createLookupLog({
        game,
        uid: String(uid),
        nickname,
        name: nickname,
        region,
        verified: true,
        timestamp: new Date().toISOString()
      });
    }
  } catch (_) {}
verify: true,
    timestamp: new Date().toISOString()
  });
    }
  } catch (_) {}
  // Cache in Supabase uid_cache table if available
  try {
    if (storage.supabase && typeof storage.supabase.from === 'function') {
      await storage.supabase.from('uid_cache').upsert({ uid: String(uid), game, nickname, region, verified: true, updated_at: new Date().toISOString() }, { onConflict: ['uid', 'game'] });
    }
  } catch (_) {}
}
}

async function fetchWithTimeout(url, options = {}, ms = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

router.post('/uid-lookup', async (req, res) => {
  try {
    const rawUid = String(req.body?.uid || '').trim();
    const rawGame = String(req.body?.game || 'bgmi').toLowerCase();
    const region = String(req.body?.region || 'IND').toUpperCase();
    const game = rawGame.includes('ff') || rawGame.includes('free') ? 'freefire' : 'bgmi';

    if (!/^\d{8,12}$/.test(rawUid)) {
      return res.status(400).json({ success: false, message: 'Enter a valid 8–12 digit numeric UID.' });
    }

    const cached = await findCachedNickname(game, rawUid);
    if (cached) {
      return res.json({ success: true, verified: true, uid: rawUid, nickname: cached, name: cached, region, source: 'cache' });
    }

    if (game === 'freefire') {
      const endpoints = [
        process.env.FF_LOOKUP_API_URL ? `${process.env.FF_LOOKUP_API_URL}${rawUid}` : null,
        `https://freefireapi.com.br/api/search_id?id=${rawUid}&region=${region}`
      ].filter(Boolean);

      for (const url of endpoints) {
        try {
          const headers = process.env.RAPIDAPI_KEY ? { 'X-RapidAPI-Key': process.env.RAPIDAPI_KEY } : {};
          const r = await fetchWithTimeout(url, { headers }, 4500);
          if (r.ok) {
            const data = await r.json();
            const nick = data?.nickname || data?.name || data?.basicInfo?.nickname || data?.data?.nickname;
            if (nick && typeof nick === 'string') {
              await saveCachedNickname(game, rawUid, nick.trim(), region);
              return res.json({ success: true, verified: true, uid: rawUid, nickname: nick.trim(), name: nick.trim(), region, source: 'live' });
            }
          }
        } catch (_) {}
      }
    }

    if (game === 'bgmi' && (process.env.BGMI_LOOKUP_API_URL || process.env.RAPIDAPI_KEY)) {
      try {
        const url = process.env.BGMI_LOOKUP_API_URL
          ? `${process.env.BGMI_LOOKUP_API_URL}${rawUid}`
          : `https://bgmi-player-info.p.rapidapi.com/player/${rawUid}`;
        const headers = process.env.RAPIDAPI_KEY
          ? { 'X-RapidAPI-Key': process.env.RAPIDAPI_KEY, 'X-RapidAPI-Host': 'bgmi-player-info.p.rapidapi.com' }
          : {};
        const r = await fetchWithTimeout(url, { headers }, 4500);
        if (r.ok) {
          const data = await r.json();
          const nick = data?.nickname || data?.name || data?.characterName || data?.data?.name;
          if (nick && typeof nick === 'string') {
            await saveCachedNickname(game, rawUid, nick.trim(), region);
            return res.json({ success: true, verified: true, uid: rawUid, nickname: nick.trim(), name: nick.trim(), region, source: 'live' });
          }
        }
      } catch (_) {}
    }

    return res.json({
      success: false,
      uid: rawUid,
      region,
      message: 'Player not found via live lookup.'
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lookup service error' });
  }
});

router.post('/uid-lookup/confirm', async (req, res) => {
  const uid = String(req.body?.uid || '').trim();
  const nickname = String(req.body?.nickname || req.body?.name || '').trim();
  const rawGame = String(req.body?.game || 'bgmi').toLowerCase();
  const region = String(req.body?.region || 'IND').toUpperCase();
  const game = rawGame.includes('ff') || rawGame.includes('free') ? 'freefire' : 'bgmi';

  if (!uid || !nickname) {
    return res.status(400).json({ success: false, message: 'UID and exact nickname are required.' });
  }
  await saveCachedNickname(game, uid, nickname, region);
  return res.json({ success: true, verified: true, uid, nickname, name: nickname, region });
});

module.exports = router;

