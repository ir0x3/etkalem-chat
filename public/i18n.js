/* Talk With Me — visitor language.
   Arabic for ar-* browsers, English for everyone else. The choice is remembered. */
(function () {
  var DICT = {
    ar: {
      'lang.name': 'العربية',
      'lang.switchTo': 'English',
      'lang.switchAria': 'Switch to English',
      'lang.htmlLang': 'ar',

      'online.label': 'متصل',
      'online.title': 'عدد الناس المتصلة دلوقتي',

      'theme.toDark': 'ليلي',
      'theme.toLight': 'فاتح',
      'theme.ariaToDark': 'حوّل للوضع الليلي',
      'theme.ariaToLight': 'رجّع الوضع الفاتح',

      'home.bubble1': 'أهلاً!',
      'home.bubble2': 'إزيك؟ عامل إيه',
      'home.title': 'اتكلم مع شخص جديد',
      'home.lead': 'محادثة عشوائية بين شخصين. من غير اسم، ومن غير تسجيل، ومن غير حساب.',
      'home.privacy': 'الرسايل بتتمسح بعد ٢٤ ساعة، والبلاغات بنحتفظ بيها ٧ أيام، وعنوان الشبكة بيتخزن مشفّر.',
      'home.privacyMore': 'التفاصيل',
      'home.nameLabel': 'اسمك (اختياري)',
      'home.namePlaceholder': 'سيبه فاضي وتبقى مجهول',
      'home.start': 'ابدأ محادثة عشوائية',
      'home.private': 'اعمل غرفة خاصة وابعت اللينك',
      'home.privateReady': 'الغرفة جاهزة',
      'home.privateHint1': 'ابعت اللينك ده لصاحبك، وأول ما يفتحه هيتوصل بيك على طول من غير طابور.',
      'home.privateLinkAria': 'لينك الغرفة',
      'home.share': 'شارك اللينك',
      'home.copy': 'انسخ',
      'home.privateHint2': 'اللينك بيقفل لوحده لو الغرفة فضلت فاضية فترة.',
      'home.how': 'إزاي بيشتغل؟',
      'feat1.t': 'مجهول تماماً',
      'feat1.d': 'مفيش أسماء ولا حسابات ولا صور',
      'feat2.t': 'تخطي في أي وقت',
      'feat2.d': 'مش عاجبك؟ دوس تخطي ونجيبلك حد تاني',
      'feat3.t': 'إبلاغ فوري',
      'feat3.d': 'الإبلاغ بينهي المحادثة على طول',

      'search.title': 'بندور على حد يسلّف معاك…',
      'search.text': 'ثواني بس. أول ما حد ييجي هنتوصل بيه على طول.',
      'search.cancel': 'إلغاء',

      'chat.peerDefault': 'شخص مجهول',
      'chat.peerOnline': 'متصل دلوقتي',
      'chat.typing': 'بيكتب…',
      'chat.inputPlaceholder': 'اكتب رسالتك…',
      'chat.inputAria': 'رسالتك',
      'chat.send': 'إرسال',
      'chat.next': 'شخص جديد',
      'chat.nextTitle': 'تخطي لشخص جديد',
      'chat.report': 'إبلاغ',
      'chat.leave': 'خروج',

      'ended.title': 'المحادثة خلصت',
      'ended.text': 'نتمنى تكون اتكلمت مع حد كويس.',
      'ended.again': 'ابدأ محادثة جديدة',

      'foot.text': 'Talk With Me — شات عشوائي. خليك محترم، والباقي هيمشي كويس.',
      'foot.privacy': 'الخصوصية',
      'foot.terms': 'الشروط',

      'modal.close': 'إغلاق',
      'modal.ok': 'تمام',

      'privacy.title': 'إيه اللي بنحتفظ بيه؟',
      'privacy.1.t': 'مفيش أسماء ولا حسابات.',
      'privacy.1.b': 'مفيش تسجيل ولا إيميل ولا رقم تليفون.',
      'privacy.2.t': 'نص الرسايل:',
      'privacy.2.b': 'بيتخزن لمدة ٢٤ ساعة بس (عشان لو حد أبلغ نقدر نشوف اللي اتقال)، وبعدها بيتمسح أوتوماتيك.',
      'privacy.3.t': 'البلاغات:',
      'privacy.3.b': 'بنحتفظ بالبلاغ نفسه لمدة ٧ أيام، ونص آخر الرسايل بيتمسح بعد ٧ أيام.',
      'privacy.4.t': 'عنوان الشبكة (IP):',
      'privacy.4.b': 'في الاستخدام العادي بيتخزن مشفّر (hash) ومش بنقدر نرجّعه. الاستثناء الوحيد: لما بنحظر عنوان، بنحتفظ بالعنوان نفسه عشان الحظر يتنفّذ، وبيتمسح أوتوماتيك أول ما الحظر يخلص.',
      'privacy.5.t': 'الدولة:',
      'privacy.5.b': 'بنحددها من عنوان الشبكة على السيرفر (مش من المتصفح) وبنعرضها للطرف التاني في المحادثة — الدولة بس، من غير مدينة ولا أي تفاصيل أدق. لو معرفناهاش بنعرض مفيش.',
      'privacy.6.t': 'الاسم:',
      'privacy.6.b': 'لو كتبت اسم، هو اللي بيظهر للطرف التاني. لو سيبته فاضي بتظهر «مجهول». الاسم مش بيتحفظ بعد ما المحادثة تخلص، وبيخضع لنفس قواعد الفلتر.',
      'privacy.7.t': 'أرقام عامة:',
      'privacy.7.b': 'عدد الرسايل والزوار في اليوم — من غير أي محتوى.',
      'privacy.note': 'الموقع شغال على استضافة Render وقاعدة بيانات Neon — الشركتين دول بيشغّلوا الخدمة وبيعالجوا البيانات عشان الموقع يشتغل. مفيش تحليلات ولا إعلانات ولا تتبّع، ومفيش بيع بيانات لحد.',

      'how.title': 'إزاي بيشتغل؟',
      'how.1': 'دوس «ابدأ محادثة» وهندورلك على حد متاح دلوقتي.',
      'how.2': 'أول ما حد ييجي، المحادثة تفتح على طول وتبدأوا تتكلموا.',
      'how.3': 'لو حد خرج أو ضغط تخطي، اللي بعده في الطابور بياخد مكانه.',
      'how.4': 'الكلام المسيء بيتنقح تلقائي، واللينكات والأرقام مش بتتبعت.',
      'how.5': 'أي وقت: «تخطي» لشخص جديد، «إبلاغ» لإنهاء المحادثة وتسجيلها للمراجعة.',
      'how.6': 'عايز تكلم صاحبك؟ «اعمل غرفة خاصة» وابعت اللينك — شخصين بس، ومن غير طابور.',
      'how.hint': 'مفيش حسابات ولا تخزين للمحادثات. الإبلاغات بس هي اللي بتتسجل.',

      'report.title': 'إبلاغ عن الشخص ده',
      'report.hint': 'الإبلاغ بينهي المحادثة فوراً، وبنسجّل آخر الرسايل للمراجعة.',
      'report.r1': 'رسائل مسيئة أو سباب',
      'report.r2': 'محتوى جنسي',
      'report.r3': 'إعلانات أو سبام',
      'report.r4': 'تحرش أو تهديد',
      'report.r5': 'سبب تاني',
      'report.notePlaceholder': 'تفاصيل إضافية (اختياري)',
      'report.cancel': 'إلغاء',
      'report.confirm': 'إبلاغ وإنهاء المحادثة',

      'conn.lost': 'الاتصال قطع… بجرب أرجع تاني',
      'conn.trying': 'بجرب أتصل…',

      'state.searching': 'بندور على حد يسلّف معاك…',
      'state.searchingAgain': 'بندورلك على حد تاني…',
      'state.searchingAgainText': 'الشخص اللي كان معاك مشي. ثواني ونجيبلك حد جديد.',
      'state.privateGone': 'اللينك ده مابقاش شغال — الغرفة اتقفلت أو قعدت فاضية كتير. اعمل غرفة جديدة وابعت اللينك تاني.',
      'state.privateFull': 'الغرفة دي فيها شخصين خلاص. اعمل غرفة جديدة وابعت اللينك لحد تاني.',

      'sys.matched': 'اتوصلت بشخص جديد. خليك محترم، ولو مش مرتاح اضغط «تخطي» أو «إبلاغ».',
      'sys.resumed': 'الاتصال رجع تاني، كمّلوا.',
      'sys.partnerLeft': 'الطرف التاني خرج من الغرفة.',
      'sys.partnerNext': 'الشخص التاني طلب شخص جديد.',
      'sys.partnerClosed': 'الطرف التاني قفل الصفحة، الغرفة اتقفلت. تقدر تعمل غرفة جديدة أو تبدأ شات عشوائي.',
      'sys.ended': 'الغرفة اتقفلت.',
      'sys.reportedEnd': 'تم إنهاء المحادثة بسبب إبلاغ.',
      'sys.slow': 'على راحتك شوية، إنت بتبعت بسرعة.',
      'sys.muted': 'ممنوع تبعت لمدة {n} ثانية، اهدى شوية.',
      'sys.privateBusy': 'إنت في محادثة بالفعل.',
      'sys.roomsBusy': 'الغرف كتير دلوقتي، جرّب تاني بعد شوية.',
      'sys.notInChat': 'إنت مش في محادثة.',
      'sys.slowKick': 'اتقفل الاتصال بسبب سرعة الرسايل. جرّب تاني بعد شوية.',
      'sys.adminClosed': 'المحادثة اتقفلت من الإدارة.',
      'sys.queueCleared': 'تم مسح الطابور، جرّب تبدأ من جديد.',
      'sys.tooMany': 'في محاولات كتير من الشبكة دي. جرّب تاني بعد شوية.',

      'filter.both': 'اتنقحت كلمات ممنوعة، واللينكات والأرقام مش مسموحة هنا',
      'filter.contact': 'اللينكات والأرقام مش مسموحة هنا، عشان محدش ياخد رقم حد',
      'filter.words': 'اتنقحت كلمات ممنوعة',

      'toast.closed': 'المحادثة اتقفلت، بندورلك على حد جديد.',
      'toast.reported': 'شكراً، الإبلاغ اتسجل والمحادثة اتقفلت. البلاغات بتتراجع وبنسد أي حد بيكرر.',
      'toast.reportedTitle': 'تم الإبلاغ',
      'toast.endedTitle': 'المحادثة اتقفلت',
      'toast.endedText': 'المحادثة انتهت.',
      'toast.error': 'حصل خطأ، جرّب تاني.',
      'toast.tryAgain': 'بجرب أتصل… جرّب تاني كمان لحظة.',
      'toast.offline': 'مش متصل بالسيرفر دلوقتي.',
      'toast.copied': 'اللينك اتنسخ ✅',
      'toast.copyHint': 'اضغط مطوّل على اللينك وانسخه.',
      'toast.copiedShare': 'اللينك اتنسخ، ابعته على واتساب أو سيجنال.',
      'share.title': 'Talk With Me — غرفة خاصة',
      'share.text': 'تعالى نتكلم في الغرفة الخاصة'
    },

    en: {
      'lang.name': 'English',
      'lang.switchTo': 'عربي',
      'lang.switchAria': 'التبديل للعربية',
      'lang.htmlLang': 'en',

      'online.label': 'online',
      'online.title': 'People online right now',

      'theme.toDark': 'Night',
      'theme.toLight': 'Light',
      'theme.ariaToDark': 'Switch to night mode',
      'theme.ariaToLight': 'Switch to light mode',

      'home.bubble1': 'Hey!',
      'home.bubble2': "How's it going?",
      'home.title': 'Talk to someone new',
      'home.lead': 'A random chat between two people. No name, no sign-up, no account.',
      'home.privacy': 'Messages are deleted after 24 hours, reports are kept for 7 days, and your IP address is stored hashed.',
      'home.privacyMore': 'Details',
      'home.nameLabel': 'Your name (optional)',
      'home.namePlaceholder': 'Leave it empty to stay anonymous',
      'home.start': 'Start a random chat',
      'home.private': 'Make a private room and share the link',
      'home.privateReady': 'Your room is ready',
      'home.privateHint1': "Send this link to your friend. The moment they open it they're connected to you, no queue.",
      'home.privateLinkAria': 'Room link',
      'home.share': 'Share the link',
      'home.copy': 'Copy',
      'home.privateHint2': 'The link stops working if the room sits empty for a while.',
      'home.how': 'How does it work?',
      'feat1.t': 'Completely anonymous',
      'feat1.d': 'No names, no accounts, no photos',
      'feat2.t': 'Skip any time',
      'feat2.d': "Not feeling it? Hit skip and we'll find you someone else",
      'feat3.t': 'Instant report',
      'feat3.d': 'A report ends the chat right away',

      'search.title': 'Looking for someone to talk to…',
      'search.text': "Just a moment. As soon as someone shows up, you're connected.",
      'search.cancel': 'Cancel',

      'chat.peerDefault': 'Someone anonymous',
      'chat.peerOnline': 'online now',
      'chat.typing': 'typing…',
      'chat.inputPlaceholder': 'Write your message…',
      'chat.inputAria': 'Your message',
      'chat.send': 'Send',
      'chat.next': 'New person',
      'chat.nextTitle': 'Skip to a new person',
      'chat.report': 'Report',
      'chat.leave': 'Leave',

      'ended.title': 'The chat ended',
      'ended.text': 'Hope it was a good conversation.',
      'ended.again': 'Start a new chat',

      'foot.text': 'Talk With Me — a random chat. Be decent and the rest takes care of itself.',
      'foot.privacy': 'Privacy',
      'foot.terms': 'Terms',

      'modal.close': 'Close',
      'modal.ok': 'Got it',

      'privacy.title': 'What do we keep?',
      'privacy.1.t': 'No names, no accounts.',
      'privacy.1.b': 'No sign-up, no email, no phone number.',
      'privacy.2.t': 'Message text:',
      'privacy.2.b': 'kept for 24 hours only (so that if someone reports, we can see what was said), then deleted automatically.',
      'privacy.3.t': 'Reports:',
      'privacy.3.b': 'the report itself is kept for 7 days, and the last messages attached to it are deleted after 7 days.',
      'privacy.4.t': 'IP address:',
      'privacy.4.b': 'in normal use it is stored hashed and we cannot turn it back into an address. The one exception is when we block an address: we keep the address itself so the block can work, and it is deleted automatically when the block ends.',
      'privacy.5.t': 'Country:',
      'privacy.5.b': 'worked out from the IP address on the server (not from your browser) and shown to the other person in the chat — country only, no city or anything finer. If we cannot tell, we show nothing.',
      'privacy.6.t': 'Name:',
      'privacy.6.b': 'if you type one, that is what the other person sees. If you leave it empty, they see "anonymous". The name is not kept after the chat ends, and it goes through the same filter as everything else.',
      'privacy.7.t': 'General numbers:',
      'privacy.7.b': 'message and visitor counts per day — no content at all.',
      'privacy.note': 'The site runs on Render for hosting and Neon for the database — those two companies run the service and process the data so the site can work. No analytics, no ads, no tracking, and no data sold to anyone.',

      'how.title': 'How does it work?',
      'how.1': 'Press "Start a chat" and we look for someone free right now.',
      'how.2': 'The moment someone arrives the chat opens and you start talking.',
      'how.3': 'If someone leaves or skips, the next person in the queue takes their place.',
      'how.4': 'Abusive words get filtered automatically, and links and phone numbers are not sent.',
      'how.5': 'Any time: "Skip" for a new person, "Report" to end the chat and log it for review.',
      'how.6': 'Want to talk to a friend? "Make a private room" and send the link — two people only, no queue.',
      'how.hint': 'No accounts and no stored conversations. Only reports get logged.',

      'report.title': 'Report this person',
      'report.hint': 'A report ends the chat immediately, and we save the last messages for review.',
      'report.r1': 'Abusive messages or insults',
      'report.r2': 'Sexual content',
      'report.r3': 'Ads or spam',
      'report.r4': 'Harassment or threats',
      'report.r5': 'Something else',
      'report.notePlaceholder': 'Anything else (optional)',
      'report.cancel': 'Cancel',
      'report.confirm': 'Report and end the chat',

      'conn.lost': 'Connection lost… reconnecting',
      'conn.trying': 'Connecting…',

      'state.searching': 'Looking for someone to talk to…',
      'state.searchingAgain': 'Finding you someone else…',
      'state.searchingAgainText': 'The person you were with left. Give us a second and we will find you someone new.',
      'state.privateGone': 'This link no longer works — the room was closed or sat empty too long. Make a new room and send the link again.',
      'state.privateFull': 'That room already has two people. Make a new room and send the link to someone else.',

      'sys.matched': 'You are connected to someone new. Be decent, and if you are not comfortable press "Skip" or "Report".',
      'sys.resumed': 'You are back, carry on.',
      'sys.partnerLeft': 'The other person left the room.',
      'sys.partnerNext': 'The other person asked for someone new.',
      'sys.partnerClosed': 'The other person closed the page, so the room closed. You can make a new room or start a random chat.',
      'sys.ended': 'The room was closed.',
      'sys.reportedEnd': 'The chat was ended because of a report.',
      'sys.slow': 'Easy there, you are sending fast.',
      'sys.muted': 'You cannot send for {n} seconds, take a breath.',
      'sys.privateBusy': 'You are already in a chat.',
      'sys.roomsBusy': 'Too many rooms right now, try again in a moment.',
      'sys.notInChat': 'You are not in a chat.',
      'sys.slowKick': 'The connection was closed for sending too fast. Try again in a moment.',
      'sys.adminClosed': 'The chat was closed by the site owner.',
      'sys.queueCleared': 'The queue was cleared, try starting again.',
      'sys.tooMany': 'Too many attempts from this network. Try again in a little while.',

      'filter.both': 'Blocked words were filtered, and links and numbers are not allowed here',
      'filter.contact': 'Links and numbers are not allowed here, so nobody picks up anyone else\'s number',
      'filter.words': 'Blocked words were filtered',

      'toast.closed': 'The chat closed, finding you someone new.',
      'toast.reported': 'Thanks, the report is logged and the chat is closed. Reports are reviewed and repeat offenders get blocked.',
      'toast.reportedTitle': 'Reported',
      'toast.endedTitle': 'The chat ended',
      'toast.endedText': 'The chat is over.',
      'toast.error': 'Something went wrong, try again.',
      'toast.tryAgain': 'Still connecting… try again in a moment.',
      'toast.offline': 'Not connected to the server right now.',
      'toast.copied': 'Link copied ✅',
      'toast.copyHint': 'Press and hold the link to copy it.',
      'toast.copiedShare': 'Link copied, send it on WhatsApp or Signal.',
      'share.title': 'Talk With Me — private room',
      'share.text': "Come talk to me in the private room"
    }
  };

  function pickLang() {
    try {
      var saved = localStorage.getItem('lang');
      if (saved === 'ar' || saved === 'en') return saved;
    } catch (e) {}
    var list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || 'ar'];
    for (var i = 0; i < list.length; i++) {
      var l = String(list[i] || '').toLowerCase();
      if (l.indexOf('ar') === 0) return 'ar';
      if (l) return 'en';
    }
    return 'ar';
  }

  var lang = pickLang();
  var other = lang === 'ar' ? 'en' : 'ar';

  function t(key, vars) {
    var s = (DICT[lang] && DICT[lang][key]);
    if (s == null) s = (DICT.ar[key] != null ? DICT.ar[key] : key);
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        s = s.replace('{' + k + '}', vars[k]);
      });
    }
    return s;
  }

  function num(n) {
    if (lang !== 'ar') return String(n);
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; });
  }

  function apply(root) {
    root = root || document;
    var i, el;
    var text = root.querySelectorAll('[data-i18n]');
    for (i = 0; i < text.length; i++) {
      el = text[i];
      el.textContent = t(el.getAttribute('data-i18n'));
    }
    var ph = root.querySelectorAll('[data-i18n-ph]');
    for (i = 0; i < ph.length; i++) {
      ph[i].setAttribute('placeholder', t(ph[i].getAttribute('data-i18n-ph')));
    }
    var aria = root.querySelectorAll('[data-i18n-aria]');
    for (i = 0; i < aria.length; i++) {
      aria[i].setAttribute('aria-label', t(aria[i].getAttribute('data-i18n-aria')));
    }
    var title = root.querySelectorAll('[data-i18n-title]');
    for (i = 0; i < title.length; i++) {
      title[i].setAttribute('title', t(title[i].getAttribute('data-i18n-title')));
    }
  }

  function setLang(l) {
    try { localStorage.setItem('lang', l); } catch (e) {}
    location.reload();
  }

  window.I18N = {
    lang: lang,
    other: other,
    t: t,
    num: num,
    apply: apply,
    setLang: setLang,
    toggle: function () { setLang(other); }
  };
  window.t = t;

  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  if (lang === 'en') {
    document.title = 'Talk With Me | Anonymous random chat';
  }
  function boot() {
    apply(document);
    var lbl = document.getElementById('langLabel');
    if (lbl) lbl.textContent = t('lang.switchTo');
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
