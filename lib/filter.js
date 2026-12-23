'use strict';
// فلتر الكلام + الروابط والأرقام. بسيط ومقصود: بيمسك الحاجات الواضحة
// وبيمنع نشر اللينكات وأرقام التليفونات، وده اللي بيحوّل الشات المجهول لسوق إعلانات.

const BAD_WORDS = [
  // مصري / عربي
  'كس', 'كسم', 'كسمك', 'كسختك', 'شرموط', 'شرموطه', 'شراميط', 'عرص', 'عرصه',
  'خول', 'خولات', 'طيز', 'زب', 'زبر', 'نيك', 'متناك', 'منيك', 'قحب', 'قحبه',
  'قحاب', 'لبوه', 'لبوات', 'سرمحه', 'منيوك', 'خرا', 'خره', 'زانيه', 'عاهر',
  'عاهره', 'حشرات', 'معرص', 'كلكع', 'بتتناك',
  // إنجليزي
  'fuck', 'fucking', 'fucked', 'motherfucker', 'shit', 'bullshit', 'bitch',
  'bitches', 'asshole', 'dick', 'pussy', 'cunt', 'whore', 'slut', 'porn',
  'faggot', 'nigger', 'nigga', 'retard', 'rape', 'rapist', 'sex', 'sexy',
];

const SUFFIXES = ['', 'ك', 'ه', 'ي', 'ا', 'و', 'ات', 'ين', 'ون', 'وا', 'ها', 'هم', 'نا', 'م'];

const LINK_PATTERNS = [
  /(?:https?:\/\/|www\.)\S+/gi,
  /\b[a-z0-9][a-z0-9-]{0,40}\.(?:com|net|org|io|me|co|link|xyz|info|site|online|app|tv|live|store|shop)\b\S*/gi,
  /(?:t\.me|wa\.me|telegram|whatsapp|تلجرام|تليجرام|واتساب|واتس|تيليجرام)\S*/gi,
];

const PHONE_PATTERN = /(?:\+?\d[\d\s\-().]{7,}\d)/g;

// توحيد الحروف عشان الناس اللي بتكتب بالعامية أو بتبدّل الحروف
function normalize(word) {
  return word
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640\u200b-\u200f]/g, '') // تشكيل + تطويل + محارف مخفية
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ىي]/g, 'ي')
    .replace(/[ةه]/g, 'ه')
    .replace(/[ؤئء]/g, 'ء')
    .replace(/(.)\1{2,}/g, '$1$1'); // كسمممم -> كسمم
}

const BAD_SET = new Set();
for (const w of BAD_WORDS) {
  for (const suf of SUFFIXES) BAD_SET.add(normalize(w + suf));
}

function isBadToken(token) {
  const n = normalize(token);
  if (!n) return false;
  if (BAD_SET.has(n)) return true;
  // كسمم / كسميييين
  const collapsed = n.replace(/(.)\1+/g, '$1');
  if (BAD_SET.has(collapsed)) return true;
  return false;
}

function maskWord(len) {
  return '*'.repeat(Math.max(3, Math.min(len, 8)));
}

function clean(raw, opts = {}) {
  const flags = { profanity: 0, links: 0, phones: 0 };
  const useProfanity = opts.profanity !== false;
  let text = String(raw == null ? '' : raw)
    .replace(/[\u200b-\u200f\u202a-\u202e]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!text) return { text: '', flags, changed: false };

  // 1) الروابط
  for (const re of LINK_PATTERNS) {
    text = text.replace(re, () => {
      flags.links++;
      return '•••';
    });
  }
  // 2) الأرقام الطويلة (تليفونات)
  text = text.replace(PHONE_PATTERN, (m) => {
    if (m.replace(/\D/g, '').length < 8) return m;
    flags.phones++;
    return '•••';
  });
  // 3) السباب (ممكن يتقفل من لوحة التحكم)
  if (!useProfanity) return { text: text.slice(0, 400), flags, changed: flags.links + flags.phones > 0 };
  text = text.replace(/[\p{L}\p{N}]+/gu, (word) => {
    if (!isBadToken(word)) return word;
    flags.profanity++;
    return maskWord(word.length);
  });

  return {
    text: text.slice(0, 400),
    flags,
    changed: flags.profanity + flags.links + flags.phones > 0,
  };
}

module.exports = { clean, normalize };
