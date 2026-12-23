// بيطبّق الثيم المحفوظ قبل ما الصفحة ترسم، عشان مفيش وميض
(function () {
  try {
    var saved = localStorage.getItem('etkalem-theme');
    if (saved === 'neon' || saved === 'warm') document.documentElement.dataset.theme = saved;
  } catch (e) {}
})();
