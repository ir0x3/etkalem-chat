// تبديل الثيم في صفحات الخصوصية/الشروط (نفس الثيم المحفوظ)
(function () {
  var btn = document.getElementById('themeBtn');
  var label = document.getElementById('themeLabel');
  var THEME_COLOR = { warm: '#f7f1e6', neon: '#090b16' };
  function apply(name) {
    document.documentElement.dataset.theme = name;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_COLOR[name]);
    if (label) label.textContent = name === 'neon' ? 'فاتح' : 'ليلي';
  }
  var saved = 'warm';
  try { saved = localStorage.getItem('etkalem-theme') === 'neon' ? 'neon' : 'warm'; } catch (e) {}
  apply(saved);
  if (btn) btn.addEventListener('click', function () {
    var next = document.documentElement.dataset.theme === 'neon' ? 'warm' : 'neon';
    apply(next);
    try { localStorage.setItem('etkalem-theme', next); } catch (e) {}
  });
})();
