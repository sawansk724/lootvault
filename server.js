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
});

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

store.init().then(() => {
  if (require.main === module) {
    app.listen(PORT, '0.0.0.0', () => {
      console.log('\n\n=== LootVault Server ===');
      console.log('Server running on http://0.0.0.0:' + PORT);
      console.log('Press Ctrl+C to stop\n\n');
    });
  }
}).catch((err) => {
  console.error('Failed to initialize storage:', err);
  process.exit(1);
});

module.exports = app;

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

// --- Initialize database store ---
const store = createStore();

// --- Middleware ---
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Serve the frontend
app.use(express.static(path.join(__dirname, 'public')));

// Expose store + JWT secret to route handlers
app.use((req, res, next) => {
  req.app.locals.store = store;
  req.app.locals.jwtSecret = JWT_SECRET;
  next();
});

// --- Auth middleware (Admin) ---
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

// --- API routes ---
app.use('/api', uidLookupRoute);   // GET  /api/lookup?uid=...&region=...
app.use('/api', ordersRoute);      // POST /api/orders
app.use('/api', supportRoute);     // POST /api/support
app.use('/api', configRoute);      // GET  /api/config
app.use('/api/admin', adminRoute); // Admin API (protected)

// --- Health ---
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'lootvault' });
});

// --- Frontend routes ---
app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/admin', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// --- Initialize DB then start ---
store.init().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LootVault server running on http://0.0.0.0:${PORT}`);
  });
}).catch((err) => {
  console.error('Failed to initialize storage:', err);
  process.exit(1);
});