'use strict';
// اتكلم - سيرفر الشات العشوائي
// عملية واحدة: HTTP للسايت + WebSocket للمحادثات. من غير داتابيز ولا مكتبات خارجية.

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const { attach } = require('./lib/ws');
const { clean } = require('./lib/filter');
const { createAdmin } = require('./lib/admin');
const db = require('./lib/db');

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const REPORTS_FILE = path.join(DATA_DIR, 'reports.jsonl');
const IP_SALT = process.env.IP_SALT || 'etkalem-local-salt';
const GEO_URL = process.env.GEO_URL || 'https://ipwho.is/';
const NAME_MAX = 20;

const LIMITS = {
  maxOpenPerIp: 10,
  maxNewPer10Min: 80,
  msgPerMinute: 20,
  burst: 8,
  msgMaxLen: 400,
  reportsBeforeBlock: 3,
  sameIpPairDelayMs: 5000,
  lastPartnerCooldownMs: 45000,
  blockMs: 10 * 60 * 1000,
  resumeGraceMs: Number(process.env.RESUME_GRACE_SEC || 90) * 1000,
  privateRoomTtlMs: Number(process.env.PRIVATE_ROOM_TTL_MIN || 60) * 60 * 1000,
  maxPrivateRooms: 500,
};

// ---------------------------------------------------------------------------
// حالة السيرفر (في الرام - كفاية للنسخة الأولى)
// ---------------------------------------------------------------------------
const clients = new Set();
let queue = []; // الناس اللي بتدور على حد
const rooms = new Map(); // roomId -> room
const privateRooms = new Map(); // code -> room (الغرف اللي بتتفتح بلينك)
const resumeIndex = new Map(); // clientId -> { room, side, at } — بيفضل صالح طول ما الغرفة مفتوحة

function indexRoom(room) {
  if (room.a) resumeIndex.set(room.a.id, { room, side: 'a', at: Date.now() });
  if (room.b) resumeIndex.set(room.b.id, { room, side: 'b', at: Date.now() });
}

function clearRoomIndex(room) {
  if (room.a) resumeIndex.delete(room.a.id);
  if (room.b) resumeIndex.delete(room.b.id);
}
let roomSeq = 0;
let msgSeq = 0;
const perIp = new Map(); // ip -> { open, recent: [ts] }
const blockedIps = new Map(); // ip -> until ts

// ---------------------------------------------------------------------------
// إحصائيات وسجل لصفحة التحكم
// ---------------------------------------------------------------------------
function dayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

const stats = { day: dayKey(), messages: 0, visitors: new Set() };
const activity = []; // آخر الرسايل اللي عدّت على السيرفر
const reports = []; // البلاغات (الأحدث الأول)
let activitySeq = 0;
let reportSeq = 0;
let filterOn = true;
const handledReports = new Set();
const HANDLED_FILE = path.join(DATA_DIR, 'handled.json');

function rollDay() {
  const k = dayKey();
  if (k !== stats.day) {
    stats.day = k;
    stats.messages = 0;
    stats.visitors.clear();
  }
}

function noteActivity(room, c, text) {
  const item = {
    id: 'a' + ++activitySeq,
    ts: Date.now(),
    room: room.id,
    from: hashIp(c.ip).slice(0, 6),
    text,
    reported: false,
  };
  activity.unshift(item);
  if (activity.length > 80) activity.pop();
  return item;
}

function markRoomReported(roomId) {
  for (const item of activity) if (item.room === roomId) item.reported = true;
  db.markRoomReported(roomId);
}

function saveHandled() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(HANDLED_FILE, JSON.stringify([...handledReports]));
  } catch (err) {
    console.error('[admin] مش قادر أكتب handled.json:', err.message);
  }
}

function loadReports() {
  try {
    const raw = fs.readFileSync(HANDLED_FILE, 'utf8');
    for (const id of JSON.parse(raw)) handledReports.add(id);
  } catch {}
  try {
    const raw = fs.readFileSync(REPORTS_FILE, 'utf8').trim();
    if (!raw) return;
    for (const line of raw.split('\n').slice(-200)) {
      try {
        const e = JSON.parse(line);
        const ts = Date.parse(e.ts) || Date.now();
        const id = `${e.room}-${ts}`;
        reports.push({
          id,
          ts,
          room: e.room,
          reason: e.reason,
          handled: handledReports.has(id),
          durationSec: e.durationSec,
          reporter: e.reporter || null,
          reported: e.reported || null,
          messages: e.messages || [],
          reporterIp: null,
          reportedIp: null,
        });
      } catch {}
    }
    reports.reverse();
  } catch {}
}

// ---------------------------------------------------------------------------
// أدوات صغيرة
// ---------------------------------------------------------------------------
function ipOf(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (fwd) return String(fwd).split(',')[0].trim();
  return String(req.socket.remoteAddress || '').replace(/^::ffff:/, '');
}

// ---------------------------------------------------------------------------
// الدولة: بتتحدد من عنوان الاتصال على السيرفر (مش من المتصفح، ومفيش أي طلب من عند الزائر)
// ---------------------------------------------------------------------------
const geoCache = new Map(); // ip -> { value, at }

function isPrivateIp(ip) {
  if (!ip) return true;
  if (ip === '::1' || ip === 'localhost') return true;
  if (/^10\./.test(ip) || /^192\.168\./.test(ip) || /^127\./.test(ip)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return true;
  if (/^169\.254\./.test(ip)) return true;
  if (/^f[cd]/i.test(ip) || /^fe80/i.test(ip)) return true;
  return false;
}

function flagOf(code) {
  if (!code || !/^[A-Za-z]{2}$/.test(code)) return '';
  return String.fromCodePoint(...code.toUpperCase().split('').map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

function countryNameAr(code) {
  try {
    const name = new Intl.DisplayNames(['ar'], { type: 'region' }).of(code.toUpperCase());
    return name && name !== code ? name : '';
  } catch {
    return '';
  }
}

async function lookupCountry(ip) {
  if (isPrivateIp(ip)) return null;
  const hit = geoCache.get(ip);
  if (hit && Date.now() - hit.at < 24 * 60 * 60 * 1000) return hit.value;
  let value = null;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    const url = GEO_URL + encodeURIComponent(ip) + '?fields=success,country_code';
    const res = await fetch(url, { signal: ctrl.signal, headers: { accept: 'application/json' } });
    clearTimeout(timer);
    if (res.ok) {
      const j = await res.json();
      const code = j && j.success !== false && typeof j.country_code === 'string' ? j.country_code : '';
      const nameAr = code ? countryNameAr(code) : '';
      if (code && nameAr) value = { code: code.toUpperCase(), flag: flagOf(code), nameAr };
    }
  } catch {
    value = null;
  }
  geoCache.set(ip, { value, at: Date.now() });
  if (geoCache.size > 5000) geoCache.clear();
  return value;
}

// اسم اختياري: بنمرره على نفس فلتر الكلام، ولو فيه لينك أو رقم بنرفضه
function cleanDisplayName(raw) {
  const text = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
  if (!text) return null;
  const { text: cleaned, flags } = clean(text, { profanity: filterOn });
  if (!cleaned || flags.links || flags.phones) return null;
  return cleaned.slice(0, NAME_MAX);
}

function isLoopback(ip) {
  return ip === '::1' || ip === '127.0.0.1' || ip === 'localhost';
}

function hashIp(ip) {
  return crypto.createHash('sha256').update(IP_SALT + ip).digest('hex').slice(0, 16);
}

function send(c, obj) {
  if (!c || !c.conn || c.conn.closed) return;
  c.conn.send(obj);
}

function onlineCount() {
  return clients.size;
}

let onlineTimer = null;
function broadcastOnline() {
  if (onlineTimer) return;
  onlineTimer = setTimeout(() => {
    onlineTimer = null;
    const n = onlineCount();
    for (const c of clients) send(c, { t: 'online', n });
  }, 250);
}

function shortId(id) {
  return id.slice(-4);
}

function makeClient(conn, ip) {
  return {
    id: 'u' + crypto.randomBytes(4).toString('hex'),
    conn,
    ip,
    displayName: null,
    geo: null,
    state: 'idle', // idle | queued | chat
    room: null,
    queuedAt: 0,
    tokens: LIMITS.burst,
    lastRefill: Date.now(),
    warnings: 0,
    mutedUntil: 0,
    reports: 0,
    lastPartner: null,
    lastPartnerAt: 0,
    lastTyping: 0,
    msgs: 0,
  };
}

// ---------------------------------------------------------------------------
// حدود الاستخدام
// ---------------------------------------------------------------------------
function allowConnection(ip) {
  const until = blockedIps.get(ip);
  if (until && until > Date.now()) return false;
  if (until) blockedIps.delete(ip);

  const now = Date.now();
  const rec = perIp.get(ip) || { open: 0, recent: [] };
  rec.recent = rec.recent.filter((ts) => now - ts < 10 * 60 * 1000);
  if (rec.open >= LIMITS.maxOpenPerIp) return false;
  if (rec.recent.length >= LIMITS.maxNewPer10Min) return false;
  rec.open++;
  rec.recent.push(now);
  perIp.set(ip, rec);
  return true;
}

function releaseConnection(ip) {
  const rec = perIp.get(ip);
  if (!rec) return;
  rec.open = Math.max(0, rec.open - 1);
  if (rec.open === 0 && rec.recent.length === 0) perIp.delete(ip);
}

function takeToken(c) {
  const now = Date.now();
  const refill = ((now - c.lastRefill) / 60000) * LIMITS.msgPerMinute;
  c.tokens = Math.min(LIMITS.burst, c.tokens + refill);
  c.lastRefill = now;
  if (c.tokens < 1) return false;
  c.tokens -= 1;
  return true;
}

// ---------------------------------------------------------------------------
// المطابقة
// ---------------------------------------------------------------------------
function isQueued(c) {
  return c && c.state === 'queued' && c.conn && !c.conn.closed;
}

function cantPair(a, b) {
  const now = Date.now();
  if (a.lastPartner === b.id && now - a.lastPartnerAt < LIMITS.lastPartnerCooldownMs) return true;
  if (a.ip === b.ip && !isLoopback(a.ip) && now - a.queuedAt < LIMITS.sameIpPairDelayMs) return true;
  return false;
}

function tryPair() {
  queue = queue.filter(isQueued);
  let paired = true;
  while (paired) {
    paired = false;
    outer: for (let i = 0; i < queue.length; i++) {
      for (let j = i + 1; j < queue.length; j++) {
        const a = queue[i];
        const b = queue[j];
        if (cantPair(a, b)) continue;
        queue = queue.filter((x) => x !== a && x !== b);
        openRoom(a, b);
        paired = true;
        break outer;
      }
    }
  }
}

function peerInfo(c) {
  if (!c) return { name: null, country: null, flag: null };
  // بنبعت اسم الدولة بالعربي بس — من غير علم، لأن الإيموجي بيتحول لحروف على أجهزة كتير
  return {
    name: c.displayName || null,
    country: c.geo ? c.geo.nameAr : null,
    countryCode: c.geo ? c.geo.code || null : null,
  };
}

function sendPeerInfo(c, other) {
  if (!c || !other) return;
  send(c, { t: 'peer', ...peerInfo(other) });
}

function openRoom(a, b) {
  const room = { id: 'r' + ++roomSeq, a, b, startedAt: Date.now(), log: [] };
  room.aHash = hashIp(a.ip);
  room.bHash = hashIp(b.ip);
  rooms.set(room.id, room);
  db.saveRoom(room);

  for (const [me, other] of [
    [a, b],
    [b, a],
  ]) {
    me.state = 'chat';
    me.room = room;
    me.queuedAt = 0;
    me.lastPartner = other.id;
    me.lastPartnerAt = Date.now();
    me.warnings = 0;
    send(me, { t: 'matched', room: room.id, partner: shortId(other.id) });
    sendPeerInfo(me, other);
  }
  for (const c of [a, b]) {
    send(c, {
      t: 'sys',
      text: 'اتوصلت بشخص جديد. خليك محترم، ولو مش مرتاح اضغط «شخص جديد» أو «إبلاغ».', key: 'matched',
    });
  }
  indexRoom(room);
  console.log(`[pair] ${room.id} ${a.id} <-> ${b.id} (online ${clients.size})`);
}

function newPrivateCode() {
  let code;
  do {
    code = crypto.randomBytes(3).toString('hex');
  } while (privateRooms.has(code));
  return code;
}

// غرفة خاصة: لينك واحد، شخصين بالكتير، من غير طابور
function createPrivateRoom(c) {
  if (c.state === 'chat' && c.room) return send(c, { t: 'error', text: 'إنت في محادثة بالفعل.', key: 'privateBusy' });
  if (privateRooms.size >= LIMITS.maxPrivateRooms) {
    return send(c, { t: 'error', text: 'الغرف كتير دلوقتي، جرّب تاني بعد شوية.', key: 'roomsBusy' });
  }
  if (c.state === 'queued') queue = queue.filter((x) => x !== c);
  const code = newPrivateCode();
  const room = {
    id: 'p' + ++roomSeq,
    private: true,
    code,
    a: c,
    b: null,
    startedAt: Date.now(),
    log: [],
    emptySince: 0,
  };
  room.aHash = hashIp(c.ip);
  rooms.set(room.id, room);
  privateRooms.set(code, room);
  db.saveRoom(room);
  c.room = room;
  c.state = 'chat';
  c.queuedAt = 0;
  send(c, { t: 'private-created', code, link: '/?r=' + code });
  console.log(`[private] ${room.id} code=${code}`);
}

function joinPrivateRoom(c, rawCode) {
  const code = String(rawCode || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 16);
  const room = privateRooms.get(code);
  if (!room) return send(c, { t: 'private-gone' });
  if (room.a === c || room.b === c) {
    c.room = room;
    c.state = 'chat';
    return send(c, { t: 'private-joined', code: room.code, room: room.id });
  }
  if (room.a && room.b) return send(c, { t: 'private-full' });
  if (c.state === 'queued') queue = queue.filter((x) => x !== c);
  if (!room.a) room.a = c;
  else room.b = c;
  if (!room.aHash) room.aHash = hashIp(c.ip);
  else if (!room.bHash) room.bHash = hashIp(c.ip);
  room.emptySince = 0;
  c.room = room;
  c.state = 'chat';
  c.queuedAt = 0;
  for (const p of [room.a, room.b]) {
    if (!p) continue;
    p.room = room;
    p.state = 'chat';
    send(p, { t: 'private-joined', code: room.code, room: room.id });
    sendPeerInfo(p, p === room.a ? room.b : room.a);
  }
  for (const p of [room.a, room.b]) {
    if (p) send(p, { t: 'sys', text: 'اتوصلت بشخص جديد. خليك محترم، ولو مش مرتاح اضغط «شخص جديد» أو «إبلاغ».', key: 'matched' });
  }
  indexRoom(room);
  console.log(`[private] join ${room.id} code=${code}`);
}

function leavePrivateRoom(c) {
  const room = c.room;
  if (!room || !room.private) return null;
  const other = room.a === c ? room.b : room.a;
  if (room.a === c) room.a = null;
  else if (room.b === c) room.b = null;
  c.room = null;
  c.state = 'idle';
  if (other && !other.conn.closed) {
    send(other, { t: 'partner_left', text: 'الطرف التاني خرج من الغرفة.', key: 'partnerLeft', requeued: false });
    other.room = room;
  }
  if (!room.a && !room.b) {
    room.emptySince = Date.now();
    rooms.delete(room.id);
    clearRoomIndex(room);
    db.endRoom(room);
  }
  return { room, other };
}

function closePrivateRoom(room, text) {
  for (const p of [room.a, room.b]) {
    if (!p) continue;
    if (!p.conn.closed) send(p, { t: 'ended', text: text || 'الغرفة اتقفلت.' });
    p.room = null;
    p.state = 'idle';
  }
  room.a = null;
  room.b = null;
  room.emptySince = Date.now();
  rooms.delete(room.id);
  privateRooms.delete(room.code);
  clearRoomIndex(room);
  db.endRoom(room);
}

function leaveRoom(c) {
  const room = c.room;
  if (!room) return null;
  if (room.private) return leavePrivateRoom(c);
  const other = room.a === c ? room.b : room.a;
  rooms.delete(room.id);
  clearRoomIndex(room);
  db.endRoom(room);
  room.a.room = null;
  room.b.room = null;
  room.a.state = 'idle';
  room.b.state = 'idle';
  return { room, other };
}

function requeue(c, { front = false, again = true } = {}) {
  if (!c || c.conn.closed) return;
  c.state = 'queued';
  c.queuedAt = Date.now();
  c.room = null;
  if (front) queue.unshift(c);
  else queue.push(c);
  send(c, { t: 'queued', again });
  tryPair();
}

function join(c) {
  if (!c || c.conn.closed) return;
  if (c.state === 'queued') return send(c, { t: 'queued', again: false });
  if (c.state === 'chat') return;
  c.state = 'queued';
  c.queuedAt = Date.now();
  queue.push(c);
  send(c, { t: 'queued', again: false });
  tryPair();
}

function handleNext(c) {
  if (c.room && c.room.private) return handleLeave(c);
  const res = leaveRoom(c);
  if (!res) return send(c, { t: 'error', text: 'إنت مش في محادثة.', key: 'notInChat' });
  const { other } = res;
  if (other) {
    send(other, { t: 'partner_left', text: 'الشخص التاني طلب شخص جديد.', key: 'partnerNext', requeued: true });
    requeue(other, { front: true });
  }
  requeue(c, { front: false });
}

function handleLeave(c) {
  if (c.state === 'queued') queue = queue.filter((x) => x !== c);
  const res = leaveRoom(c);
  if (res && res.room && res.room.private) {
    // في الغرفة الخاصة الخروج معناه إن الغرفة اتقفلت على الطرف التاني
    if (res.other && !res.other.conn.closed) {
      res.other.room = null;
      res.other.state = 'idle';
      send(res.other, { t: 'ended', text: 'الطرف التاني خرج، الغرفة اتقفلت. تقدر تعمل غرفة جديدة أو تبدأ شات عشوائي.', key: 'partnerClosed' });
    }
    privateRooms.delete(res.room.code);
    c.state = 'idle';
    send(c, { t: 'idle' });
    return;
  }
  if (res && res.other) {
    send(res.other, { t: 'partner_left', text: 'الشخص التاني خرج من المحادثة.', key: 'partnerLeft', requeued: true });
    requeue(res.other, { front: true });
  }
  c.state = 'idle';
  send(c, { t: 'idle' });
}

function resumeSession(c, oldId) {
  const entry = resumeIndex.get(String(oldId || ''));
  if (!entry || !rooms.has(entry.room.id)) return send(c, { t: 'resume-failed' });
  const room = entry.room;
  const side = entry.side;
  const old = room[side];
  if (old && old !== c) {
    old.room = null;
    old.state = 'idle';
    try {
      old.conn.close(1001, 'resumed');
    } catch {}
  }
  room[side] = c;
  c.room = room;
  c.state = 'chat';
  if (old && old.displayName) c.displayName = old.displayName;
  if (old && old.geo) c.geo = old.geo;
  resumeIndex.delete(String(oldId));
  resumeIndex.set(c.id, { room, side, at: Date.now() });
  if (side === 'a') room.aHash = room.aHash || hashIp(c.ip);
  else room.bHash = room.bHash || hashIp(c.ip);
  const other = side === 'a' ? room.b : room.a;
  send(c, { t: 'resumed', room: room.id });
  if (other && !other.conn.closed) {
    send(other, { t: 'sys', text: 'الاتصال رجع تاني، كمّلوا.', key: 'resumed' });
    sendPeerInfo(other, c);
  }
  sendPeerInfo(c, other);
  console.log(`[resume] ${room.id} side=${side}`);
}

function handleDisconnect(c) {
  const roomNow = c.room;
  if (roomNow && !roomNow.private) {
    // بندّي فرصة للرجوع قبل ما نبلّغ الطرف التاني أو نقفل الغرفة
    const side = roomNow.a === c ? 'a' : 'b';
    const entry = { room: roomNow, side, name: c.displayName, geo: c.geo };
    entry.timer = setTimeout(() => {
      const other = side === 'a' ? roomNow.b : roomNow.a;
      if (roomNow[side] !== c) return;
      roomNow[side] = null;
      if (other && !other.conn.closed) {
        send(other, { t: 'partner_left', text: 'الشخص التاني قفل الصفحة.', key: 'partnerLeft', requeued: true });
        requeue(other, { front: true });
      }
      rooms.delete(roomNow.id);
      clearRoomIndex(roomNow);
      db.endRoom(roomNow);
    }, LIMITS.resumeGraceMs);
    entry.timer.unref?.();
    return;
  }
  if (c.state === 'queued') {
    queue = queue.filter((x) => x !== c);
    return;
  }
  const res = leaveRoom(c);
  if (res && res.room && res.room.private) {
    if (res.other && !res.other.conn.closed) {
      res.other.room = null;
      res.other.state = 'idle';
      send(res.other, {
        t: 'ended',
        text: 'الطرف التاني قفل الصفحة، الغرفة اتقفلت. تقدر تعمل غرفة جديدة أو تبدأ شات عشوائي.', key: 'partnerClosed',
      });
    }
    privateRooms.delete(res.room.code);
    return;
  }
  if (res && res.other && !res.other.conn.closed) {
    send(res.other, { t: 'partner_left', text: 'الشخص التاني قفل الصفحة.', key: 'partnerLeft', requeued: true });
    requeue(res.other, { front: true });
  }
}

// ---------------------------------------------------------------------------
// الإبلاغ
// ---------------------------------------------------------------------------
function writeReport(entry) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.appendFileSync(REPORTS_FILE, JSON.stringify(entry) + '\n');
  } catch (err) {
    console.error('[report] مش قادر أكتب الملف:', err.message);
  }
}

function handleReport(c, reason) {
  const room = c.room;
  if (!room) return send(c, { t: 'error', text: 'إنت مش في محادثة.', key: 'notInChat' });
  const other = room.a === c ? room.b : room.a;
  const reasonText = String(reason == null ? '' : reason).slice(0, 160).replace(/\s+/g, ' ').trim();

  const entry = {
    ts: new Date().toISOString(),
    room: room.id,
    durationSec: Math.round((Date.now() - room.startedAt) / 1000),
    reason: reasonText || 'بدون سبب',
    reporter: { id: c.id, ipHash: hashIp(c.ip) },
    reported: other ? { id: other.id, ipHash: hashIp(other.ip) } : null,
    messages: room.log.slice(-20),
  };
  writeReport(entry);

  reports.unshift({
    id: `${room.id}-${Date.parse(entry.ts)}`,
    ts: Date.parse(entry.ts),
    room: room.id,
    reason: entry.reason,
    handled: false,
    durationSec: entry.durationSec,
    reporter: entry.reporter,
    reported: entry.reported,
    messages: entry.messages,
    reporterIp: c.ip,
    reportedIp: other ? other.ip : null,
  });
  if (reports.length > 200) reports.pop();
  db.saveReport(reports[0]);
  markRoomReported(room.id);
  console.log(`[report] ${room.id} reason="${reasonText}"`);

  const wasPrivate = Boolean(room.private);
  leaveRoom(c);
  if (wasPrivate) {
    privateRooms.delete(room.code);
    rooms.delete(room.id);
    if (room.a) { room.a.room = null; room.a.state = 'idle'; }
    if (room.b) { room.b.room = null; room.b.state = 'idle'; }
    db.endRoom(room);
  }

  if (other && !other.conn.closed) {
    other.reports++;
    send(other, { t: 'ended', text: 'تم إنهاء المحادثة بسبب إبلاغ.', key: 'reportedEnd' });
    if (other.reports >= LIMITS.reportsBeforeBlock) {
      blockedIps.set(other.ip, Date.now() + LIMITS.blockMs);
      db.block(other.ip, Date.now() + LIMITS.blockMs);
      setTimeout(() => other.conn.close(1008, 'reported'), 400);
    }
  }
  send(c, { t: 'reported' });
}

// ---------------------------------------------------------------------------
// استقبال الرسايل من المتصفح
// ---------------------------------------------------------------------------
function onPayload(c, payload) {
  if (!payload || typeof payload !== 'object') return;
  const type = String(payload.t || '');

  if (type === 'name') {
    c.displayName = cleanDisplayName(payload.name);
    return send(c, { t: 'name', name: c.displayName });
  }

  if (type === 'resume') return resumeSession(c, payload.id);

  if (type === 'join') return join(c);

  if (type === 'private-create') return createPrivateRoom(c);

  if (type === 'private-join') return joinPrivateRoom(c, payload.code);

  if (type === 'next') return handleNext(c);

  if (type === 'leave') return handleLeave(c);

  if (type === 'report') return handleReport(c, payload.reason);

  if (type === 'typing') {
    if (c.state !== 'chat' || !c.room) return;
    const now = Date.now();
    if (now - c.lastTyping < 1200) return;
    c.lastTyping = now;
    const other = c.room.a === c ? c.room.b : c.room.a;
    send(other, { t: 'typing' });
    return;
  }

  if (type === 'msg') {
    if (Date.now() < c.mutedUntil) {
      const left = Math.ceil((c.mutedUntil - Date.now()) / 1000);
      return send(c, { t: 'muted', text: `ممنوع تبعت لمدة ${left} ثانية، اهدى شوية.`, key: 'muted', n: left });
    }
    if (!takeToken(c)) {
      c.warnings++;
      if (c.warnings === 1) {
        return send(c, { t: 'sys', text: 'على راحتك شوية، إنت بتبعت بسرعة.', key: 'slow' });
      }
      if (c.warnings === 2) {
        c.mutedUntil = Date.now() + 10000;
        return send(c, { t: 'muted', text: 'ممنوع تبعت لمدة 10 ثواني، اهدى شوية.', key: 'muted', n: 10 });
      }
      const room = c.room;
      if (room) {
        const other = room.a === c ? room.b : room.a;
        leaveRoom(c);
        if (other) {
          send(other, { t: 'partner_left', text: 'الشخص التاني اتقفل بسبب سرعة الرسايل.', key: 'partnerLeft', requeued: true });
          requeue(other, { front: true });
        }
      }
      c.state = 'idle';
      send(c, { t: 'ended', text: 'اتقفل الاتصال بسبب سرعة الرسايل. جرّب تاني بعد شوية.', key: 'slowKick' });
      setTimeout(() => c.conn.close(1008, 'flood'), 500);
      return;
    }

    if (c.state !== 'chat' || !c.room) return send(c, { t: 'error', text: 'إنت مش في محادثة.', key: 'notInChat' });

    const raw = String(payload.text == null ? '' : payload.text);
    if (raw.length > 2000) return;
    const { text, flags } = clean(raw, { profanity: filterOn });
    if (!text) return;

    const room = c.room;
    const other = room.a === c ? room.b : room.a;
    const msg = { ts: Date.now(), id: 'm' + ++msgSeq, text: text.slice(0, LIMITS.msgMaxLen) };
    c.msgs++;

    room.log.push({ from: c.id, text: msg.text, ts: msg.ts });
    rollDay();
    stats.messages++;
    db.addMessage({ roomId: room.id, ts: msg.ts, fromHash: hashIp(c.ip), text: msg.text });
    db.bumpMessages();
    noteActivity(room, c, msg.text);
    if (room.log.length > 20) room.log.shift();

    send(c, { t: 'msg', ...msg, mine: true, filtered: flags.profanity + flags.links + flags.phones > 0, flags });
    send(other, { t: 'msg', ...msg, mine: false });
    return;
  }
}

// ---------------------------------------------------------------------------
// API لوحة التحكم
// ---------------------------------------------------------------------------
function blockIp(ip, ms) {
  blockedIps.set(ip, Date.now() + ms);
  db.block(ip, Date.now() + ms);
  // نقفل أي اتصال شغال من العنوان ده على طول
  for (const c of clients) {
    if (c.ip === ip) {
      try {
        c.conn.close(1008, 'blocked');
      } catch {}
    }
  }
}

function unblockIp(ip) {
  blockedIps.delete(ip);
  db.unblock(ip);
}

function closeRoomById(id) {
  const room = rooms.get(id);
  if (!room) return { error: 'المحادثة دي مش موجودة (يمكن اتقفلت).' };
  for (const c of [room.a, room.b]) {
    send(c, { t: 'ended', text: 'المحادثة اتقفلت من الإدارة.', key: 'adminClosed' });
    c.room = null;
    c.state = 'idle';
  }
  rooms.delete(room.id);
  db.endRoom(room);
  console.log(`[admin] closed room ${room.id}`);
  return { ok: true };
}

function clearQueue() {
  const waiting = queue.filter(isQueued);
  queue = [];
  for (const c of waiting) {
    c.state = 'idle';
    send(c, { t: 'ended', text: 'تم مسح الطابور، جرّب تبدأ من جديد.', key: 'queueCleared' });
  }
  console.log(`[admin] cleared queue (${waiting.length})`);
  return { ok: true, cleared: waiting.length };
}

const adminApi = {
  getState() {
    rollDay();
    const now = Date.now();
    return {
      now,
      online: clients.size,
      queue: queue.filter(isQueued).length,
      rooms: rooms.size,
      messagesToday: stats.messages,
      visitorsToday: stats.visitors.size,
      filterOn,
      blocked: [...blockedIps.entries()]
        .filter(([, until]) => until > now)
        .map(([ip, until]) => ({ ip, until })),
      roomList: [...rooms.values()].map((r) => ({
        id: r.id,
        a: shortId(r.a.id),
        b: shortId(r.b.id),
        startedAt: r.startedAt,
        msgs: r.log.length,
      })),
      reports: reports.slice(0, 50).map((r) => ({
        id: r.id,
        ts: r.ts,
        room: r.room,
        reason: r.reason,
        handled: r.handled,
        durationSec: r.durationSec,
        reporter: r.reporter,
        reported: r.reported,
        messages: r.messages,
        canBlock: Boolean(r.reportedIp || r.reporterIp),
      })),
      activity: activity.slice(0, 40),
    };
  },

  action(name, body) {
    if (name === 'block') {
      const ip = String(body.ip || '').trim();
      if (!/^[0-9a-fA-F:.]{3,45}$/.test(ip)) return { error: 'اكتب IP صحيح.' };
      blockIp(ip, Number(body.minutes || 1440) * 60 * 1000);
      return { ok: true };
    }
    if (name === 'unblock') {
      unblockIp(String(body.ip || '').trim());
      return { ok: true };
    }
    if (name === 'blockReport') {
      const r = reports.find((x) => x.id === String(body.id || ''));
      if (!r) return { error: 'البلاغ مش موجود.' };
      const ip = body.side === 'reporter' ? r.reporterIp : r.reportedIp;
      if (!ip) return { error: 'مش متاح نحظر من البلاغ ده بعد إعادة تشغيل السيرفر.' };
      blockIp(ip, Number(body.minutes || 1440) * 60 * 1000);
      return { ok: true, blocked: ip };
    }
    if (name === 'closeRoom') return closeRoomById(String(body.id || ''));
    if (name === 'clearQueue') return clearQueue();
    if (name === 'filter') {
      filterOn = Boolean(body.on);
      return { ok: true, filterOn };
    }
    if (name === 'reportHandled') {
      const r = reports.find((x) => x.id === String(body.id || ''));
      if (!r) return { error: 'البلاغ مش موجود.' };
      r.handled = Boolean(body.handled);
      if (r.handled) handledReports.add(r.id);
      else handledReports.delete(r.id);
      saveHandled();
      db.setHandled(r.id, r.handled);
      return { ok: true };
    }
    return { error: 'إجراء غير معروف.' };
  },
};

const admin = createAdmin({ publicDir: PUBLIC_DIR, api: adminApi });
loadReports();

// ---------------------------------------------------------------------------
// HTTP: ملفات السايت
// ---------------------------------------------------------------------------
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml; charset=utf-8',
};

function serveStatic(req, res) {
  let pathname = decodeURIComponent((req.url || '/').split('?')[0]);
  if (pathname === '/') pathname = '/index.html';
  if (pathname === '/privacy' || pathname === '/privacy/') pathname = '/privacy.html';
  if (pathname === '/terms' || pathname === '/terms/') pathname = '/terms.html';
  const filePath = path.join(PUBLIC_DIR, path.normalize(pathname).replace(/^(\.\.[/\\])+/, ''));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403).end('forbidden');
    return;
  }
  fs.readFile(filePath, (err, buf) => {
    if (err) {
      res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
      res.end('<meta charset="utf-8"><h1>الصفحة مش موجودة</h1>');
      return;
    }
    res.writeHead(200, {
      'content-type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'cache-control': 'no-cache',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'same-origin',
      'content-security-policy':
        "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self' ws: wss:; base-uri 'none'; form-action 'none'",
    });
    res.end(buf);
  });
}

const server = http.createServer((req, res) => {
  const url = (req.url || '/').split('?')[0];
  if (url === '/healthz') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, online: onlineCount(), rooms: rooms.size, queue: queue.length }));
    return;
  }
  if (url === '/admin' || url === '/admin/' || url === '/admin/login' || url.startsWith('/api/admin/')) {
    admin.handle(req, res);
    return;
  }
  if (url === '/api/live' || url === '/api/say') {
    // الصفحة ممكن تكون على استضافة تانية، فبنسمح بالطلبات من أي أصل
    res.setHeader('access-control-allow-origin', '*');
    res.setHeader('access-control-allow-headers', 'content-type');
    res.setHeader('access-control-allow-methods', 'GET, POST, OPTIONS');
    if (req.method === 'OPTIONS') {
      res.writeHead(204).end();
      return;
    }
  }
  if (url === '/api/live') {
    handleSse(req, res);
    return;
  }
  if (url === '/api/say') {
    handleSay(req, res);
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405).end('method not allowed');
    return;
  }
  serveStatic(req, res);
});

function handleConnection(conn, req) {
  const ip = ipOf(req);
  if (!allowConnection(ip)) {
    conn.send({ t: 'error', text: 'في محاولات كتير من الشبكة دي. جرّب تاني بعد شوية.', key: 'tooMany' });
    conn.close(1008, 'limit');
    return;
  }

  const c = makeClient(conn, ip);
  clients.add(c);
  rollDay();
  stats.visitors.add(hashIp(ip));
  db.addVisitor(hashIp(ip));
  console.log(`[open] ${c.id} ip=${hashIp(ip)} online=${clients.size}`);
  send(c, { t: 'hello', id: c.id, online: onlineCount() });
  lookupCountry(ip).then((geo) => {
    c.geo = geo;
    const room = c.room;
    if (room && !c.conn.closed) {
      const other = room.a === c ? room.b : room.a;
      if (other && !other.conn.closed) sendPeerInfo(other, c);
      sendPeerInfo(c, other);
    }
  });
  broadcastOnline();

  conn.on('message', (raw) => {
    let payload;
    try {
      payload = JSON.parse(raw);
    } catch {
      return;
    }
    try {
      onPayload(c, payload);
    } catch (err) {
      console.error('[payload] error:', err && err.stack);
    }
  });

  conn.on('close', () => {
    clients.delete(c);
    handleDisconnect(c);
    releaseConnection(ip);
    broadcastOnline();
    console.log(`[close] ${c.id} online=${clients.size}`);
  });
}

attach(server, (conn, req) => handleConnection(conn, req));

// ---------------------------------------------------------------- النقل البديل
// بعض شبكات الموبايل بتقطع ترقية WebSocket، فبنديهم طريق تاني:
// استقبال بـ Server-Sent Events وإرسال بـ POST، وبنفس منطق الغرف والطابور.
const sseClients = new Map(); // sid -> { conn, res, lastSeen }

function sseConn(sid) {
  const conn = {
    closed: false,
    res: null,
    handlers: { message: [], close: [] },
    sid,
    send(obj) {
      if (conn.closed) return;
      if (!conn.res) return; // مفيش قناة مفتوحة دلوقتي، الرسالة بتضيع زي أي سوكيت مقفول
      try {
        conn.res.write('data: ' + JSON.stringify(obj) + '\n\n');
      } catch {
        conn.drop();
      }
    },
    close() {
      conn.drop();
    },
    drop() {
      if (conn.closed) return;
      conn.closed = true;
      const rec = sseClients.get(sid);
      if (rec) sseClients.delete(sid);
      if (conn.res) {
        try {
          conn.res.end();
        } catch {}
        conn.res = null;
      }
      for (const fn of conn.handlers.close) {
        try {
          fn();
        } catch {}
      }
    },
    on(evt, fn) {
      if (conn.handlers[evt]) conn.handlers[evt].push(fn);
    },
    emitMessage(raw) {
      for (const fn of conn.handlers.message) {
        try {
          fn(raw);
        } catch {}
      }
    },
  };
  return conn;
}

function handleSse(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const sid = String(url.searchParams.get('sid') || '').slice(0, 64);
  if (!sid) {
    res.writeHead(400, { 'content-type': 'text/plain' }).end('missing sid');
    return;
  }
  res.writeHead(200, {
    'content-type': 'text/event-stream; charset=utf-8',
    'cache-control': 'no-cache, no-transform',
    connection: 'keep-alive',
    'x-accel-buffering': 'no',
  });
  res.write(': ok\n\n');

  const existing = sseClients.get(sid);
  if (existing && !existing.conn.closed) {
    // نفس الجلسة رجعت: بنعيد توصيل القناة من غير ما نعمل عميل جديد
    existing.res = res;
    existing.lastSeen = Date.now();
    return;
  }

  const conn = sseConn(sid);
  conn.res = res;
  sseClients.set(sid, { conn, res, lastSeen: Date.now() });
  req.on('close', () => {
    const rec = sseClients.get(sid);
    if (rec && rec.conn === conn) {
      rec.res = null;
      rec.lastSeen = Date.now();
    }
  });
  handleConnection(conn, req);
}

function handleSay(req, res) {
  if (req.method !== 'POST') {
    res.writeHead(405, { 'content-type': 'text/plain' }).end('method not allowed');
    return;
  }
  const url = new URL(req.url, 'http://localhost');
  const sid = String(url.searchParams.get('sid') || '').slice(0, 64);
  const rec = sseClients.get(sid);
  let body = '';
  req.on('data', (chunk) => {
    body += chunk;
    if (body.length > 8192) req.destroy();
  });
  req.on('end', () => {
    res.writeHead(200, { 'content-type': 'application/json' }).end('{"ok":true}');
    if (!rec || rec.conn.closed) return;
    rec.lastSeen = Date.now();
    rec.conn.emitMessage(body);
  });
}

// نبضة كل ١٥ ثانية عشان الوسط ميقفلش القناة، وتنضيف الجلسات اللي صاحبها مشي
setInterval(() => {
  const now = Date.now();
  for (const [sid, rec] of sseClients) {
    if (!rec.res) {
      if (now - rec.lastSeen > 25000) rec.conn.drop();
      continue;
    }
    try {
      rec.res.write(': ping\n\n');
    } catch {
      rec.conn.drop();
    }
  }
}, 15000).unref?.();

setInterval(tryPair, 1500).unref?.();

// الغرفة الخاصة اللي فاضية بقالها فترة بيتقفل لينكها
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of privateRooms) {
    if (room.a || room.b) continue;
    if (room.emptySince && now - room.emptySince > LIMITS.privateRoomTtlMs) {
      privateRooms.delete(code);
      rooms.delete(room.id);
      console.log(`[private] expired ${room.id} code=${code}`);
    }
  }
}, 60 * 1000).unref?.();

// تنظيف الذاكرة من الـ IPs القديمة
setInterval(() => {
  const now = Date.now();
  for (const [ip, rec] of perIp) {
    rec.recent = rec.recent.filter((ts) => now - ts < 10 * 60 * 1000);
    if (rec.open === 0 && rec.recent.length === 0) perIp.delete(ip);
  }
  for (const [ip, until] of blockedIps) if (until < now) blockedIps.delete(ip);
}, 60 * 1000).unref?.();

function applyDbState(state) {
  if (!state) return;
  const now = Date.now();
  for (const b of state.blocks) if (b.until > now) blockedIps.set(b.ip, b.until);
  stats.messages = state.messagesToday || 0;
  for (const h of state.visitors) stats.visitors.add(h);
  if (state.reports.length) {
    reports.length = 0;
    for (const r of state.reports) reports.push(r);
  }
  if (state.activity.length) {
    activity.length = 0;
    for (const a of state.activity) {
      activity.push({ id: 'a' + ++activitySeq, ts: a.ts, room: a.room, from: a.from, text: a.text, reported: a.reported });
    }
  }
  console.log(
    `[db] رجّعت ${state.reports.length} بلاغ، ${state.blocks.length} حظر، ${state.messagesToday} رسالة النهارده، ${state.visitors.length} زائر`
  );
}

async function boot() {
  const ok = await db.init();
  if (ok) {
    await db.sweep();
    applyDbState(await db.loadState());
    // تنضيف كل ساعة: الرسايل بتتشال بعد 24 ساعة، ونصوص البلاغات بعد 7 أيام
    setInterval(() => db.sweep(), 60 * 60 * 1000).unref?.();
  }
  server.listen(PORT, HOST, () => {
    console.log(`اتكلم شغال على http://localhost:${PORT}`);
  });
}

boot();

function shutdown() {
  console.log('بقطع الاتصالات وبقفل...');
  for (const c of clients) {
    try {
      c.conn.close(1001, 'server shutdown');
    } catch {}
  }
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref?.();
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
