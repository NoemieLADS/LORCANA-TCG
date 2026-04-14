const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');
const path = require('path');
const lorcana = require('./lib/lorcana');

const PORT = process.env.PORT || 4455;

const app = express();
const server = http.createServer(app);

// WebSocket server
const wss = new WebSocketServer({ server });

// Track overlay clients vs dashboard clients
const clients = new Set();

wss.on('connection', (ws, req) => {
  clients.add(ws);
  console.log(`[WS] Client connected (${clients.size} total)`);

  ws.on('message', (data) => {
    // Relay messages from dashboard to all other clients (overlays)
    const message = data.toString();
    for (const client of clients) {
      if (client !== ws && client.readyState === 1) {
        client.send(message);
      }
    }
  });

  ws.on('close', () => {
    clients.delete(ws);
    console.log(`[WS] Client disconnected (${clients.size} total)`);
  });
});

// API: search cards
app.get('/api/cards/search', async (req, res) => {
  const query = req.query.q;
  if (!query || query.length < 2) {
    return res.json({ results: [] });
  }
  try {
    const lang = req.query.lang || 'en';
    const results = await lorcana.search(query, lang);
    res.json({ results });
  } catch (err) {
    console.error('[API] Search error:', err.message);
    res.status(500).json({ error: 'Erreur de recherche' });
  }
});

// Serve static files
app.use('/assets', express.static(path.join(__dirname, 'public', 'assets')));
app.use('/dashboard', express.static(path.join(__dirname, 'public', 'dashboard')));
app.use('/overlay', express.static(path.join(__dirname, 'public', 'overlay')));

// Redirect root to dashboard
app.get('/', (req, res) => res.redirect('/dashboard'));

server.listen(PORT, () => {
  console.log(`\n  Lorcana Card Overlay`);
  console.log(`  --------------------`);
  console.log(`  Dashboard : http://localhost:${PORT}/dashboard`);
  console.log(`  Overlay   : http://localhost:${PORT}/overlay`);
  console.log(`  (Overlay URL a mettre en Browser Input dans vMix)\n`);
});
