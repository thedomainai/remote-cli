# Remote CLI

iPhone から Mac の CLI を操作できる Web アプリケーション

## Features

- 📱 ブラウザベースで iPhone からアクセス可能
- ⚡ WebSocket によるリアルタイム通信
- 🔐 認証機能付き
- 🌐 Cloudflare Tunnel で外部からも安全にアクセス

## Tech Stack

- **Frontend**: HTML/CSS/JavaScript (Vanilla)
- **Backend**: Node.js + Express + ws (WebSocket)
- **Tunnel**: Cloudflare Tunnel (cloudflared)

## Quick Start

```bash
# Install dependencies
npm install

# Start server
npm start

# For external access (requires cloudflared)
npm run tunnel
```

## License

MIT
