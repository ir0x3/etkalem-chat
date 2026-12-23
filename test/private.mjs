// اختبار الغرف الخاصة: لينك، شخصين بالكتير، رسايل، خروج، ولينك قديم
const BASE = process.env.BASE || 'ws://127.0.0.1:3100/ws';
class C {
  constructor(name) {
    this.name = name;
    this.msgs = [];
    this.closed = false;
    this.ws = new WebSocket(BASE);
    this.ready = new Promise((res, rej) => {
      this.ws.addEventListener('open', () => res());
      this.ws.addEventListener('error', () => rej(new Error('ws error ' + name)));
    });
    this.ws.addEventListener('message', (ev) => this.msgs.push(JSON.parse(ev.data)));
    this.ws.addEventListener('close', () => (this.closed = true));
  }
  send(o) { this.ws.send(JSON.stringify(o)); }
  async waitFor(pred, label, timeout = 6000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const hit = this.msgs.find(pred);
      if (hit) return hit;
      await new Promise((r) => setTimeout(r, 40));
    }
    throw new Error(`timeout ${this.name}: ${label}. got=${JSON.stringify(this.msgs.map((m) => m.t))}`);
  }
  close() { try { this.ws.close(); } catch {} }
}
let failures = 0;
const check = (c, label, extra) => {
  if (c) console.log('  PASS', label);
  else { failures++; console.log('  FAIL', label, extra ? JSON.stringify(extra) : ''); }
};

const a = new C('A');
await a.ready;
await a.waitFor((m) => m.t === 'hello', 'hello');
a.send({ t: 'private-create' });
const created = await a.waitFor((m) => m.t === 'private-created', 'created');
check(/^[a-z0-9]{6}$/.test(created.code), 'code ' + created.code);
check(created.link === '/?r=' + created.code, 'link ' + created.link);

// شخص تاني بيدخل باللينك
const b = new C('B');
await b.ready;
b.send({ t: 'private-join', code: created.code });
const joinedB = await b.waitFor((m) => m.t === 'private-joined', 'B joined');
const joinedA = await a.waitFor((m) => m.t === 'private-joined', 'A sees join');
check(!!joinedB && !!joinedA, 'both in the room');

// رسايل في الاتجاهين + الفلتر
a.send({ t: 'msg', text: 'أهلاً في الغرفة الخاصة' });
const toB = await b.waitFor((m) => m.t === 'msg', 'B gets msg');
check(toB.text === 'أهلاً في الغرفة الخاصة' && toB.mine === false, 'B got A text');
b.send({ t: 'msg', text: 'كلمني على http://x.example.com' });
const masked = await a.waitFor((m) => m.t === 'msg' && m.mine === false, 'A gets reply');
check(/•••/.test(masked.text) && !/http/.test(masked.text), 'link masked in private room');

// شخص تالت: الغرفة مليانة
const d = new C('D');
await d.ready;
d.send({ t: 'private-join', code: created.code });
const full = await d.waitFor((m) => m.t === 'private-full', 'room full');
check(!!full, 'third person told the room is full');
d.close();

// لينك مش موجود
const e = new C('E');
await e.ready;
e.send({ t: 'private-join', code: 'zzzzzz' });
const gone = await e.waitFor((m) => m.t === 'private-gone', 'room gone');
check(!!gone, 'unknown link gets a clear message');
e.close();

// خروج A: B لازم يتقاله إن الغرفة اتقفلت
a.send({ t: 'leave' });
const endedB = await b.waitFor((m) => m.t === 'ended', 'B told room closed');
check(/خرج/.test(endedB.text), 'B told plainly: ' + endedB.text);
const idleA = await a.waitFor((m) => m.t === 'idle', 'A idle');
check(!!idleA, 'A back home');

// اللينك القديم مابقاش شغال
const f = new C('F');
await f.ready;
f.send({ t: 'private-join', code: created.code });
const gone2 = await f.waitFor((m) => m.t === 'private-gone', 'old link dead');
check(!!gone2, 'old link stops working');

for (const x of [a, b, f]) x.close();
await new Promise((r) => setTimeout(r, 300));
console.log('\n' + (failures ? `فيه ${failures} اختبار فشل` : 'كل اختبارات الغرف الخاصة نجحت ✅'));
process.exit(failures ? 1 : 0);
