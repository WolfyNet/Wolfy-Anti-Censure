(() => {
  // ─── CONFIG ───────────────────────────────────────────────────────────────
  let enabled = true; // piloté par le bouton de content.js

  const EVENTS = new Set(['chat', 'sendMessage', 'message', 'chatMessage', 'socialMessage']);
  const TEXT_KEYS = ['text', 'message', 'content', 'msg'];

  // Lettres latines -> lookalikes (cyrillique en priorité, grec / latin étendu sinon)
  const HOMOGLYPHS = {
    a: '\u0430', c: '\u0441', d: '\u0501', e: '\u0435', g: '\u0261',
    h: '\u04BB', i: '\u0456', j: '\u0458', l: '\u04CF', n: '\u0578',
    o: '\u043E', p: '\u0440', q: '\u051B', s: '\u0455', u: '\u03C5',
    v: '\u03BD', w: '\u051D', x: '\u0445', y: '\u0443',
    A: '\u0410', B: '\u0412', C: '\u0421', E: '\u0415', H: '\u041D',
    I: '\u0406', J: '\u0408', K: '\u041A', M: '\u041C', N: '\u039D',
    O: '\u041E', P: '\u0420', S: '\u0405', T: '\u0422', X: '\u0425',
    Y: '\u03A5', Z: '\u0396',
  };

  const transformText = (text) => {
    if (typeof text !== 'string' || !text.trim()) return text;
    if (text.startsWith('/')) return text; // on ne touche pas aux commandes
    return Array.from(text).map((c) => HOMOGLYPHS[c] || c).join('');
  };

  // ─── RÉÉCRITURE DES FRAMES SOCKET.IO ──────────────────────────────────────
  // Format : 42["event", payload]  ou  42/hub,["event", payload]
  const FRAME_RE = /^(42(?:\/[^,]+,)?\d*)(\[[\s\S]*\])$/;

  const rewriteFrame = (data) => {
    if (!enabled) return data;
    const m = FRAME_RE.exec(data);
    if (!m) return data;

    let arr;
    try { arr = JSON.parse(m[2]); } catch (_) { return data; }
    if (!Array.isArray(arr) || !EVENTS.has(arr[0])) return data;

    const payload = arr[1];
    let changed = false;

    if (typeof payload === 'string') {
      const out = transformText(payload);
      if (out !== payload) { arr[1] = out; changed = true; }
    } else if (payload && typeof payload === 'object') {
      for (const key of TEXT_KEYS) {
        if (typeof payload[key] === 'string') {
          const out = transformText(payload[key]);
          if (out !== payload[key]) { payload[key] = out; changed = true; }
        }
      }
    }

    return changed ? m[1] + JSON.stringify(arr) : data;
  };

  const safeRewrite = (data) => {
    try { return rewriteFrame(data); } catch (_) { return data; }
  };

  // ─── HOOK WEBSOCKET ───────────────────────────────────────────────────────
  const _wsSend = WebSocket.prototype.send;
  WebSocket.prototype.send = function (data) {
    if (typeof data === 'string') data = safeRewrite(data);
    return _wsSend.call(this, data);
  };

  // ─── HOOK XHR (socket.io en long polling) ─────────────────────────────────
  const _xhrOpen = XMLHttpRequest.prototype.open;
  const _xhrSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this._wa_url = String(url || '');
    this._wa_method = String(method || '').toUpperCase();
    return _xhrOpen.call(this, method, url, ...rest);
  };

  XMLHttpRequest.prototype.send = function (body) {
    if (
      this._wa_method === 'POST' &&
      this._wa_url.includes('/socket.io/') &&
      typeof body === 'string'
    ) {
      body = body.split('\x1e').map(safeRewrite).join('\x1e');
    }
    return _xhrSend.call(this, body);
  };

  // ─── ON / OFF depuis content.js ───────────────────────────────────────────
  window.addEventListener('WA_ENABLED', (e) => { enabled = e.detail === 'true'; });
})();