// فلتر السباب من اللوحة: بيقفل ويفتح فعلاً
const BASE = 'http://127.0.0.1:3100';
const WS = 'ws://127.0.0.1:3100/ws';
const PASS = process.env.ADMIN_PASSWORD || 'localtest123';
let fails = 0;
const ok = (l, c, e) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + l + (e ? ' :: ' + e : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class C {
  constructor() {
    this.msgs = [];
    this.ws = new WebSocket(WS);
    this.ready = new Promise((res) => this.ws.addEventListener('open', res));
    this.ws.addEventListener('message', (e) => this.msgs.push(JSON.parse(e.data)));
  }
  send(o) { this.ws.send(JSON.stringify(o)); }
  async waitFor(pred, label, t = 4000) {
    const s = Date.now();
    while (Date.now() - s < t) {
      const hit = this.msgs.find(pred);
      if (hit) return hit;
      await sleep(50);
    }
    throw new Error('timeout ' + label);
  }
  close() { try { this.ws.close(); } catch {} }
}

const login = await fetch(BASE + '/api/admin/login', {
  method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.7' },
  body: JSON.stringify({ password: PASS }),
});
ok('دخول اللوحة', login.status === 200);
const cookie = (login.headers.get('set-cookie') || '').split(';')[0];
const act = async (payload) => (await fetch(BASE + '/api/admin/action', {
  method: 'POST', headers: { cookie, 'content-type': 'application/json' }, body: JSON.stringify(payload),
})).json();

const a = new C(); const b = new C();
await a.ready; await b.ready;
a.send({ t: 'join' }); b.send({ t: 'join' });
await a.waitFor((m) => m.t === 'matched', 'pair');
await sleep(200);

a.send({ t: 'msg', text: 'انت كسمك' });
const masked = await b.waitFor((m) => m.t === 'msg', 'masked msg');
ok('الفلتر شغال: الكلام بيتنقح', masked.text.includes('*') && !masked.text.includes('كسمك'), masked.text);

await act({ action: 'filter', on: false });
a.send({ t: 'msg', text: 'انت كسمك' });
const raw = await b.waitFor((m) => m.t === 'msg' && !m.text.includes('*'), 'raw msg');
ok('بعد قفل الفلتر الكلام بيعدي زي ما هو', raw.text === 'انت كسمك', raw.text);

await act({ action: 'filter', on: true });
a.send({ t: 'msg', text: 'انت كسمك' });
const masked2 = await b.waitFor((m) => m.t === 'msg' && m.text.includes('*') && m.id !== masked.id, 'masked again');
ok('بعد ما رجعنا الفلتر بيشتغل تاني', masked2.text.includes('*'), masked2.text);

a.close(); b.close();
await sleep(200);
console.log('\n' + fails + ' failed');
process.exit(fails ? 1 : 0);
