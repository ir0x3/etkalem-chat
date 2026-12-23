// لوحة التحكم: بتسحب الحالة كل شوية وبترسم
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const toast = $('toast');
  let toastTimer = null;
  let timer = null;

  function showToast(text) {
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast.hidden = true), 3000);
  }

  function el(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k === 'dataset') Object.assign(node.dataset, v);
      else node.setAttribute(k, v);
    }
    for (const child of [].concat(children)) {
      if (child == null) continue;
      node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    }
    return node;
  }

  const num = (n) => Number(n || 0).toLocaleString('ar-EG');
  const time = (ts) => new Date(ts).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  const day = (ts) => new Date(ts).toLocaleDateString('ar-EG', { day: '2-digit', month: '2-digit' });
  function when(ts) {
    const d = new Date(ts);
    const today = new Date();
    const same = d.toDateString() === today.toDateString();
    return same ? time(ts) : `${day(ts)} ${time(ts)}`;
  }
  const short = (id) => (id ? String(id).slice(-4) : '—');
  function ago(ts) {
    const secs = Math.max(0, Math.round((Date.now() - ts) / 1000));
    if (secs < 60) return `من ${num(secs)} ثانية`;
    const mins = Math.round(secs / 60);
    if (mins < 60) return `من ${num(mins)} دقيقة`;
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return `من ${num(hrs)} ساعة`;
    return `من ${num(Math.round(hrs / 24))} يوم`;
  }

  async function api(path, opts) {
    const res = await fetch(path, Object.assign({ headers: { 'content-type': 'application/json' } }, opts));
    if (res.status === 401) {
      location.href = '/admin/login';
      throw new Error('unauthorized');
    }
    return res;
  }

  async function act(name, payload) {
    try {
      const res = await api('/api/admin/action', {
        method: 'POST',
        body: JSON.stringify(Object.assign({ action: name }, payload)),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || 'الإجراء ما نجحش.');
      } else if (name === 'clearQueue') {
        showToast(`تم مسح الطابور (${num(data.cleared || 0)} واحد).`);
      } else {
        showToast('تم.');
      }
    } catch {
      showToast('في مشكلة في الاتصال.');
    }
    load();
  }

  function renderStats(s) {
    $('sOnline').textContent = num(s.online);
    $('sQueue').textContent = num(s.queue);
    $('sRooms').textContent = num(s.rooms);
    $('sMsgs').textContent = num(s.messagesToday);
    $('sVisitors').textContent = num(s.visitorsToday);
    $('updated').textContent = `آخر تحديث ${time(s.now)}`;
    $('filterToggle').checked = Boolean(s.filterOn);
    $('filterLabel').textContent = s.filterOn ? 'فلتر السباب شغال' : 'فلتر السباب مقفول';
  }

  function renderBlocked(list) {
    const box = $('blockedList');
    box.replaceChildren();
    if (!list.length) {
      box.appendChild(el('span', { class: 'empty', text: 'مفيش عناوين محظورة.' }));
      return;
    }
    for (const b of list) {
      const chip = el('span', { class: 'chip' }, [
        document.createTextNode(b.ip),
        el('button', { type: 'button', title: `لحد ${when(b.until)}`, dataset: { act: 'unblock', ip: b.ip }, text: '✕' }),
      ]);
      box.appendChild(chip);
    }
  }

  function renderRooms(list) {
    const box = $('rooms');
    box.replaceChildren();
    $('roomsCount').textContent = list.length ? `(${num(list.length)})` : '';
    if (!list.length) {
      box.appendChild(el('div', { class: 'empty', text: 'مفيش محادثات مفتوحة دلوقتي.' }));
      return;
    }
    for (const r of list) {
      const meta = el('div', { class: 'meta' }, [
        el('span', {}, [document.createTextNode('غرفة '), el('b', { text: r.id })]),
        el('span', {}, [document.createTextNode('الطرفين '), el('b', { text: `${r.a} / ${r.b}` })]),
        el('span', { text: `فتحت ${when(r.startedAt)} · ${num(r.msgs)} رسالة` }),
      ]);
      const btn = el('button', { class: 'btn danger small', type: 'button', dataset: { act: 'closeRoom', id: r.id }, text: 'اقفل المحادثة' });
      box.appendChild(el('div', { class: 'room' }, [meta, btn]));
    }
  }

  function renderReports(list) {
    const box = $('reports');
    box.replaceChildren();
    const open = list.filter((r) => !r.handled).length;
    $('reportsCount').textContent = list.length ? `(${num(list.length)} — مفتوح ${num(open)})` : '';
    if (!list.length) {
      box.appendChild(el('div', { class: 'empty', text: 'مفيش بلاغات لسه.' }));
      return;
    }
    for (const r of list) {
      const head = el('div', { class: 'head' }, [
        el('span', { class: 'reason', text: r.reason || 'بدون سبب' }),
        el('span', { class: 'meta', text: `${when(r.ts)} · ${ago(r.ts)} · ${num(r.durationSec || 0)} ثانية` }),
      ]);

      const meta = el('div', { class: 'meta' }, [
        el('span', {}, [document.createTextNode('المُبلِّغ '), el('b', { text: short(r.reporter && r.reporter.id) })]),
        el('span', {}, [document.createTextNode('المُبلَّغ عنه '), el('b', { text: short(r.reported && r.reported.id) })]),
        el('span', {}, [document.createTextNode('غرفة '), el('b', { text: r.room })]),
      ]);

      const msgs = el('div', { class: 'msgs' });
      for (const m of r.messages || []) {
        msgs.appendChild(el('div', {}, [el('span', { text: short(m.from) }), document.createTextNode(m.text || '')]));
      }

      const acts = el('div', { class: 'acts' }, [
        el('button', {
          class: 'btn ghost small',
          type: 'button',
          dataset: { act: 'reportHandled', id: r.id, handled: r.handled ? '0' : '1' },
          text: r.handled ? 'رجّعه مفتوح' : 'تم التعامل',
        }),
        el('button', {
          class: 'btn danger small',
          type: 'button',
          dataset: { act: 'blockReport', id: r.id, side: 'reported' },
          text: 'احظر الطرف المُبلَّغ عنه',
        }),
        el('button', {
          class: 'btn ghost small',
          type: 'button',
          dataset: { act: 'blockReport', id: r.id, side: 'reporter' },
          text: 'احظر المُبلِّغ',
        }),
      ]);

      const card = el('div', { class: 'rep' + (r.handled ? ' handled' : '') }, [head, meta, msgs, acts]);
      box.appendChild(card);
    }
  }

  function renderActivity(list) {
    const box = $('activity');
    box.replaceChildren();
    if (!list.length) {
      box.appendChild(el('div', { class: 'empty', text: 'مفيش رسايل لسه.' }));
      return;
    }
    for (const a of list) {
      const row = el('div', { class: 'act' + (a.reported ? ' flagged' : '') }, [
        el('time', { text: time(a.ts) }),
        el('span', { class: 'who', text: `${a.room} · ${a.from}` }),
        el('span', { class: 'txt', text: a.text }),
      ]);
      if (a.reported) row.appendChild(el('span', { class: 'flag', text: 'مبلَّغ عليه' }));
      box.appendChild(row);
    }
  }

  async function load() {
    try {
      const res = await api('/api/admin/state');
      if (!res.ok) return;
      const s = await res.json();
      renderStats(s);
      renderBlocked(s.blocked || []);
      renderRooms(s.roomList || []);
      renderReports(s.reports || []);
      renderActivity(s.activity || []);
    } catch (err) {
      if (err && err.message === 'unauthorized') return;
    }
  }

  // إجراءات الصفحة
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const { act: name, id, side, ip, handled } = btn.dataset;
    if (name === 'unblock') return act('unblock', { ip });
    if (name === 'closeRoom') return act('closeRoom', { id });
    if (name === 'blockReport') return act('blockReport', { id, side });
    if (name === 'reportHandled') return act('reportHandled', { id, handled: handled === '1' });
    return undefined;
  });

  $('blockBtn').addEventListener('click', () => {
    const ip = $('blockIp').value.trim();
    if (!ip) return showToast('اكتب IP الأول.');
    act('block', { ip });
    $('blockIp').value = '';
  });

  $('blockIp').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') $('blockBtn').click();
  });

  $('clearQueue').addEventListener('click', () => {
    if (confirm('تمسح كل اللي في الطابور؟')) act('clearQueue', {});
  });

  $('filterToggle').addEventListener('change', (e) => {
    act('filter', { on: e.target.checked });
  });

  $('logoutBtn').addEventListener('click', async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    location.href = '/admin/login';
  });

  // الثيم زي الموقع
  function currentTheme() {
    return document.documentElement.dataset.theme === 'neon' ? 'neon' : 'warm';
  }
  function applyTheme(name, save) {
    document.documentElement.dataset.theme = name;
    const dark = name === 'neon';
    $('themeLabel').textContent = dark ? 'فاتح' : 'ليلي';
    if (save) {
      try {
        localStorage.setItem('etkalem-theme', name);
      } catch {}
    }
  }
  $('themeBtn').addEventListener('click', () => applyTheme(currentTheme() === 'warm' ? 'neon' : 'warm', true));
  applyTheme(currentTheme(), false);

  load();
  timer = setInterval(load, 3000);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) load();
  });
})();
