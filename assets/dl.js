/* عدّاد التنزيلات: يقرأ /api/downloads ويعبّي أي عنصر فيه data-dl="tv|lg|total".
   العنصر يبقى مخفي لو الرقم أقل من DL_MIN أو لو الطلب فشل (مثل نسخة GitHub Pages). */
(function () {
  var DL_MIN = 50;
  var els = document.querySelectorAll('[data-dl]');
  if (!els.length || !window.fetch) return;
  fetch('/api/downloads', { credentials: 'omit' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d) return;
      els.forEach(function (el) {
        var n = d[el.getAttribute('data-dl')];
        if (typeof n !== 'number' || n < DL_MIN) return;
        var b = el.querySelector('b') || el;
        b.textContent = n.toLocaleString('ar-SA');
        el.hidden = false;
      });
    })
    .catch(function () {});
})();
