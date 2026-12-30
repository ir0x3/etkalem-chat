(() => {
  'use strict';

  // الثيم: الافتراضي دافئ فاتح، وزرار الهيدر بيبدّل بينه وبين الليلي
  // ?theme=warm | neon | sand لسه شغال للمعاينة من غير ما يحفظ حاجة
  const themeParam = new URLSearchParams(location.search).get('theme');
  if (themeParam && /^[a-z]{2,12}$/.test(themeParam)) document.documentElement.dataset.theme = themeParam;

  const $ = (id) => document.getElementById(id);
  const t = (k, v) => (window.I18N ? window.I18N.t(k, v) : k);
  const num = (n) => (window.I18N ? window.I18N.num(n) : String(n));

  const els = {
    screens: {
      home: $('screen-home'),
      search: $('screen-search'),
      chat: $('screen-chat'),
      ended: $('screen-ended'),
    },
    online: $('onlineCount'),
    start: $('btn-start'),
    nameInput: $('nameInput'),
    peerName: $('peerName'),
    peerCountry: $('peerCountry'),
    privateBtn: $('btn-private'),
    privateBox: $('privateBox'),
    privateLink: $('privateLink'),
    share: $('btn-share'),
    copy: $('btn-copy'),
    privateHint: $('privateHint'),
    how: $('btn-how'),
    privacy: $('btn-privacy'),
    privacyModal: $('modal-privacy'),
    cancel: $('btn-cancel'),
    again: $('btn-again'),
    log: $('log'),
    input: $('input'),
    composer: $('composer'),
    typing: $('typing'),
    next: $('btn-next'),
    leave: $('btn-leave'),
    report: $('btn-report'),
    reportTop: $('btn-report-top'),
    reportModal: $('modal-report'),
    reportNote: $('report-note'),
    reportConfirm: $('btn-report-confirm'),
    howModal: $('modal-how'),
    themeBtn: $('themeBtn'),
    langBtn: $('langBtn'),
    themeLabel: $('themeLabel'),
    toast: $('toast'),
    banner: $('connBanner'),
    searchTitle: $('searchTitle'),
    searchText: $('searchText'),
    searchWait: $('searchWait'),
    privateNow: $('btn-private-now'),
    endedIcon: $('endedIcon'),
    endedTitle: $('endedTitle'),
    endedText: $('endedText'),
  };

  const T = {
    get searching() { return t('state.searching'); },
    get searchingAgain() { return t('state.searchingAgain'); },
    get searchingAgainText() { return t('state.searchingAgainText'); },
    get privateGone() { return t('state.privateGone'); },
    get privateFull() { return t('state.privateFull'); },
  };

  let ws = null;
  let state = 'home'; // home | search | chat | ended
  let onlineCount = 0;
  let retry = 0;
  let retryTimer = null;
  let toastTimer = null;
  let typingTimer = null;
  let lastTypingSent = 0;
  let wasChatting = false;
  let myId = '';
  let resumeTried = false;
  let pendingPrivate = new URLSearchParams(location.search).get('r') || '';
  let privateLinkUrl = '';

  // ---------------------------------------------------------------- اتصال
  // الصفحة الثابتة ممكن تكون مستضافة على CDN، والسيرفر على Render
  const CHAT_SERVER = (function () {
    if (window.CHAT_SERVER) return String(window.CHAT_SERVER).replace(/\/$/, '');
    return /(^|\.)onrender\.com$/.test(location.hostname) ? '' : 'https://talkwithme-chat.onrender.com';
  })();

  function wsUrl() {
    const base = CHAT_SERVER || (location.protocol === 'https:' ? 'wss://' + location.host : 'ws://' + location.host);
    return base.replace(/^http/, 'ws') + '/ws';
  }

  // ---------------------------------------------------------------- النقل
  // بنجرب WebSocket الأول. لو الشبكة منعته (شائع على بيانات الموبايل في مصر)
  // بننزل تلقائي على SSE للاستقبال و POST للإرسال، وبنفتكر الاختيار.
  const forcedSse = new URLSearchParams(location.search).get('transport') === 'sse';
  let useSse = forcedSse;
  try {
    if (!useSse && localStorage.getItem('twm-transport') === 'sse') useSse = true;
  } catch {}
  // الجلسة لكل تاب لوحده (sessionStorage) عشان تابين في نفس المتصفح يبقوا شخصين
  let sseSid = '';
  try {
    sseSid = sessionStorage.getItem('twm-sid') || '';
  } catch {}
  if (!sseSid) {
    sseSid = (window.crypto && crypto.randomUUID ? crypto.randomUUID() : 's' + Math.random().toString(36).slice(2) + Date.now().toString(36)).replace(/-/g, '');
    try {
      sessionStorage.setItem('twm-sid', sseSid);
    } catch {}
  }

  function makeShim() {
    const listeners = { open: [], message: [], close: [], error: [] };
    return {
      readyState: 0,
      addEventListener(type, fn) {
        (listeners[type] || (listeners[type] = [])).push(fn);
      },
      emit(type, ev) {
        for (const fn of listeners[type] || []) {
          try {
            fn(ev || {});
          } catch (e) {
            console.error(e);
          }
        }
      },
      send() {
        return false;
      },
      close() {},
    };
  }

  function sseTransport() {
    const shim = makeShim();
    let es = null;
    let opened = false;
    const open = () => {
      es = new EventSource(CHAT_SERVER + '/api/live?sid=' + encodeURIComponent(sseSid));
      es.addEventListener('open', () => {
        opened = true;
        shim.readyState = 1;
        shim.emit('open');
      });
      es.addEventListener('message', (ev) => shim.emit('message', { data: ev.data }));
      es.addEventListener('error', () => {
        // EventSource بيعيد المحاولة لوحده طالما readyState = CONNECTING
        if (es && es.readyState === 2) {
          shim.readyState = 3;
          shim.emit('close');
        } else if (!opened) {
          shim.readyState = 3;
          shim.emit('close');
        }
      });
    };
    open();
    shim.send = (str) => {
      fetch(CHAT_SERVER + '/api/say?sid=' + encodeURIComponent(sseSid), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: str,
        keepalive: true,
      }).catch(() => {});
      return true;
    };
    shim.close = () => {
      shim.readyState = 3;
      if (es) es.close();
    };
    return shim;
  }

  function wsTransport() {
    const shim = makeShim();
    let socket;
    try {
      socket = new WebSocket(wsUrl());
    } catch {
      useSse = true;
      return sseTransport();
    }
    shim.readyState = 0;
    socket.addEventListener('open', () => {
      clearTimeout(watchdog);
      shim.readyState = 1;
      shim.emit('open');
    });
    socket.addEventListener('message', (ev) => shim.emit('message', ev));
    socket.addEventListener('close', () => {
      shim.readyState = 3;
      shim.emit('close');
    });
    socket.addEventListener('error', () => shim.emit('error'));
    // لو الترقية اتعطلت أو اتأخرت، بنحوّل على SSE بدل ما نفضل ندور في نفس الحلقة
    const watchdog = setTimeout(() => {
      if (shim.readyState !== 1) {
        useSse = true;
        try {
          localStorage.setItem('twm-transport', 'sse');
        } catch {}
        try {
          socket.close();
        } catch {}
        shim.readyState = 3;
        shim.emit('close');
      }
    }, 4000);
    shim.send = (str) => {
      if (shim.readyState !== 1) return false;
      try {
        socket.send(str);
        return true;
      } catch {
        return false;
      }
    };
    shim.close = () => {
      clearTimeout(watchdog);
      shim.readyState = 3;
      try {
        socket.close();
      } catch {}
    };
    return shim;
  }

  function connect() {
    if (ws && (ws.readyState === 1 || ws.readyState === 0)) return;
    ws = useSse ? sseTransport() : wsTransport();

    ws.addEventListener('open', () => {
      retry = 0;
      els.banner.hidden = true;
      flushOutbox();
      if (pendingPrivate) {
        send({ t: 'private-join', code: pendingPrivate });
        pendingPrivate = '';
        return;
      }
      if (wasChatting && myId) {
        // بنحاول نرجع لنفس المحادثة قبل أي حاجة
        send({ t: 'resume', id: myId });
        return;
      }
      if (state === 'search') send({ t: 'join' });
    });

    ws.addEventListener('message', (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      handle(msg);
    });

    ws.addEventListener('close', () => {
      if (state === 'chat' || state === 'search') {
        if (state === 'chat') wasChatting = true;
        els.banner.hidden = false;
        els.banner.textContent = state === 'chat' ? t('conn.lost') : t('conn.trying');
        scheduleReconnect();
      }
    });

    ws.addEventListener('error', () => {});
  }

  function scheduleReconnect() {
    if (retryTimer) return;
    const wait = Math.min(1000 * Math.pow(1.6, retry), 12000);
    retry++;
    retryTimer = setTimeout(() => {
      retryTimer = null;
      connect();
    }, wait);
  }

  // لو الزائر دوس قبل ما الاتصال يفتح، الرسالة بتستنى في الطابور وتتبعت أول ما يفتح
  const outbox = [];

  function send(obj) {
    const line = JSON.stringify(obj);
    if (ws && ws.readyState === 1) {
      ws.send(line);
      return true;
    }
    if (outbox.length < 20) outbox.push(line);
    connect();
    return true;
  }

  function flushOutbox() {
    while (outbox.length && ws && ws.readyState === 1) {
      ws.send(outbox.shift());
    }
  }

  // ---------------------------------------------------------------- شاشات
  function setScreen(name) {
    state = name;
    if (name !== 'search') stopWait();
    document.body.classList.toggle('chatting', name === 'chat');
    for (const [key, el] of Object.entries(els.screens)) el.hidden = key !== name;
    if (name === 'chat') setTimeout(() => els.input.focus(), 60);
  }

  function endScreen(title, text, bad) {
    els.endedTitle.textContent = title;
    els.endedText.textContent = text;
    els.endedIcon.textContent = bad ? '!' : '✓';
    els.endedIcon.classList.toggle('bad', !!bad);
    setScreen('ended');
  }

  function setOnline(n) {
    onlineCount = n || 0;
    els.online.textContent = num(onlineCount);
  }

  // الانتظار في الطابور: بنطمن الزائر إن الصفحة شغالة، وبنقوله بصراحة لو مفيش حد متاح
  let waitTimer = null;
  let waitStart = 0;

  function startWait() {
    stopWait();
    waitStart = Date.now();
    if (els.searchWait) {
      els.searchWait.hidden = false;
      els.searchWait.textContent = t('state.waiting', { n: 0 });
    }
    if (els.privateNow) els.privateNow.hidden = true;
    waitTimer = setInterval(() => {
      const secs = Math.round((Date.now() - waitStart) / 1000);
      if (els.searchWait) els.searchWait.textContent = t('state.waiting', { n: secs });
      if (secs >= 20) {
        if (els.searchWait) els.searchWait.textContent = t('state.noOne');
        if (els.privateNow) els.privateNow.hidden = false;
      }
    }, 1000);
  }

  function stopWait() {
    if (waitTimer) clearInterval(waitTimer);
    waitTimer = null;
    if (els.searchWait) {
      els.searchWait.hidden = true;
      els.searchWait.textContent = '';
    }
    if (els.privateNow) els.privateNow.hidden = true;
  }

  function showToast(text) {
    els.toast.textContent = text;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (els.toast.hidden = true), 3200);
  }

  // ---------------------------------------------------------------- المحادثة
  function clock(ts) {
    const d = ts ? new Date(ts) : new Date();
    const locale = (window.I18N && window.I18N.lang === 'en') ? 'en-US' : 'ar-EG';
    return d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  }

  // اسم الدولة بلغة الزائر: السيرفر بيبعت الكود، وإحنا بنسمّيه بالعربي أو الإنجليزي
  function countryFor(m) {
    const code = m.countryCode;
    const lang = window.I18N ? window.I18N.lang : 'ar';
    if (code) {
      try {
        const dn = new Intl.DisplayNames([lang === 'en' ? 'en' : 'ar'], { type: 'region' });
        const name = dn.of(code);
        if (name) return name;
      } catch {}
    }
    return m.country || '';
  }

  // سبب التنقيح: كلام ممنوع، ولا لينك/رقم، ولا الاتنين
  function flagText(flags, filtered) {
    if (flags) {
      const words = Boolean(flags.profanity);
      const contact = Boolean(flags.links || flags.phones);
      if (words && contact) return t('filter.both');
      if (contact) return t('filter.contact');
      if (words) return t('filter.words');
    }
    return filtered ? t('filter.words') : '';
  }

  function addMessage({ text, mine, ts, filtered, flags }) {
    const el = document.createElement('div');
    el.className = 'msg ' + (mine ? 'mine' : 'theirs');
    const body = document.createElement('span');
    body.textContent = text;
    el.appendChild(body);
    const note = flagText(flags, filtered);
    if (note) {
      const flag = document.createElement('span');
      flag.className = 'flag';
      flag.textContent = note;
      el.appendChild(flag);
    }
    const time = document.createElement('time');
    time.textContent = clock(ts);
    el.appendChild(time);
    els.log.appendChild(el);
    scrollDown();
  }

  function addSys(text) {
    const el = document.createElement('div');
    el.className = 'sys';
    el.textContent = text;
    els.log.appendChild(el);
    scrollDown();
  }

  function scrollDown() {
    els.log.scrollTop = els.log.scrollHeight;
  }

  function showTyping() {
    els.typing.hidden = false;
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => (els.typing.hidden = true), 2600);
  }

  function hideTyping() {
    els.typing.hidden = true;
    clearTimeout(typingTimer);
  }

  // ---------------------------------------------------------------- رسايل السيرفر
  function handle(m) {
    if (m && m.key && window.I18N) {
      const localized = t('sys.' + m.key, { n: num(m.n || 0) });
      if (localized && localized !== 'sys.' + m.key) m.text = localized;
    }
    switch (m.t) {
      case 'hello':
        myId = m.id || myId;
        setOnline(m.online);
        break;
      case 'resumed':
        wasChatting = false;
        resumeTried = false;
        els.banner.hidden = true;
        setScreen('chat');
        addSys(t('sys.resumed'));
        break;
      case 'resume-failed':
        if (wasChatting) {
          wasChatting = false;
          els.banner.hidden = true;
          els.searchTitle.textContent = t('toast.endedTitle');
          els.searchText.textContent = t('state.searchingAgainText');
          setScreen('search');
          showToast(t('toast.closed'));
          send({ t: 'join' });
        }
        break;
      case 'online':
        setOnline(m.n);
        break;
      case 'queued':
        startWait();
        els.searchTitle.textContent = m.again ? T.searchingAgain : T.searching;
        els.searchText.textContent = m.again ? T.searchingAgainText : t('search.text');
        setScreen('search');
        break;
      case 'matched':
        stopWait();
        els.log.innerHTML = '';
        els.peerName.textContent = t('chat.peerDefault');
        els.peerCountry.hidden = true;
        hideTyping();
        setScreen('chat');
        break;
      case 'sys':
        addSys(m.text);
        break;
      case 'msg':
        hideTyping();
        addMessage(m);
        break;
      case 'typing':
        if (state === 'chat') showTyping();
        break;
      case 'peer':
        els.peerName.textContent = m.name || t('chat.peerDefault');
        const countryLabel = countryFor(m);
        if (countryLabel) {
          els.peerCountry.hidden = false;
          els.peerCountry.textContent = countryLabel;
        } else {
          els.peerCountry.hidden = true;
          els.peerCountry.textContent = '';
        }
        break;
      case 'private-created':
        privateLinkUrl = location.origin + (m.link || '/?r=' + m.code);
        els.privateLink.value = privateLinkUrl;
        els.privateBox.hidden = false;
        els.privateHint.textContent = t('home.privateHint2');
        setScreen('home');
        els.privateLink.scrollIntoView({ block: 'nearest' });
        break;
      case 'private-joined':
        els.log.innerHTML = '';
        els.privateBox.hidden = true;
        hideTyping();
        setScreen('chat');
        break;
      case 'private-gone':
        els.privateBox.hidden = true;
        setScreen('home');
        showToast(T.privateGone);
        break;
      case 'private-full':
        els.privateBox.hidden = true;
        setScreen('home');
        showToast(T.privateFull);
        break;
      case 'partner_left':
        // الطرف التاني مشي (تخطي/خروج/قفل الصفحة): السيرفر بيرجّعنا للطابور،
        // فالشاشة لازم تقول الحقيقة وتنقلنا لشاشة الانتظار بدل غرفة ميتة بتقول «متصل».
        hideTyping();
        els.log.innerHTML = '';
        if (m.requeued === false) {
          setScreen('home');
          showToast(m.text || t('sys.ended'));
          break;
        }
        els.searchTitle.textContent = T.searchingAgain;
        els.searchText.textContent = T.searchingAgainText;
        setScreen('search');
        showToast(m.text || T.searchingAgain);
        break;
      case 'reported':
        closeModal(els.reportModal);
        endScreen(t('toast.reportedTitle'), t('toast.reported'), false);
        break;
      case 'ended':
        endScreen(t('toast.endedTitle'), m.text || t('toast.endedText'), true);
        break;
      case 'idle':
        setScreen('home');
        break;
      case 'muted':
        showToast(m.text);
        break;
      case 'error':
        showToast(m.text || t('toast.error'));
        break;
      default:
        break;
    }
  }

  // ---------------------------------------------------------------- أزرار
  function sendName() {
    const value = (els.nameInput.value || '').trim();
    if (value) send({ t: 'name', name: value });
  }

  function join() {
    sendName();
    if (!send({ t: 'join' })) {
      connect();
      showToast(t('toast.tryAgain'));
      return;
    }
    els.searchTitle.textContent = T.searching;
    els.searchText.textContent = t('search.text');
    setScreen('search');
  }

  function sendMessage() {
    const text = els.input.value.trim();
    if (!text) return;
    if (!send({ t: 'msg', text })) {
      showToast(t('toast.offline'));
      return;
    }
    els.input.value = '';
    els.input.focus();
  }

  function openModal(el) {
    el.hidden = false;
  }

  function closeModal(el) {
    el.hidden = true;
  }

  els.start.addEventListener('click', () => {
    els.privateBox.hidden = true;
    join();
  });

  els.privateBtn.addEventListener('click', () => {
    sendName();
    if (!send({ t: 'private-create' })) {
      connect();
      showToast(t('toast.tryAgain'));
    }
  });

  if (els.privateNow) {
    els.privateNow.addEventListener('click', () => {
      sendName();
      if (!send({ t: 'private-create' })) {
        connect();
        showToast(t('toast.tryAgain'));
      }
    });
  }

  els.copy.addEventListener('click', async () => {
    const link = els.privateLink.value || privateLinkUrl;
    try {
      await navigator.clipboard.writeText(link);
      showToast(t('toast.copied'));
    } catch {
      els.privateLink.select();
      showToast(t('toast.copyHint'));
    }
  });

  els.share.addEventListener('click', async () => {
    const link = els.privateLink.value || privateLinkUrl;
    const data = {
      title: t('share.title'),
      text: t('share.text'),
      url: link,
    };
    if (navigator.share) {
      try {
        await navigator.share(data);
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(link);
      showToast(t('toast.copiedShare'));
    } catch {
      els.privateLink.select();
      showToast(t('toast.copyHint'));
    }
  });
  els.again.addEventListener('click', join);

  els.cancel.addEventListener('click', () => {
    send({ t: 'leave' });
    setScreen('home');
  });

  els.composer.addEventListener('submit', (e) => {
    e.preventDefault();
    sendMessage();
  });

  els.next.addEventListener('click', () => {
    if (!send({ t: 'next' })) return;
    els.searchTitle.textContent = T.searching;
    els.searchText.textContent = t('search.text');
    setScreen('search');
  });

  els.leave.addEventListener('click', () => {
    send({ t: 'leave' });
    setScreen('home');
  });

  const openReport = () => {
    if (state !== 'chat') return;
    els.reportNote.value = '';
    openModal(els.reportModal);
  };
  els.report.addEventListener('click', openReport);
  els.reportTop.addEventListener('click', openReport);

  els.reportConfirm.addEventListener('click', () => {
    const picked = document.querySelector('input[name="reason"]:checked');
    const reason = picked ? picked.value : 'سبب تاني';
    const note = els.reportNote.value.trim();
    send({ t: 'report', reason: note ? reason + ' — ' + note : reason });
  });

  els.how.addEventListener('click', () => openModal(els.howModal));
  els.privacy.addEventListener('click', () => openModal(els.privacyModal));

  // ---------------------------------------------------------------- الثيم
  function currentTheme() {
    return document.documentElement.dataset.theme === 'neon' ? 'neon' : 'warm';
  }

  const THEME_COLOR = { warm: '#f7f1e6', neon: '#090b16' };

  function applyTheme(name, save) {
    document.documentElement.dataset.theme = name;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_COLOR[name] || THEME_COLOR.warm);
    const dark = name === 'neon';
    els.themeLabel.textContent = dark ? t('theme.toLight') : t('theme.toDark');
    const label = dark ? t('theme.ariaToLight') : t('theme.ariaToDark');
    els.themeBtn.setAttribute('aria-label', label);
    els.themeBtn.title = label;
    if (save) {
      try {
        localStorage.setItem('etkalem-theme', name);
      } catch {}
    }
  }

  if (els.langBtn) {
    els.langBtn.addEventListener('click', () => {
      if (window.I18N) window.I18N.toggle();
    });
  }

  els.themeBtn.addEventListener('click', () => {
    applyTheme(currentTheme() === 'warm' ? 'neon' : 'warm', true);
  });

  applyTheme(currentTheme(), false);

  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal($(btn.dataset.close)));
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal(backdrop);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') document.querySelectorAll('.modal-backdrop').forEach(closeModal);
  });

  els.input.addEventListener('input', () => {
    if (state !== 'chat') return;
    const now = Date.now();
    if (!els.input.value.trim() || now - lastTypingSent < 1200) return;
    lastTypingSent = now;
    send({ t: 'typing' });
  });

  // إبقاء آخر رسالة في النظر لما الكيبورد يفتح
  els.input.addEventListener('focus', () => setTimeout(scrollDown, 250));

  connect();
})();
