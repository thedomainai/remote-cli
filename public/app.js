class RemoteCLI {
  constructor() {
    this.terminal = null;
    this.fitAddon = null;
    this.ws = null;
    this.token = '';
    this.ctrlActive = false;

    this.init();
  }

  init() {
    // DOM elements
    this.authScreen = document.getElementById('auth-screen');
    this.terminalScreen = document.getElementById('terminal-screen');
    this.tokenInput = document.getElementById('token-input');
    this.connectBtn = document.getElementById('connect-btn');
    this.authError = document.getElementById('auth-error');
    this.disconnectBtn = document.getElementById('disconnect-btn');

    // Event listeners
    this.connectBtn.addEventListener('click', () => this.connect());
    this.tokenInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.connect();
    });
    this.disconnectBtn.addEventListener('click', () => this.disconnect());

    // Mobile keyboard buttons
    document.querySelectorAll('#mobile-keyboard-bar button[data-key]').forEach(btn => {
      btn.addEventListener('click', () => this.sendKey(btn.dataset.key));
    });

    // CTRL toggle
    const ctrlBtn = document.querySelector('#mobile-keyboard-bar button[data-special="ctrl"]');
    if (ctrlBtn) {
      ctrlBtn.addEventListener('click', () => {
        this.ctrlActive = !this.ctrlActive;
        ctrlBtn.classList.toggle('active', this.ctrlActive);
      });
    }

    // Check for saved token
    const savedToken = localStorage.getItem('remote-cli-token');
    if (savedToken) {
      this.tokenInput.value = savedToken;
    }

    // Focus input
    this.tokenInput.focus();
  }

  async connect() {
    this.token = this.tokenInput.value.trim();
    if (!this.token) {
      this.showError('Please enter a token');
      return;
    }

    this.connectBtn.disabled = true;
    this.connectBtn.textContent = 'Connecting...';
    this.authError.textContent = '';

    try {
      // Verify token first
      const response = await fetch(`/auth?token=${encodeURIComponent(this.token)}`);
      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Authentication failed');
      }

      // Save token
      localStorage.setItem('remote-cli-token', this.token);

      // Connect WebSocket
      this.connectWebSocket();
    } catch (err) {
      this.showError(err.message);
      this.connectBtn.disabled = false;
      this.connectBtn.textContent = 'Connect';
    }
  }

  connectWebSocket() {
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${location.host}?token=${encodeURIComponent(this.token)}`;

    this.ws = new WebSocket(wsUrl);

    this.ws.onopen = () => {
      this.showTerminal();
    };

    this.ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'output' && this.terminal) {
          this.terminal.write(msg.data);
        }
      } catch (e) {
        console.error('Message parse error:', e);
      }
    };

    this.ws.onclose = (event) => {
      if (event.code === 1008) {
        this.showError('Unauthorized');
      }
      this.showAuth();
    };

    this.ws.onerror = () => {
      this.showError('Connection error');
      this.showAuth();
    };
  }

  showTerminal() {
    this.authScreen.classList.add('hidden');
    this.terminalScreen.classList.remove('hidden');

    // Initialize xterm.js
    this.terminal = new Terminal({
      cursorBlink: true,
      fontSize: 14,
      fontFamily: 'Menlo, Monaco, "Courier New", monospace',
      theme: {
        background: '#000000',
        foreground: '#ffffff',
        cursor: '#ffffff',
        cursorAccent: '#000000',
        selection: 'rgba(255, 255, 255, 0.3)'
      },
      allowProposedApi: true
    });

    this.fitAddon = new FitAddon.FitAddon();
    const webLinksAddon = new WebLinksAddon.WebLinksAddon();

    this.terminal.loadAddon(this.fitAddon);
    this.terminal.loadAddon(webLinksAddon);

    const container = document.getElementById('terminal');
    this.terminal.open(container);
    this.fitAddon.fit();

    // Send initial size
    this.sendResize();

    // Handle terminal input
    this.terminal.onData((data) => {
      if (this.ctrlActive) {
        // Convert to ctrl sequence
        const char = data.charCodeAt(0);
        if (char >= 97 && char <= 122) { // a-z
          data = String.fromCharCode(char - 96);
        }
        this.ctrlActive = false;
        document.querySelector('[data-special="ctrl"]')?.classList.remove('active');
      }
      this.send({ type: 'input', data });
    });

    // Handle resize
    window.addEventListener('resize', () => {
      this.fitAddon.fit();
      this.sendResize();
    });

    // Focus terminal
    this.terminal.focus();
  }

  showAuth() {
    this.terminalScreen.classList.add('hidden');
    this.authScreen.classList.remove('hidden');
    this.connectBtn.disabled = false;
    this.connectBtn.textContent = 'Connect';

    if (this.terminal) {
      this.terminal.dispose();
      this.terminal = null;
    }

    this.tokenInput.focus();
  }

  showError(message) {
    this.authError.textContent = message;
  }

  send(data) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  sendKey(key) {
    const keyMap = {
      'Escape': '\x1b',
      'Tab': '\t',
      'ArrowUp': '\x1b[A',
      'ArrowDown': '\x1b[B',
      'ArrowRight': '\x1b[C',
      'ArrowLeft': '\x1b[D'
    };

    let data = keyMap[key] || '';

    if (this.ctrlActive && key.length === 1) {
      const char = key.toLowerCase().charCodeAt(0);
      if (char >= 97 && char <= 122) {
        data = String.fromCharCode(char - 96);
      }
      this.ctrlActive = false;
      document.querySelector('[data-special="ctrl"]')?.classList.remove('active');
    }

    if (data) {
      this.send({ type: 'input', data });
      this.terminal?.focus();
    }
  }

  sendResize() {
    if (this.terminal) {
      this.send({
        type: 'resize',
        cols: this.terminal.cols,
        rows: this.terminal.rows
      });
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.showAuth();
  }
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  new RemoteCLI();
});
