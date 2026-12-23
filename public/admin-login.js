// دخول لوحة التحكم
(() => {
  'use strict';
  const form = document.getElementById('loginForm');
  const input = document.getElementById('password');
  const btn = document.getElementById('loginBtn');
  const err = document.getElementById('err');

  function showErr(text) {
    err.textContent = text;
    err.hidden = false;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.hidden = true;
    btn.disabled = true;
    btn.textContent = 'بيدخل…';
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ password: input.value }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        location.href = '/admin';
        return;
      }
      showErr(data.error || 'مش قادر أدخل، جرّب تاني.');
    } catch {
      showErr('في مشكلة في الاتصال، جرّب تاني.');
    }
    btn.disabled = false;
    btn.textContent = 'دخول';
    input.select();
  });

  input.focus();
})();
