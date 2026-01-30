# Remote CLI

iPhone から Mac の CLI を操作できる Web アプリケーション

## Features

- 📱 ブラウザベースで iPhone からアクセス可能（PWA対応）
- ⚡ WebSocket によるリアルタイム双方向通信
- 🔐 トークン認証によるセキュリティ
- 🌐 Cloudflare Tunnel で外部からも安全にアクセス
- 📱 モバイル向けキーボードバー（ESC, TAB, CTRL, 矢印キー）

## Tech Stack

- **Frontend**: HTML/CSS/JavaScript + xterm.js
- **Backend**: Node.js + Express + ws + node-pty
- **Tunnel**: Cloudflare Tunnel (cloudflared)

## Prerequisites

- Node.js 18+
- macOS (node-pty uses native modules)
- cloudflared (optional, for external access)

## Quick Start

### 1. Setup

```bash
# Clone repository
git clone https://github.com/thedomainai/remote-cli.git
cd remote-cli

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Edit .env and set your AUTH_TOKEN
```

### 2. Start Server

```bash
npm start
```

Server starts at `http://localhost:3000`

### 3. Access from iPhone

**Local Network (同じWiFi内):**
1. Mac の IP アドレスを確認: `ifconfig | grep "inet " | grep -v 127.0.0.1`
2. iPhone のブラウザで `http://<Mac-IP>:3000` にアクセス
3. 設定したトークンを入力して接続

**External Access (外出先から):**

```bash
# Install cloudflared (if not installed)
brew install cloudflared

# Start tunnel
npm run tunnel
```

表示された URL (例: `https://xxx-xxx-xxx.trycloudflare.com`) を iPhone でアクセス

## Configuration

`.env` ファイルで設定:

| Variable | Default | Description |
|----------|---------|-------------|
| PORT | 3000 | Server port |
| AUTH_TOKEN | changeme | Authentication token |

## Security Notes

- AUTH_TOKEN は必ず変更してください
- Cloudflare Tunnel 使用時は HTTPS で自動的に暗号化されます
- トークンはブラウザの localStorage に保存されます

## Mobile Keyboard

モバイルデバイスでは画面下部にキーボードバーが表示されます:

- **ESC**: Escape キー (vim終了など)
- **TAB**: Tab キー (補完)
- **↑/↓**: 履歴ナビゲーション
- **CTRL**: 次の入力と組み合わせてCtrl+キー (例: CTRL → C で Ctrl+C)
- **✕**: 切断

## Troubleshooting

### node-pty のインストールエラー

```bash
# Xcode Command Line Tools が必要
xcode-select --install

# Python が必要な場合
brew install python
```

### 接続できない

1. ファイアウォール設定を確認
2. 同じネットワークに接続されているか確認
3. AUTH_TOKEN が正しいか確認

## License

MIT
