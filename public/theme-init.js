// بيطبّق الثيم المحفوظ قبل ما الصفحة ترسم، عشان مفيش وميض ولا شريط بلون غلط
(function () {
  try {
    var saved = localStorage.getItem('etkalem-theme');
    if (saved === 'neon' || saved === 'warm') document.documentElement.dataset.theme = saved;
    var theme = document.documentElement.dataset.theme === 'neon' ? 'neon' : 'warm';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'neon' ? '#090b16' : '#f7f1e6');
  } catch (e) {}
})();
