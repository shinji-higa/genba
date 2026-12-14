// 説明書の言葉の切り替え（日本語・スペイン語）。元：取扱説明書/Web_説明書/切り替え.js → 公開先：/setsumei/lang.js
// 決め方：URLの ?l=es・?l=ja → 前に選んだ言葉 → ポータルの言葉 → 端末の言葉。ポータルの言葉（portalLang）は読むだけで変えない
(function () {
  var d = document, h = d.documentElement, K = 'setsumeiLang', get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var put = function (v) { try { localStorage.setItem(K, v); } catch (e) {} }, q = (/[?&]l=(es|ja)\b/.exec(location.search) || [])[1]; if (q) put(q);
  var ja = d.title, now = q || get(K) || get('portalLang') || (/^es/i.test(navigator.language || '') ? 'es' : 'ja');
  var mark = function () { d.querySelectorAll('[data-set]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-set') === now); }); };
  var set = function (l) { now = l === 'es' ? 'es' : 'ja'; h.lang = now; h.classList.toggle('es', now === 'es'); d.title = now === 'es' ? h.getAttribute('data-t') || ja : ja; mark(); };
  set(now); d.addEventListener('DOMContentLoaded', mark);
  // 切り替えても、読んでいた見出しの所をそのまま出す
  var heads = function () { return Array.prototype.slice.call(d.querySelectorAll('[data-l="' + now + '"] h1,[data-l="' + now + '"] h2,[data-l="' + now + '"] h3')); };
  d.addEventListener('click', function (v) { var b = v.target.closest && v.target.closest('[data-set]'); if (!b) return; var l = b.getAttribute('data-set'); if (l === now) return put(l);
    var i = -1, y = 0; heads().forEach(function (x, k) { var t = x.getBoundingClientRect().top; if (t < 140) { i = k; y = t; } }); put(l); set(l);
    var x = scrollY > 80 && i >= 0 && heads()[i]; if (x) scrollBy(0, x.getBoundingClientRect().top - Math.max(y, 70)); });
})();
