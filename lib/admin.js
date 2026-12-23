'use strict';
// لوحة التحكم: تسجيل دخول بكلمة سر + جلسات بتخلص + حد لمحاولات الغلط + API
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // الجلسة تخلص بعد 8 ساعات على أي حال
const IDLE_TTL_MS = 2 * 60 * 60 * 1000; // أو بعد ساعتين من غير استخدام
const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;
const COOKIE = 'etkalem_admin';

const sessions = new Map(); // token -> { exp, last, ip }
const fails = new Map(); // ip -> { count, until }

function hash(value) {
  return crypto.createHash('sha256').update(String(value)).digest();
}

function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function ipOf(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (fwd) return String(fwd).split(',')[0].trim();
  return String(req.socket.remoteAddress || '').replace(/^::ffff:/, '');
}

function isHttps(req) {
  return String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  res.end(body);
}

function sendHtml(res, status, html) {
  res.writeHead(status, {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'same-origin',
    'content-security-policy':
      "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'",
  });
  res.end(html);
}

function readBody(req, limit = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        reject(new Error('too big'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function createAdmin({ publicDir, api }) {
  function getPassword() {
    return process.env.ADMIN_PASSWORD || '';
  }

  function servePage(res, file) {
    fs.readFile(path.join(publicDir, file), (err, buf) => {
      if (err) return sendHtml(res, 500, '<meta charset="utf-8"><h1>مش قادر أحمّل الصفحة</h1>');
      sendHtml(res, 200, buf);
    });
  }

  function sessionOf(req) {
    const token = parseCookies(req)[COOKIE];
    if (!token) return null;
    const s = sessions.get(token);
    if (!s) return null;
    const now = Date.now();
    if (now > s.exp || now - s.last > IDLE_TTL_MS) {
      sessions.delete(token);
      return null;
    }
    s.last = now;
    return { token, ...s };
  }

  function startSession(req, res) {
    const token = crypto.randomBytes(32).toString('hex');
    const now = Date.now();
    sessions.set(token, { exp: now + SESSION_TTL_MS, last: now, ip: ipOf(req) });
    const bits = [`${COOKIE}=${token}`, 'Path=/', 'HttpOnly', 'SameSite=Strict', `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`];
    if (isHttps(req)) bits.push('Secure');
    res.setHeader('set-cookie', bits.join('; '));
  }

  function lockLeft(ip) {
    const f = fails.get(ip);
    if (!f || !f.until) return 0;
    const left = f.until - Date.now();
    return left > 0 ? left : 0;
  }

  function noteFail(ip) {
    const f = fails.get(ip) || { count: 0, until: 0 };
    f.count++;
    if (f.count >= MAX_FAILS) {
      f.until = Date.now() + LOCK_MS;
      f.count = 0;
    }
    fails.set(ip, f);
  }

  function sameOrigin(req) {
    const origin = req.headers.origin;
    if (!origin) return true; // نفس الأصل من غير Origin (fetch same-origin بيبعته دايماً)
    try {
      return new URL(origin).host === req.headers.host;
    } catch {
      return false;
    }
  }

  async function handle(req, res) {
    const url = (req.url || '/').split('?')[0];
    const method = req.method || 'GET';

    if (url === '/admin' || url === '/admin/') {
      if (!sessionOf(req)) {
        res.writeHead(302, { location: '/admin/login', 'cache-control': 'no-store' });
        return res.end();
      }
      return servePage(res, 'admin.html');
    }

    if (url === '/admin/login') {
      if (sessionOf(req)) {
        res.writeHead(302, { location: '/admin', 'cache-control': 'no-store' });
        return res.end();
      }
      return servePage(res, 'admin-login.html');
    }

    if (url === '/api/admin/login' && method === 'POST') {
      if (!getPassword()) {
        return sendJson(res, 503, { error: 'لوحة التحكم مش مفعّلة: كلمة السر مش متظبطة على السيرفر.' });
      }
      const ip = ipOf(req);
      const left = lockLeft(ip);
      if (left) {
        return sendJson(res, 429, {
          error: `محاولات كتير. جرّب تاني بعد ${Math.ceil(left / 60000)} دقيقة.`,
        });
      }
      if (!sameOrigin(req)) return sendJson(res, 403, { error: 'طلب مرفوض.' });

      let body;
      try {
        body = JSON.parse((await readBody(req)) || '{}');
      } catch {
        return sendJson(res, 400, { error: 'طلب غير صالح.' });
      }
      const given = String(body.password || '');
      const ok = given.length > 0 && crypto.timingSafeEqual(hash(given), hash(getPassword()));
      if (!ok) {
        noteFail(ip);
        if (lockLeft(ip)) {
          return sendJson(res, 429, { error: 'محاولات كتير. الدخول مقفول ربع ساعة.' });
        }
        const f = fails.get(ip);
        const remaining = Math.max(0, MAX_FAILS - (f ? f.count : 0));
        return sendJson(res, 401, { error: `كلمة السر غلط. باقي ${remaining} محاولات قبل القفل.` });
      }
      fails.delete(ip);
      startSession(req, res);
      return sendJson(res, 200, { ok: true });
    }

    if (url === '/api/admin/logout' && method === 'POST') {
      const s = sessionOf(req);
      if (s) sessions.delete(s.token);
      res.setHeader('set-cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
      return sendJson(res, 200, { ok: true });
    }

    if (url.startsWith('/api/admin/')) {
      const session = sessionOf(req);
      if (!session) return sendJson(res, 401, { error: 'مش مسجل دخول.' });

      if (url === '/api/admin/state' && method === 'GET') {
        return sendJson(res, 200, api.getState());
      }

      if (url === '/api/admin/action' && method === 'POST') {
        if (!sameOrigin(req)) return sendJson(res, 403, { error: 'طلب مرفوض.' });
        let body;
        try {
          body = JSON.parse((await readBody(req)) || '{}');
        } catch {
          return sendJson(res, 400, { error: 'طلب غير صالح.' });
        }
        const result = api.action(String(body.action || ''), body, session);
        if (!result || result.error) return sendJson(res, 400, result || { error: 'إجراء غير معروف.' });
        return sendJson(res, 200, result);
      }

      return sendJson(res, 404, { error: 'مش موجود.' });
    }

    return false;
  }

  // تنظيف الجلسات والمحاولات القديمة
  setInterval(() => {
    const now = Date.now();
    for (const [token, s] of sessions) {
      if (now > s.exp || now - s.last > IDLE_TTL_MS) sessions.delete(token);
    }
    for (const [ip, f] of fails) {
      if (f.until && f.until < now && f.count === 0) fails.delete(ip);
    }
  }, 5 * 60 * 1000).unref?.();

  return { handle };
}

module.exports = { createAdmin };
