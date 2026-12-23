'use strict';
// تخزين دائم على Postgres (Neon).
// لو DATABASE_URL مش متظبط، الموقع بيشتغل عادي بالرام زي الأول من غير ما يقع.

const { Pool } = require('pg');

const url = process.env.DATABASE_URL || '';
const enabled = Boolean(url);

let pool = null;
let ready = false;

const BOOT = Date.now().toString(36);

function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function dayISO(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function roomKey(id) {
  return `${BOOT}:${id}`;
}

const SCHEMA = `
create table if not exists rooms (
  key text primary key,
  id text not null,
  started_at timestamptz not null,
  ended_at timestamptz,
  a_hash text,
  b_hash text,
  msgs int not null default 0
);
create table if not exists messages (
  seq bigserial primary key,
  room_key text not null,
  room_id text not null,
  ts timestamptz not null,
  from_hash text,
  body text not null,
  reported boolean not null default false
);
create index if not exists messages_ts_idx on messages (ts desc);
create table if not exists reports (
  id text primary key,
  ts timestamptz not null,
  room_id text,
  reason text,
  handled boolean not null default false,
  duration_sec int,
  reporter_id text,
  reporter_hash text,
  reporter_ip text,
  reported_id text,
  reported_hash text,
  reported_ip text,
  messages jsonb not null default '[]'::jsonb
);
create index if not exists reports_ts_idx on reports (ts desc);
create table if not exists blocks (
  ip text primary key,
  until timestamptz not null
);
create table if not exists counters (
  day date primary key,
  messages int not null default 0
);
create table if not exists visitors (
  day date not null,
  ip_hash text not null,
  primary key (day, ip_hash)
);
`;

// كل الكتابة بتحصل في الخلفية: أي مشكلة في الداتابيز مش هتوقف الشات
function run(sql, params) {
  if (!enabled || !pool) return Promise.resolve(null);
  return pool.query(sql, params).catch((err) => {
    console.error('[db]', err.message);
    return null;
  });
}

async function init() {
  if (!enabled) {
    console.log('[db] مفيش DATABASE_URL — شغال بالرام بس');
    return false;
  }
  try {
    pool = new Pool({
      connectionString: url,
      ssl: url.includes('sslmode=disable') ? false : { rejectUnauthorized: false },
      max: 4,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });
    pool.on('error', (err) => console.error('[db] pool', err.message));
    await pool.query(SCHEMA);
    ready = true;
    console.log('[db] اتوصلنا بـ Postgres');
    return true;
  } catch (err) {
    console.error('[db] فشل الاتصال:', err.message);
    pool = null;
    return false;
  }
}

function isReady() {
  return ready;
}

// ---------------------------------------------------------------------------
// الكتابة
// ---------------------------------------------------------------------------
function saveRoom(room) {
  return run(
    `insert into rooms (key, id, started_at, a_hash, b_hash)
     values ($1,$2,$3,$4,$5) on conflict (key) do nothing`,
    [roomKey(room.id), room.id, new Date(room.startedAt), room.aHash || null, room.bHash || null]
  );
}

function endRoom(room) {
  if (!room) return Promise.resolve(null);
  return run(`update rooms set ended_at = now(), msgs = $2 where key = $1`, [
    roomKey(room.id),
    (room.log || []).length,
  ]);
}

function addMessage({ roomId, ts, fromHash, text }) {
  return run(
    `insert into messages (room_key, room_id, ts, from_hash, body) values ($1,$2,$3,$4,$5)`,
    [roomKey(roomId), roomId, new Date(ts), fromHash || null, text]
  );
}

function bumpMessages() {
  return run(
    `insert into counters (day, messages) values ($1, 1)
     on conflict (day) do update set messages = counters.messages + 1`,
    [dayISO()]
  );
}

function addVisitor(ipHash) {
  return run(`insert into visitors (day, ip_hash) values ($1,$2) on conflict do nothing`, [
    dayISO(),
    ipHash,
  ]);
}

// تنضيف دوري: بنشيل المحتوى بعد مدة قصيرة وبنسيب الإحصاءات بس
const RETENTION = {
  messagesHours: Number(process.env.RETAIN_MESSAGES_HOURS || 24),
  reportBodiesDays: Number(process.env.RETAIN_REPORT_BODIES_DAYS || 7),
  roomsDays: Number(process.env.RETAIN_ROOMS_DAYS || 30),
  visitorsDays: Number(process.env.RETAIN_VISITORS_DAYS || 30),
};

async function sweep() {
  if (!ready) return null;
  try {
    const out = await Promise.all([
      pool.query(`delete from messages where ts < now() - ($1 || ' hours')::interval`, [
        String(RETENTION.messagesHours),
      ]),
      pool.query(
        `update reports set messages = '[]'::jsonb
         where ts < now() - ($1 || ' days')::interval and messages <> '[]'::jsonb`,
        [String(RETENTION.reportBodiesDays)]
      ),
      pool.query(`delete from reports where ts < now() - ($1 || ' days')::interval`, [
        String(RETENTION.reportBodiesDays),
      ]),
      pool.query(`delete from blocks where until < now()`),
      pool.query(`delete from visitors where day < current_date - $1::int`, [
        String(RETENTION.visitorsDays),
      ]),
      pool.query(`delete from rooms where started_at < now() - ($1 || ' days')::interval`, [
        String(RETENTION.roomsDays),
      ]),
    ]);
    const res = {
      messages: out[0].rowCount || 0,
      reportBodies: out[1].rowCount || 0,
      reports: out[2].rowCount || 0,
      blocks: out[3].rowCount || 0,
      visitors: out[4].rowCount || 0,
      rooms: out[5].rowCount || 0,
    };
    if (res.messages || res.reportBodies || res.reports || res.blocks || res.visitors || res.rooms) {
      console.log('[db] تنضيف:', JSON.stringify(res));
    }
    return res;
  } catch (err) {
    console.error('[db] فشل التنضيف:', err.message);
    return null;
  }
}

function saveReport(r) {
  return run(
    `insert into reports (id, ts, room_id, reason, handled, duration_sec, reporter_id, reporter_hash,
       reporter_ip, reported_id, reported_hash, reported_ip, messages)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
     on conflict (id) do nothing`,
    [
      r.id,
      new Date(r.ts),
      r.room,
      r.reason,
      Boolean(r.handled),
      r.durationSec || 0,
      r.reporter ? r.reporter.id : null,
      r.reporter ? r.reporter.ipHash : null,
      null,
      r.reported ? r.reported.id : null,
      r.reported ? r.reported.ipHash : null,
      null,
      JSON.stringify(r.messages || []),
    ]
  );
}

function setHandled(id, handled) {
  return run(`update reports set handled = $2 where id = $1`, [id, Boolean(handled)]);
}

function block(ip, until) {
  return run(
    `insert into blocks (ip, until) values ($1,$2)
     on conflict (ip) do update set until = excluded.until`,
    [ip, new Date(until)]
  );
}

function unblock(ip) {
  return run(`delete from blocks where ip = $1`, [ip]);
}

function markRoomReported(roomId) {
  return run(`update messages set reported = true where room_key = $1`, [roomKey(roomId)]);
}

// ---------------------------------------------------------------------------
// القراءة وقت التشغيل
// ---------------------------------------------------------------------------
async function loadState() {
  if (!ready) return null;
  try {
    const [blocks, today, visitors, reports, activity] = await Promise.all([
      pool.query(`select ip, extract(epoch from until) * 1000 as until from blocks where until > now()`),
      pool.query(`select messages from counters where day = $1`, [dayISO()]),
      pool.query(`select ip_hash from visitors where day = $1`, [dayISO()]),
      pool.query(`select * from reports order by ts desc limit 50`),
      pool.query(`select room_id, ts, from_hash, body, reported from messages order by seq desc limit 40`),
    ]);
    return {
      blocks: blocks.rows.map((r) => ({ ip: r.ip, until: Number(r.until) })),
      messagesToday: today.rows.length ? today.rows[0].messages : 0,
      visitors: visitors.rows.map((r) => r.ip_hash),
      reports: reports.rows.map((r) => ({
        id: r.id,
        ts: new Date(r.ts).getTime(),
        room: r.room_id,
        reason: r.reason,
        handled: r.handled,
        durationSec: r.duration_sec,
        reporter: r.reporter_id ? { id: r.reporter_id, ipHash: r.reporter_hash } : null,
        reported: r.reported_id ? { id: r.reported_id, ipHash: r.reported_hash } : null,
        messages: r.messages || [],
        reporterIp: r.reporter_ip,
        reportedIp: r.reported_ip,
      })),
      activity: activity.rows.map((r) => ({
        ts: new Date(r.ts).getTime(),
        room: r.room_id,
        from: (r.from_hash || '').slice(0, 6),
        text: r.body,
        reported: r.reported,
      })),
    };
  } catch (err) {
    console.error('[db] فشل تحميل الحالة:', err.message);
    return null;
  }
}

async function close() {
  if (pool) await pool.end().catch(() => {});
}

module.exports = {
  enabled,
  sweep,
  RETENTION,
  init,
  isReady,
  loadState,
  saveRoom,
  endRoom,
  addMessage,
  bumpMessages,
  addVisitor,
  saveReport,
  setHandled,
  block,
  unblock,
  markRoomReported,
  close,
  dayKey,
};
