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
      'home.privacy': 'الرسايل بتتمسح بعد ٢٤ ساعة، والبلاغات بنحتفظ بيها ٧ أيام، وعنوان الشبكة بيتخزن مشفّر (hash) للحد من الإساءة — العنوان نفسه بنحتفظ بيه بس طول ما فيه حظر شغال، وبيتمسح أول ما الحظر يخلص.',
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
      'feat1.t': 'مجهول من غير حساب',
      'feat1.d': 'مفيش حسابات ولا صور. الاسم اختياري، ولو كتبته الطرف التاني بيشوفه',
      'feat2.t': 'غيّر اللي بتكلمه في أي وقت',
      'feat2.d': 'مش عاجبك؟ اضغط «شخص جديد» ونجيبلك حد تاني',
      'feat3.t': 'إبلاغ فوري',
      'feat3.d': 'اضغط «إبلاغ» والمحادثة بتتقفل على طول',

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
      'chat.nextTitle': 'تجيب حد جديد بدل اللي بتكلمه',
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
      'privacy.note': 'الموقع شغال على استضافة Render وقاعدة بيانات Neon — الشركتين دول بيشغّلوا الخدمة وبيعالجوا البيانات عشان الموقع يشتغل. دلوقتي مفيش تحليلات ولا إعلانات ولا تتبّع، ومفيش بيع بيانات لحد؛ لو الحالة دي اتغيرت هنحدّث الصفحة دي قبل ما نطبّق التغيير.',

      'how.title': 'إزاي بيشتغل؟',
      'how.1': 'دوس «ابدأ محادثة عشوائية» وهندورلك على حد متاح دلوقتي.',
      'how.2': 'أول ما حد ييجي، المحادثة تفتح على طول وتبدأوا تتكلموا.',
      'how.3': 'لو حد خرج أو ضغط «شخص جديد»، اللي بعده في الطابور بياخد مكانه.',
      'how.4': 'الكلام المسيء بيتنقح تلقائي، واللينكات والأرقام مش بتتبعت.',
      'how.5': 'أي وقت: «شخص جديد» تجيب حد تاني، و«إبلاغ» بينهي المحادثة ويسجلها للمراجعة.',
      'how.6': 'عايز تكلم صاحبك؟ «اعمل غرفة خاصة وابعت اللينك» — شخصين بس، ومن غير طابور.',
      'how.hint': 'مفيش حسابات. نص الرسايل بيتخزن ٢٤ ساعة بس وبعدها بيتمسح أوتوماتيك، والبلاغات هي اللي بتتسجل للمراجعة.',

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
      'state.waiting': 'لسه بندور… {n} ثانية',
      'state.noOne': 'مفيش حد متاح غيرك دلوقتي. سيب الصفحة مفتوحة وهنجيبلك حد أول ما ييجي، أو ابعت لينك غرفة خاصة لحد تعرفه.',
      'state.privateNow': 'اعمل غرفة خاصة دلوقتي',
      'state.privateGone': 'اللينك ده مابقاش شغال — الغرفة اتقفلت أو قعدت فاضية كتير. اعمل غرفة جديدة وابعت اللينك تاني.',
      'state.privateFull': 'الغرفة دي فيها شخصين خلاص. اعمل غرفة جديدة وابعت اللينك لحد تاني.',

      'sys.matched': 'اتوصلت بشخص جديد. خليك محترم، ولو مش مرتاح اضغط «شخص جديد» أو «إبلاغ».',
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
      'tp.title': 'شروط الاستخدام',
      'tp.updated': 'آخر تحديث: ديسمبر ٢٠٢٦',
      'tp.h1': 'الموقع ده إيه',
      'tp.p1': 'Talk With Me موقع مجاني بيوصّل شخصين مش عارفين بعض في محادثة نصية. الدخول من غير حساب ولا بيانات شخصية.',
      'tp.h2': 'اللي مسموح',
      'tp.p2': 'اتكلم في أي حاجة تحبها، بشرط إنك تحترم اللي قدامك. كل واحد مسؤول عن كلامه.',
      'tp.h3': 'اللي ممنوع',
      'tp.li1': 'السب والإهانة والتحرش بأي شكل.',
      'tp.li2': 'التهديد أو التحريض على العنف.',
      'tp.li3': 'مضايقة حد أو مطاردته أو محاولة معرفة بياناته الشخصية.',
      'tp.li4': 'نشر روابط أو أرقام تليفونات أو أي بيانات تواصل — الموقع بيشيلها أوتوماتيك.',
      'tp.li5': 'محتوى جنسي أو أي حاجة مخالفة للقانون.',
      'tp.li6': 'سبام أو رسايل آلية أو محاولة إغراق الموقع.',
      'tp.li7': 'أي محاولة للتلاعب بالسيرفر أو تجاوز حدود الاستخدام.',
      'tp.h4': 'البلاغات والحظر',
      'tp.p4': 'لو حسّيت إن حد بيتجاوز، اضغط «إبلاغ» والمحادثة بتتقفل في نفس اللحظة وبتتسجل للمراجعة. البلاغات بتتراجع، واللي بيكرر بيتمنع من الدخول. تقدر كمان تعمل غرفة خاصة وتبعت اللينك لحد تعرفه، والغرفة بتقفل لوحدها لو فضلت فاضية فترة.',
      'tp.h5': 'الخدمة «زي ما هي»',
      'tp.p5': 'الموقع مجاني وبيتقدم من غير أي ضمانات. ممكن يتوقف مؤقتًا للصيانة أو لأي سبب تقني، وممكن المحادثة تتقطع. إحنا مش مسؤولين عن أي حاجة بتحصل بره الموقع، ولا عن أي محتوى بيقوله المستخدمين.',
      'tp.h6': 'السن',
      'tp.p6': 'الموقع للبالغين. لو إنت تحت ١٨ سنة، لازم تستخدمه بموافقة ولي أمرك.',
      'tp.h7': 'تغييرات',
      'tp.p7': 'ممكن نحدّث الشروط دي، وآخر تحديث دايمًا مكتوب فوق. الاستمرار في استخدام الموقع معناه إنك موافق على النسخة الحالية.',
      'pp.title': 'سياسة الخصوصية',
      'pp.updated': 'آخر تحديث: ديسمبر ٢٠٢٦',
      'pp.h1': 'مفيش حسابات ولا تسجيل',
      'pp.p1': 'مفيش تسجيل ولا إيميل ولا رقم تليفون ولا صورة. اللي بتكتبه مش مربوط بحساب، واللي بتتكلم معاه مش عارف مين إنت — إلا لو إنت كتبت اسم في خانة الاسم الاختيارية، ساعتها هو اللي بيظهرله.',
      'pp.h2': 'بنحتفظ بإيه ولمدة قد إيه',
      'pp.li1': '<b>نص الرسايل:</b> بيتخزن لمدة <b>٢٤ ساعة</b> وبعدها بيتمسح أوتوماتيك. السبب إننا نراجع لو حد أبلغ عن إساءة.',
      'pp.li2': '<b>البلاغات:</b> البلاغ نفسه وآخر الرسايل اللي حواليه بيتحفظوا لمدة <b>٧ أيام</b> وبعدها بيتشالوا.',
      'pp.li3': '<b>الغرف:</b> بيانات بسيطة (متى فتحت، وعدد الرسايل) بدون محتوى، وبتتشال بعد <b>٣٠ يوم</b>.',
      'pp.li4': '<b>عنوان الشبكة (IP):</b> في الاستخدام العادي بيتخزن <b>مشفّر</b> (hash) ومش بنقدر نرجّعه، وبيتستخدم للحد من السبام. الاستثناء الوحيد: لما بنحظر عنوان، بنحتفظ بالعنوان نفسه عشان الحظر يتنفّذ، وبيتمسح أوتوماتيك أول ما الحظر يخلص.',
      'pp.li5': '<b>أرقام عامة:</b> عدد الرسايل والزوار في اليوم — أرقام بس، من غير أي محتوى.',
      'pp.h3': 'مين بيشغّل الموقع',
      'pp.p3': 'الموقع شغال على استضافة <b>Render</b> وقاعدة بيانات <b>Neon</b>. الشركتين دول بيشغّلوا الخدمة وبيعالجوا البيانات عشان الموقع يشتغل، ومش بيستخدموها في حاجة تانية من عندنا.',
      'pp.h4': 'مفيش تحليلات ولا إعلانات',
      'pp.p4': 'دلوقتي مفيش تتبّع ولا إعلانات ولا بيع بيانات، والبيانات بتوصل بس للشركات اللي بتشغّل الخدمة (Render وNeon). لو أضفنا تحليلات في المستقبل، الصفحة دي هتتحدّث الأول والتفاصيل هتتكتب هنا.',
      'pp.h5': 'مين يقدر يشوف البيانات',
      'pp.p5': 'صاحب الموقع بس، من لوحة تحكم محمية بكلمة سر، وبيقدر يشوف البلاغات وآخر الرسايل المرتبطة بيها عشان يراجع الشكاوى. مفيش حد تاني بيقرأ المحادثات.',
      'pp.h6': 'حاجات مهمة تعرفها',
      'pp.p6': 'إحنا مش بنقدر نمنع حد إنه يعمل سكرين شوت للمحادثة من عنده. ولو إنت شاركت لينك غرفة خاصة مع حد، اللي معاه اللينك يقدر يدخل الغرفة طول ما هي مفتوحة.',
      'pp.h7': 'لو عندك سؤال',
      'pp.p7': 'تقدر تتواصل معانا من صفحة الموقع، وهنرد على أي سؤال عن الخصوصية.',
      'pp.home': 'الرئيسية',
      'pp.terms': 'شروط الاستخدام',
      'pp.back': 'رجوع للموقع',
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
      'home.privacy': 'Messages are deleted after 24 hours, reports are kept for 7 days, and your IP address is stored hashed for abuse prevention. We keep the raw address only while a block is active, and delete it when the block ends.',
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
      'feat1.t': 'Anonymous, no account',
      'feat1.d': 'No accounts, no photos. The name is optional, and if you type one the other person sees it',
      'feat2.t': 'Switch to someone else any time',
      'feat2.d': 'Not feeling it? Press "New person" and we will find you someone else',
      'feat3.t': 'Instant report',
      'feat3.d': 'Press "Report" and the chat ends right away',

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
      'chat.nextTitle': 'Get a new person instead of this one',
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
      'privacy.note': 'The site runs on Render for hosting and Neon for the database — those two companies run the service and process the data so the site can work. Right now there are no analytics, no ads and no tracking, and no data is sold to anyone; if that changes we will update this page before applying the change.',

      'how.title': 'How does it work?',
      'how.1': 'Press "Start a random chat" and we look for someone free right now.',
      'how.2': 'The moment someone arrives the chat opens and you start talking.',
      'how.3': 'If someone leaves or presses "New person", the next person in the queue takes their place.',
      'how.4': 'Abusive words get filtered automatically, and links and phone numbers are not sent.',
      'how.5': 'Any time: "New person" for someone else, "Report" to end the chat and log it for review.',
      'how.6': 'Want to talk to a friend? "Make a private room and share the link" — two people only, no queue.',
      'how.hint': 'No accounts. Message text is kept for 24 hours and then deleted automatically; reports are what get logged for review.',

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
      'state.waiting': 'Still looking… {n}s',
      'state.noOne': 'Nobody else is free right now. Leave this page open and we will connect you the moment someone arrives, or send a private room link to someone you know.',
      'state.privateNow': 'Make a private room now',
      'state.privateGone': 'This link no longer works — the room was closed or sat empty too long. Make a new room and send the link again.',
      'state.privateFull': 'That room already has two people. Make a new room and send the link to someone else.',

      'sys.matched': 'You are connected to someone new. Be decent, and if you are not comfortable press "New person" or "Report".',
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
      'tp.title': 'Terms of use',
      'tp.updated': 'Last updated: December 2026',
      'tp.h1': 'What this site is',
      'tp.p1': 'Talk With Me is a free site that puts two people who do not know each other into a text chat. No account and no personal details needed to get in.',
      'tp.h2': 'What is allowed',
      'tp.p2': 'Talk about anything you like, as long as you respect the person in front of you. Everyone is responsible for their own words.',
      'tp.h3': 'What is not allowed',
      'tp.li1': 'Insults, abuse or harassment of any kind.',
      'tp.li2': 'Threats or calling for violence.',
      'tp.li3': 'Bothering someone, following them around, or trying to find out their personal details.',
      'tp.li4': 'Posting links, phone numbers or any contact details — the site strips them automatically.',
      'tp.li5': 'Sexual content or anything illegal.',
      'tp.li6': 'Spam, automated messages, or trying to flood the site.',
      'tp.li7': 'Any attempt to tamper with the server or get around the usage limits.',
      'tp.h4': 'Reports and blocking',
      'tp.p4': 'If someone crosses the line, press "Report": the chat closes on the spot and is logged for review. Reports are reviewed and repeat offenders are blocked. You can also make a private room and send the link to someone you know; the room closes on its own if it sits empty.',
      'tp.h5': 'The service "as is"',
      'tp.p5': 'The site is free and comes with no guarantees. It may go down for maintenance or for technical reasons, and a chat may drop. We are not responsible for anything that happens outside the site, or for anything users say.',
      'tp.h6': 'Age',
      'tp.p6': 'The site is for adults. If you are under 18, you need a parent or guardian to agree to you using it.',
      'tp.h7': 'Changes',
      'tp.p7': 'We may update these terms, and the last update date is always at the top. Carrying on using the site means you accept the current version.',
      'pp.title': 'Privacy policy',
      'pp.updated': 'Last updated: December 2026',
      'pp.h1': 'No accounts, no sign-up',
      'pp.p1': 'No sign-up, no email, no phone number, no photo. What you write is not tied to an account, and the person you are talking to does not know who you are — unless you type a name in the optional name field, and then that is what they see.',
      'pp.h2': 'What we keep, and for how long',
      'pp.li1': '<b>Message text:</b> kept for <b>24 hours</b> and then deleted automatically. The reason is so we can look into it if someone reports abuse.',
      'pp.li2': '<b>Reports:</b> the report itself and the last messages around it are kept for <b>7 days</b> and then removed.',
      'pp.li3': '<b>Rooms:</b> simple data (when a room opened, how many messages) with no content, removed after <b>30 days</b>.',
      'pp.li4': '<b>IP address:</b> in normal use it is stored <b>hashed</b> and we cannot turn it back into an address; it is used to limit spam. The one exception is when we block an address: we keep the address itself so the block works, and it is deleted automatically when the block ends.',
      'pp.li5': '<b>General numbers:</b> message and visitor counts per day — numbers only, no content.',
      'pp.h3': 'Who runs the site',
      'pp.p3': 'The site runs on <b>Render</b> for hosting and <b>Neon</b> for the database. Those two companies run the service and process the data so the site works, and do not use it for anything else on our behalf.',
      'pp.h4': 'No analytics, no ads',
      'pp.p4': 'Right now there is no tracking, no ads and no selling of data, and data reaches only the companies running the service (Render and Neon). If we add analytics in the future, this page will be updated first and the details written here.',
      'pp.h5': 'Who can see the data',
      'pp.p5': 'The site owner only, through a password-protected dashboard, and only to review reports and the last messages attached to them. Nobody else reads conversations.',
      'pp.h6': 'Things worth knowing',
      'pp.p6': 'We cannot stop someone taking a screenshot of a chat on their own device. And if you share a private room link, whoever has the link can join that room while it is open.',
      'pp.h7': 'If you have a question',
      'pp.p7': 'You can get in touch through the site, and we will answer any question about privacy.',
      'pp.home': 'Home',
      'pp.terms': 'Terms of use',
      'pp.back': 'Back to the site',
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
    var html = root.querySelectorAll('[data-i18n-html]');
    for (i = 0; i < html.length; i++) {
      html[i].innerHTML = t(html[i].getAttribute('data-i18n-html'));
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
  if (lang === 'en' && document.getElementById('screen-home')) {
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
