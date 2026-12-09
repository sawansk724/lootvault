const express = require('express');
const crypto = require('crypto');
const router = express.Router();

// Aapki Real Garena Guest Account Credentials (IND Region — FF & FF MAX dono ke liye)
const GUEST_UID = '8545483010';
const GUEST_PASSWORD = '5C2B5B9C51A37B3653786D27BE10579B6DA324BD91F639786F27E12E2D274602';

// Garena Official MSDK & Game Server Config
const APP_ID = '100067';
const APP_KEY = '32874819518641608951548651895412';
const TOKEN_URL = 'https://100067.connect.garena.com/oauth/guest/token/grant';
const MAJOR_LOGIN_URL = 'https://loginbp.ggblueshark.com/MajorLogin';

// Garena Standard AES-128-CBC Static Key & IV
const GARENA_AES_KEY = Buffer.from([89, 103, 38, 116, 99, 37, 68, 69, 117, 104, 54, 37, 90, 99, 94, 56]);
const GARENA_AES_IV = Buffer.from([54, 111, 121, 90, 68, 114, 50, 50, 69, 51, 121, 99, 104, 106, 77, 37]);

// In-memory JWT token cache (5 minutes)
let cachedJwt = null;
let jwtExpiry = 0;

// Helper: Extract nickname cleanly from any JSON structure (for BGMI)
function extractNickname(obj) {
  if (!obj || typeof obj !== 'object') return null;

  const priorityKeys = ['nickname', 'nickName', 'nick_name', 'username', 'userName', 'name', 'player_name', 'playerName'];
  for (const key of priorityKeys) {
    if (typeof obj[key] === 'string' && obj[key].trim().length > 0) {
      return obj[key].trim();
    }
  }

  for (const val of Object.values(obj)) {
    if (val && typeof val === 'object') {
      const found = extractNickname(val);
      if (found) return found;
    }
  }
  return null;
}

// Step 1: Guest UID + Password se Garena OAuth Access Token lena
async function getGarenaAccessToken() {
  const payloadStr =
    `uid=${GUEST_UID}&password=${GUEST_PASSWORD}&response_type=token` +
    `&client_type=2&client_secret=${APP_KEY}&client_id=${APP_ID}`;

  const signature = crypto
    .createHmac('sha256', APP_KEY)
    .update(payloadStr)
    .digest('hex');

  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: {
      'User-Agent': 'GarenaMSDK/4.0.19P8(ASUS_Z01QD ;Android 9;en;US;)',
      'Content-Type': 'application/x-www-form-urlencoded',
      'Authorization': `Signature ${signature}`
    },
    body: payloadStr
  });

  return await res.json();
}

// Step 2: Access Token se Game Server JWT Token lena
async function getGameJwt() {
  const now = Date.now();
  if (cachedJwt && now < jwtExpiry) {
    return { token: cachedJwt };
  }

  const tokenData = await getGarenaAccessToken();
  const accessToken = tokenData?.access_token;
  const openId = tokenData?.open_id;

  if (!accessToken) {
    return { error: 'OAuth token failed', detail: tokenData };
  }

  try {
    const loginBody = new URLSearchParams({
      access_token: accessToken,
      open_id: openId || '',
      platform: '4',
      region: 'IND'
    }).toString();

    const res = await fetch(MAJOR_LOGIN_URL, {
      method: 'POST',
      headers: {
        'User-Agent': 'Dalvik/2.1.0 (Linux; U; Android 9; ASUS_Z01QD Build/PI)',
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: loginBody
    });

    const text = await res.text();
    try {
      const j = JSON.parse(text);
      const jwt = j.token || j.jwt || j.access_token;
      if (jwt) {
        cachedJwt = jwt;
        jwtExpiry = now + 5 * 60 * 1000;
        return { token: jwt };
      }
    } catch (_) {
      // Binary/protobuf response fallback
    }

    cachedJwt = accessToken;
    jwtExpiry = now + 5 * 60 * 1000;
    return { token: accessToken };
  } catch (err) {
    return { error: 'MajorLogin error', detail: err.message };
  }
}

// Protobuf Varint Encoder for UID
function encodeVarint(numStr) {
  let n = BigInt(numStr);
  const bytes = [];
  while (true) {
    const toWrite = Number(n & 0x7Fn);
    n >>= 7n;
    if (n > 0n) {
      bytes.push(toWrite | 0x80);
    } else {
      bytes.push(toWrite);
      break;
    }
  }
  return Buffer.from(bytes);
}

// Protobuf Binary Parser to extract Player Nickname
function extractNicknameFromProto(buf) {
  let i = 0;
  const n = buf.length;
  const candidates = [];

  while (i < n) {
    if (i + 2 >= n) break;
    const tag = buf[i];
    const wireType = tag & 0x07;
    const fieldNum = tag >> 3;
    i += 1;

    if (wireType === 0) {
      while (i < n && (buf[i] & 0x80)) i += 1;
      i += 1;
    } else if (wireType === 2) {
      let length = 0;
      let shift = 0;
      while (i < n) {
        const b = buf[i];
        i += 1;
        length |= (b & 0x7F) << shift;
        if (!(b & 0x80)) break;
        shift += 7;
      }

      if (length > 0 && length <= n - i) {
        const chunk = buf.subarray(i, i + length);
        const text = chunk.toString('utf8');
        // Check if valid printable nickname (no control chars, no URLs)
        const isPrintable = /^[^\x00-\x1F\x7F\uFFFD]+$/.test(text);
        if (isPrintable && text.length >= 2 && text.length <= 24 && !text.startsWith('http')) {
          candidates.push({ fieldNum, text });
        } else {
          const nested = extractNicknameFromProto(chunk);
          if (nested) return nested;
        }
        i += length;
      } else {
        break;
      }
    } else if (wireType === 5) {
      i += 4;
    } else if (wireType === 1) {
      i += 8;
    } else {
      break;
    }
  }

  const field3 = candidates.find(c => c.fieldNum === 3);
  if (field3) return field3.text;
  return candidates.length > 0 ? candidates[0].text : null;
}

// Step 3: Lookup Free Fire / Free Fire MAX Player Name directly from Garena
async function lookupFreeFire(uid, region = 'IND') {
  try {
    const auth = await getGameJwt();
    if (!auth.token) {
      console.error('[FF Auth Failed]:', auth);
      return {
        success: false,
        error: 'Game server authentication failed. Please try again.',
        debug: auth
      };
    }

    const regionHosts = {
      IND: 'https://client.ind.freefiremobile.com/GetPlayerPersonalShow',
      BR: 'https://client.us.freefiremobile.com/GetPlayerPersonalShow',
      US: 'https://client.us.freefiremobile.com/GetPlayerPersonalShow',
      SG: 'https://clientbp.ggblueshark.com/GetPlayerPersonalShow'
    };
    const url = regionHosts[region] || regionHosts.IND;

    // Build & Encrypt Protobuf Request Payload
    const protoPayload = Buffer.concat([
      Buffer.from([0x08]),
      encodeVarint(uid),
      Buffer.from([0x10, 0x01])
    ]);

    const cipher = crypto.createCipheriv('aes-128-cbc', GARENA_AES_KEY, GARENA_AES_IV);
    const encryptedBody = Buffer.concat([cipher.update(protoPayload), cipher.final()]);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);

    const res = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Dalvik/2.1.0 (Linux; U; Android 9; ASUS_Z01QD Build/PI)',
        'Authorization': `Bearer ${auth.token}`,
        'X-Unity-Version': '2018.4.11f1',
        'X-GA': 'v1 1',
        'ReleaseVersion': 'OB48',
        'Content-Type': 'application/octet-stream'
      },
      body: encryptedBody
    });
    clearTimeout(timeout);

    if (res.ok) {
      const arrayBuf = await res.arrayBuffer();
      const rawBuf = Buffer.from(arrayBuf);
      const nickname = extractNicknameFromProto(rawBuf);

      if (nickname) {
        return {
          success: true,
          uid,
          nickname,
          region,
          source: 'garena-official'
        };
      }
    }
  } catch (err) {
    console.error('[FF Lookup Error]:', err.message);
  }

  return {
    success: false,
    error: 'Player ID not found. Please check your Free Fire UID and try again.'
  };
}

// Lookup BGMI Player Name (via NeferByte)
async function lookupBgmi(uid) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const res = await fetch(`https://neferbyte.com/api/bgmi?uid=${encodeURIComponent(uid)}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' }
    });
    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      const nickname = extractNickname(data);
      if (nickname) {
        return {
          success: true,
          uid,
          nickname,
          region: 'IND',
          source: 'neferbyte'
        };
      }
    }
  } catch (err) {
    console.error('[BGMI Lookup Error]:', err.message);
  }

  return {
    success: false,
    error: 'BGMI Character ID not found. Please check your ID and try again.'
  };
}

// POST /api/uid-lookup & GET /api/uid-lookup
async function handleLookup(req, res) {
  const body = req.body || {};
  const query = req.query || {};

  const game = String(body.game || query.game || 'freefire').toLowerCase();
  const uid = String(body.uid || body.playerId || query.uid || query.playerId || '').trim();
  const region = String(body.region || query.region || 'IND').toUpperCase();

  if (!uid || !/^\d{5,15}$/.test(uid)) {
    return res.status(400).json({
      success: false,
      error: 'Please enter a valid numeric Player UID.'
    });
  }

  if (game.includes('bgmi') || game.includes('pubg')) {
    const result = await lookupBgmi(uid);
    return res.status(result.success ? 200 : 404).json(result);
  }

  const result = await lookupFreeFire(uid, region);
  return res.status(result.success ? 200 : 404).json(result);
}

router.post('/', handleLookup);
router.get('/', handleLookup);

module.exports = router;