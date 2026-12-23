// اختبار لوحة التحكم على مستوى الـ API
const BASE = 'http://127.0.0.1:3100';
const PASS = process.env.ADMIN_PASSWORD || 'localtest123';
let fails = 0;
const ok = (label, cond, extra) => {
  if (!cond) fails++;
  console.log((cond ? 'PASS ' : 'FAIL ') + label + (extra ? ' :: ' + extra : ''));
};

async function login(password, ip) {
  const res = await fetch(BASE + '/api/admin/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip || '198.51.100.1' },
    body: JSON.stringify({ password }),
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body, cookie: res.headers.get('set-cookie') };
}

async function main() {
  // 1) من غير جلسة
  const gate = await fetch(BASE + '/admin', { redirect: 'manual' });
  ok('صفحة /admin بتحوّل للدخول من غير جلسة', gate.status === 302 && (gate.headers.get('location') || '').includes('/admin/login'), String(gate.status));
  const stateNoAuth = await fetch(BASE + '/api/admin/state');
  ok('الـ API بيرفض من غير جلسة', stateNoAuth.status === 401, String(stateNoAuth.status));

  // 2) كلمة سر غلط + القفل
  let last;
  for (let i = 0; i < 5; i++) last = await login('wrong-' + i, '203.0.113.9');
  ok('٥ محاولات غلط بتقفل', last.status === 429, JSON.stringify(last.body));
  const locked = await login(PASS, '203.0.113.9');
  ok('القفل بيمنع حتى كلمة السر الصح من نفس العنوان', locked.status === 429, String(locked.status));

  // 3) دخول صح
  const good = await login(PASS, '198.51.100.1');
  ok('الدخول بكلمة السر الصح', good.status === 200 && Boolean(good.cookie), String(good.status));
  const cookie = (good.cookie || '').split(';')[0];
  ok('الكوكي HttpOnly', /HttpOnly/i.test(good.cookie || ''));
  ok('الكوكي SameSite=Strict', /SameSite=Strict/i.test(good.cookie || ''));

  const authed = (path, opts = {}) =>
    fetch(BASE + path, Object.assign({}, opts, { headers: Object.assign({ cookie, 'content-type': 'application/json' }, opts.headers) }));

  const page = await authed('/admin');
  ok('صفحة /admin بتفتح بجلسة', page.status === 200, String(page.status));
  const html = await page.text();
  ok('الصفحة فيها العناصر الأساسية', html.includes('sOnline') && html.includes('reports'));

  // 4) الحالة والأرقام
  const s1 = await (await authed('/api/admin/state')).json();
  ok('الحالة فيها الأرقام المطلوبة', ['online', 'queue', 'rooms', 'messagesToday', 'visitorsToday'].every((k) => typeof s1[k] === 'number'), JSON.stringify(s1).slice(0, 120));
  ok('الفلتر شغال افتراضياً', s1.filterOn === true);

  // 5) إجراءات
  const act = async (payload) => (await authed('/api/admin/action', { method: 'POST', body: JSON.stringify(payload) })).json();
  const off = await act({ action: 'filter', on: false });
  ok('قفل الفلتر', off.ok && off.filterOn === false, JSON.stringify(off));
  const s2 = await (await authed('/api/admin/state')).json();
  ok('الحالة بتعكس إن الفلتر مقفول', s2.filterOn === false);
  await act({ action: 'filter', on: true });

  const block = await act({ action: 'block', ip: '203.0.113.77', minutes: 30 });
  ok('حظر عنوان', block.ok === true, JSON.stringify(block));
  const s3 = await (await authed('/api/admin/state')).json();
  ok('العنوان ظاهر في المحظورين', (s3.blocked || []).some((b) => b.ip === '203.0.113.77'), JSON.stringify(s3.blocked));
  const unblock = await act({ action: 'unblock', ip: '203.0.113.77' });
  ok('رفع الحظر', unblock.ok === true);
  const s4 = await (await authed('/api/admin/state')).json();
  ok('العنوان اتشال', !(s4.blocked || []).some((b) => b.ip === '203.0.113.77'));

  const clear = await act({ action: 'clearQueue' });
  ok('مسح الطابور بيرجع نتيجة', clear.ok === true, JSON.stringify(clear));

  const badIp = await act({ action: 'block', ip: 'not an ip!' });
  ok('IP غلط بيترفض', Boolean(badIp.error), JSON.stringify(badIp));

  const unknown = await act({ action: 'whatever' });
  ok('إجراء غير معروف بيترفض', Boolean(unknown.error));

  // 6) CSRF: أصل مختلف
  const csrf = await fetch(BASE + '/api/admin/action', {
    method: 'POST',
    headers: { cookie, 'content-type': 'application/json', origin: 'https://evil.example' },
    body: JSON.stringify({ action: 'clearQueue' }),
  });
  ok('طلب من أصل تاني بيترفض', csrf.status === 403, String(csrf.status));

  // 7) خروج
  const out = await authed('/api/admin/logout', { method: 'POST' });
  ok('الخروج شغال', out.status === 200);
  const after = await authed('/api/admin/state');
  ok('بعد الخروج الجلسة اتلغت', after.status === 401, String(after.status));

  console.log('\n' + fails + ' failed');
  process.exit(fails ? 1 : 0);
}

main().catch((e) => {
  console.error('CRASH', e);
  process.exit(1);
});
