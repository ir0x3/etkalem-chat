// اختبار السيرفر من غير متصفح: عميلين WebSocket بيتكلموا مع بعض
const BASE = process.env.BASE || 'ws://127.0.0.1:3100/ws';

class C {
  constructor(name) {
    this.name = name;
    this.msgs = [];
    this.ws = new WebSocket(BASE);
    this.ready = new Promise((res, rej) => {
      this.ws.addEventListener('open', () => res());
      this.ws.addEventListener('error', (e) => rej(new Error('ws error ' + name)));
    });
    this.ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      this.msgs.push(m);
    });
  }
  send(o) {
    this.ws.send(JSON.stringify(o));
  }
  async waitFor(pred, label, timeout = 4000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const hit = this.msgs.find(pred);
      if (hit) return hit;
      await new Promise((r) => setTimeout(r, 40));
    }
    throw new Error(`timeout ${this.name}: ${label}. got=${JSON.stringify(this.msgs.map((m) => m.t))}`);
  }
  close() {
    try { this.ws.close(); } catch {}
  }
}

const log = (...a) => console.log(...a);
let failures = 0;
function check(cond, label, extra) {
  if (cond) log('  PASS', label);
  else {
    failures++;
    log('  FAIL', label, extra ? JSON.stringify(extra) : '');
  }
}

async function main() {
  // 1) الاتصال والمطابقة
  log('\n[1] اتصال ومطابقة');
  const a = new C('A');
  const b = new C('B');
  await a.ready; await b.ready;
  const helloA = await a.waitFor((m) => m.t === 'hello', 'hello A');
  check(typeof helloA.id === 'string', 'A got id ' + helloA.id);
  a.send({ t: 'join' });
  b.send({ t: 'join' });
  const mA = await a.waitFor((m) => m.t === 'matched', 'A matched');
  const mB = await b.waitFor((m) => m.t === 'matched', 'B matched');
  check(mA.room === mB.room, 'same room ' + mA.room);
  const sysA = await a.waitFor((m) => m.t === 'sys', 'A sys');
  check(/اتوصلت/.test(sysA.text), 'welcome sys msg');

  // 2) رسايل في الاتجاهين
  log('\n[2] رسايل في الاتجاهين');
  a.send({ t: 'msg', text: 'أهلاً! إزاي حالك؟' });
  const toB = await b.waitFor((m) => m.t === 'msg', 'B receives');
  check(toB.text === 'أهلاً! إزاي حالك؟' && toB.mine === false, 'B got A text', toB);
  const echoA = await a.waitFor((m) => m.t === 'msg', 'A echo');
  check(echoA.mine === true, 'A got own echo');

  b.send({ t: 'msg', text: 'تمام الحمد لله، إنت عامل إيه؟' });
  const toA = await a.waitFor((m) => m.t === 'msg' && m.mine === false, 'A receives reply');
  check(toA.text === 'تمام الحمد لله، إنت عامل إيه؟', 'A got B text', toA);

  // 3) الفلتر
  log('\n[3] فلتر الكلام واللينكات');
  a.send({ t: 'msg', text: 'انت كسمك ابن كس' });
  const bad = await b.waitFor((m) => m.t === 'msg' && m.text.includes('*'), 'masked msg');
  check(!/كسم|كس\b/.test(bad.text), 'profanity masked -> ' + bad.text);
  const badEcho = await a.waitFor((m) => m.t === 'msg' && m.mine === true && m.text.includes('*'), 'sender echo masked');
  check(badEcho.filtered === true, 'sender told the message was filtered');

  a.send({ t: 'msg', text: 'كلمني على http://spam.example.com أو 01012345678' });
  const link = await b.waitFor((m) => m.t === 'msg' && m.text.includes('•••'), 'link masked');
  check(!/http|0101234/.test(link.text), 'link+phone masked -> ' + link.text);

  // 4) حدود السرعة
  log('\n[4] حدود السرعة');
  for (let i = 0; i < 14; i++) a.send({ t: 'msg', text: 'رسالة رقم ' + i });
  const warn = await a.waitFor((m) => m.t === 'sys' && /على راحتك/.test(m.text), 'flood warning', 3000);
  check(!!warn, 'flood warning shown');
  const muted = await a.waitFor((m) => m.t === 'muted', 'muted', 4000);
  check(!!muted, 'muted after more flooding: ' + muted.text);

  // 5) تخطي + دخول واحد جديد
  log('\n[5] تخطي ومكان في الطابور');
  const c = new C('C');
  await c.ready;
  c.send({ t: 'join' });
  await c.waitFor((m) => m.t === 'queued', 'C queued');
  // b لسه في محادثة مع a: b يعمل next
  b.send({ t: 'next' });
  const aLeft = await a.waitFor((m) => m.t === 'partner_left', 'A told partner left');
  check(/شخص جديد/.test(aLeft.text), 'A notified: ' + aLeft.text);
  const cMatched = await c.waitFor((m) => m.t === 'matched', 'C matched with A');
  check(!!cMatched, 'waiting C took the place');
  const bQueued = await b.waitFor((m) => m.t === 'queued' && m.again === true, 'B requeued');
  check(!!bQueued, 'B back in queue');

  // 6) إبلاغ
  log('\n[6] إبلاغ');
  const d = new C('D');
  const e = new C('E');
  await d.ready; await e.ready;
  // نشيل b من الطابور الأول عشان d و e يتطابقوا مع بعض
  b.send({ t: 'leave' });
  await b.waitFor((m) => m.t === 'idle', 'B idle');
  d.send({ t: 'join' });
  e.send({ t: 'join' });
  await d.waitFor((m) => m.t === 'matched', 'D matched', 5000);
  await e.waitFor((m) => m.t === 'matched', 'E matched', 5000);
  d.send({ t: 'msg', text: 'رسالة قبل الإبلاغ' });
  await e.waitFor((m) => m.t === 'msg', 'E got msg');
  e.send({ t: 'report', reason: 'تحرش أو تهديد' });
  const rep = await e.waitFor((m) => m.t === 'reported', 'reporter confirmed');
  check(!!rep, 'reporter got reported ack');
  const endedD = await d.waitFor((m) => m.t === 'ended', 'reported side ended');
  check(/إبلاغ/.test(endedD.text), 'reported user told why: ' + endedD.text);

  // 7) خروج من المحادثة
  log('\n[7] خروج');
  a.send({ t: 'leave' });
  const idle = await a.waitFor((m) => m.t === 'idle', 'A idle');
  check(!!idle, 'A back to home state');
  const cLeft = await c.waitFor((m) => m.t === 'partner_left', 'C told partner left');
  check(/خرج/.test(cLeft.text), 'C notified: ' + cLeft.text);

  for (const x of [a, b, c, d, e]) x.close();
  await new Promise((r) => setTimeout(r, 300));
  log('\n' + (failures ? `فيه ${failures} اختبار فشل` : 'كل الاختبارات نجحت ✅'));
  process.exit(failures ? 1 : 0);
}

main().catch((err) => {
  console.error('CRASH', err.message);
  process.exit(1);
});
