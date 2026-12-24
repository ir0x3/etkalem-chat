'use strict';
// Minimal RFC 6455 WebSocket server: handshake, frame parsing, ping/pong, close.
// No dependencies, so `node server.js` is the only command needed to run the site.

const crypto = require('crypto');

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_PAYLOAD = 32 * 1024; // a chat message can never be bigger than this

function encodeFrame(opcode, payload) {
  const len = payload.length;
  let head;
  if (len < 126) {
    head = Buffer.alloc(2);
    head[1] = len;
  } else if (len < 65536) {
    head = Buffer.alloc(4);
    head[1] = 126;
    head.writeUInt16BE(len, 2);
  } else {
    head = Buffer.alloc(10);
    head[1] = 127;
    head.writeBigUInt64BE(BigInt(len), 2);
  }
  head[0] = 0x80 | opcode; // FIN + opcode
  return Buffer.concat([head, payload]);
}

class WSConnection {
  constructor(socket, req) {
    this.socket = socket;
    this.req = req;
    this.closed = false;
    this.alive = true;
    this.buf = Buffer.alloc(0);
    this.fragments = null;
    this.fragmentOp = 0;
    this.handlers = { message: [], close: [] };

    socket.setNoDelay(true);
    socket.setTimeout(0);
    socket.on('data', (chunk) => this._onData(chunk));
    socket.on('error', () => this.terminate());
    socket.on('close', () => this._finish());
  }

  on(event, fn) {
    if (this.handlers[event]) this.handlers[event].push(fn);
    return this;
  }

  _emit(event, arg) {
    for (const fn of this.handlers[event] || []) {
      try {
        fn(arg);
      } catch (err) {
        console.error('[ws] handler error:', err && err.message);
      }
    }
  }

  _onData(chunk) {
    if (this.closed) return;
    this.buf = this.buf.length ? Buffer.concat([this.buf, chunk]) : chunk;

    while (this.buf.length >= 2) {
      const b0 = this.buf[0];
      const b1 = this.buf[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f;
      let offset = 2;

      if (len === 126) {
        if (this.buf.length < 4) return;
        len = this.buf.readUInt16BE(2);
        offset = 4;
      } else if (len === 127) {
        if (this.buf.length < 10) return;
        const big = this.buf.readBigUInt64BE(2);
        if (big > BigInt(MAX_PAYLOAD)) return this.close(1009, 'too big');
        len = Number(big);
        offset = 10;
      }
      if (len > MAX_PAYLOAD) return this.close(1009, 'too big');

      let mask = null;
      if (masked) {
        if (this.buf.length < offset + 4) return;
        mask = this.buf.subarray(offset, offset + 4);
        offset += 4;
      }
      if (this.buf.length < offset + len) return;

      let payload = Buffer.from(this.buf.subarray(offset, offset + len));
      if (mask) {
        for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4];
      }
      this.buf = this.buf.subarray(offset + len);

      if (opcode === 0x8) {
        this.close(1000, '');
        return;
      }
      if (opcode === 0x9) {
        this._write(encodeFrame(0x0a, payload)); // ping -> pong
        continue;
      }
      if (opcode === 0x0a) {
        this.alive = true;
        continue;
      }
      if (opcode === 0x1 || opcode === 0x2) {
        if (opcode === 0x2) continue; // binary not used
        if (!fin) {
          this.fragments = [payload];
          this.fragmentOp = opcode;
          continue;
        }
        this._deliver(payload);
        continue;
      }
      if (opcode === 0x0 && this.fragments) {
        this.fragments.push(payload);
        const total = this.fragments.reduce((n, b) => n + b.length, 0);
        if (total > MAX_PAYLOAD) return this.close(1009, 'too big');
        if (fin) {
          const joined = Buffer.concat(this.fragments);
          this.fragments = null;
          this._deliver(joined);
        }
        continue;
      }
    }
  }

  _deliver(payload) {
    this.alive = true;
    const text = payload.toString('utf8');
    this._emit('message', text);
  }

  _write(buf) {
    if (this.closed || !this.socket.writable) return;
    try {
      this.socket.write(buf);
    } catch {
      this.terminate();
    }
  }

  sendRaw(text) {
    this._write(encodeFrame(0x1, Buffer.from(String(text), 'utf8')));
  }

  send(obj) {
    this.sendRaw(JSON.stringify(obj));
  }

  ping() {
    this.alive = false;
    this._write(encodeFrame(0x9, Buffer.alloc(0)));
  }

  close(code = 1000, reason = '') {
    if (this.closed) return;
    const body = Buffer.alloc(2 + Buffer.byteLength(reason));
    body.writeUInt16BE(code, 0);
    body.write(reason, 2);
    this._write(encodeFrame(0x8, body));
    this.closed = true;
    try {
      this.socket.end();
    } catch {}
    setTimeout(() => this.terminate(), 1000).unref?.();
    this._finish();
  }

  terminate() {
    this.closed = true;
    try {
      this.socket.destroy();
    } catch {}
    this._finish();
  }

  _finish() {
    if (this._finished) return;
    this._finished = true;
    this.closed = true;
    this._emit('close');
  }
}

// Attach to an http server. Only /ws upgrades are accepted.
function attach(server, onConnection) {
  const conns = new Set();

  server.on('upgrade', (req, socket) => {
    const url = (req.url || '').split('?')[0];
    if (url !== '/ws') {
      socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
      socket.destroy();
      return;
    }
    const key = req.headers['sec-websocket-key'];
    const version = req.headers['sec-websocket-version'];
    if (!key || version !== '13') {
      socket.write('HTTP/1.1 400 Bad Request\r\n\r\n');
      socket.destroy();
      return;
    }
    const accept = crypto
      .createHash('sha1')
      .update(key + GUID)
      .digest('base64');

    socket.write(
      'HTTP/1.1 101 Switching Protocols\r\n' +
        'Upgrade: websocket\r\n' +
        'Connection: Upgrade\r\n' +
        `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
    );

    const conn = new WSConnection(socket, req);
    conns.add(conn);
    conn.on('close', () => conns.delete(conn));
    onConnection(conn, req);
  });

  // نبضة كل 15 ثانية: لو العميل ماردّش على الپينج بنقفل الاتصال
  // (ده اللي بيكشف اللي قفل التاب من غير ما الـ close frame يوصل للسيرفر)
  const heartbeat = setInterval(() => {
    for (const conn of conns) {
      if (!conn.alive) {
        // التابات في الخلفية أو الموبايل المقفول بيتأخر في الرد، فبندّي 3 فرص
        conn.misses = (conn.misses || 0) + 1;
        if (conn.misses >= 3) {
          conn.terminate();
          continue;
        }
      } else {
        conn.misses = 0;
      }
      conn.alive = false;
      conn.ping();
    }
  }, 15000);
  heartbeat.unref?.();

  return { conns, stop: () => clearInterval(heartbeat) };
}

module.exports = { attach };
