const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const pty = require('node-pty');
const path = require('path');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = process.env.PORT || 3000;
const AUTH_TOKEN = process.env.AUTH_TOKEN || 'changeme';

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Simple auth endpoint
app.get('/auth', (req, res) => {
  const token = req.query.token;
  if (token === AUTH_TOKEN) {
    res.json({ success: true });
  } else {
    res.status(401).json({ success: false, error: 'Invalid token' });
  }
});

// WebSocket connection handling
wss.on('connection', (ws, req) => {
  // Extract token from URL
  const url = new URL(req.url, `http://${req.headers.host}`);
  const token = url.searchParams.get('token');

  if (token !== AUTH_TOKEN) {
    ws.close(1008, 'Unauthorized');
    return;
  }

  console.log('Client connected');

  // Create PTY process
  const shell = process.env.SHELL || '/bin/zsh';
  const ptyProcess = pty.spawn(shell, [], {
    name: 'xterm-256color',
    cols: 80,
    rows: 24,
    cwd: process.env.HOME,
    env: process.env
  });

  // PTY -> WebSocket
  ptyProcess.onData((data) => {
    try {
      ws.send(JSON.stringify({ type: 'output', data }));
    } catch (e) {
      // Client disconnected
    }
  });

  // WebSocket -> PTY
  ws.on('message', (message) => {
    try {
      const msg = JSON.parse(message);

      switch (msg.type) {
        case 'input':
          ptyProcess.write(msg.data);
          break;
        case 'resize':
          ptyProcess.resize(msg.cols, msg.rows);
          break;
      }
    } catch (e) {
      console.error('Message parse error:', e);
    }
  });

  ws.on('close', () => {
    console.log('Client disconnected');
    ptyProcess.kill();
  });

  ws.on('error', (err) => {
    console.error('WebSocket error:', err);
    ptyProcess.kill();
  });
});

server.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════════╗
║                    Remote CLI Server                      ║
╠══════════════════════════════════════════════════════════╣
║  Local:    http://localhost:${PORT}                         ║
║  Token:    ${AUTH_TOKEN}
║                                                          ║
║  For external access, run:                               ║
║  npm run tunnel                                          ║
╚══════════════════════════════════════════════════════════╝
`);
});
