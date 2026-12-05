const express = require('express');
const cors = require('cors');
const path = require('path');
const jwt = require('jsonwebtoken');

const { createStore } = require('./storage');

const uidLookupRoute = require('./routes/uidLookup');
const ordersRoute = require('./routes/orders');
const supportRoute = require('./routes/support');
const configRoute = require('./routes/config');
const adminRoute = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.SESSION_SECRET || 'fallback-secret-change-me';

const store = createStore();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use(express.static(path.join(__dirname, 'public')));

app.use((req, res, next) => {
  req.app.locals.store = store;
  req.app.locals.jwtSecret = JWT_SECRET;
  next();
});

function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({ success: false, error: 'Admin authentication required.' });
  try {
    jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ success: false, error: 'Invalid or expired admin token.' });
  }
}

app.use('/api', uidLookupRoute);
app.use('/api', ordersRoute);
app.use('/api', supportRoute);
app.use('/api', configRoute);
app.use('/api/admin', adminRoute);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'lootvault' });
});

app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/admin', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Always run store.init() at top-level so it runs even when imported by Vercel
store.init().catch(err => {
  console.error('Store init warning:', err);
});

// --- CRITICAL FIX: Express middleware that awaits store.init() before any /api/* route //
// This prevents Vercel serverless race conditions where a request hits /api/* before init completes //
const initPromise = store.init();
app.use('/api', async (req, res, next) => {
  try {
    await initPromise;
    next();
  } catch (err) {
    console.error('Store init middleware error:', err);
    next(err);
  }
});

// Start server only when run directly (not when imported by Vercel)
if (require.main === module) {
  initPromise.then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log('\n\n=== LootVault Server ===');
      console.log('Server running on http://0.0.0.0:' + PORT);
      console.log('Press Ctrl+C to stop\n\n');
    });
  }).catch((err) => {
    console.error('Failed to initialize storage:', err);
    process.exit(1);
  });
}

module.exports = app;