/* 注文・書類の画面の新しい見た目（2026-12-24 第2版）。html.ui2 のときだけ各画面の head の script が読む。
   ・上の帯の下に「部分へ飛ぶ帯」（①注文書の情報 ②ダクト仕様 ③部材 …）を出す。押すとその部分へ動く。いま見ている部分は黒くなる
   ・画面の働き（入れる・保存・提出）には触らない。カードの見出し（.card-h）を読むだけ */
(function () {
  if (!document.documentElement.classList.contains('ui2')) return;
  var H = document.documentElement;
  function topH() { var t = document.querySelector('.top'); if (t) H.style.setProperty('--u2TopH', t.offsetHeight + 'px'); }
  function name(h) {
    var el = h.firstElementChild && h.firstElementChild.tagName === 'SPAN' ? h.firstElementChild : h;
    var t = '';
    el.childNodes.forEach(function (n) { if (n.nodeType === 3 || (n.nodeType === 1 && n.tagName === 'SPAN' && el !== h)) t += n.textContent; });
    if (!t.trim()) t = el.textContent;
    return t.replace(/[（(].*$/, '').replace(/\s+/g, ' ').trim().slice(0, 12);
  }
  var bar = null, cards = [], pick = -1;   // pick＝最後に押した・入力した部分（横に2列で並ぶ画面で使う）
  function build() {
    cards = Array.prototype.filter.call(document.querySelectorAll('.card'), function (c) { return !c.closest('.dp') && !c.closest('.sheet') && c.querySelector(':scope > .card-h') && c.offsetParent !== null; });
    var key = cards.map(function (c) { return name(c.querySelector(':scope > .card-h')); }).join('|');
    var host = cards.length ? (cards[0].closest('.col-left') || cards[0].parentElement) : null;
    if (bar && host && bar.parentElement !== host) { bar.remove(); bar = null; }
    if (cards.length < 2) { if (bar) { bar.remove(); bar = null; } return; }
    if (bar && bar.dataset.key === key) return;
    if (!bar) { bar = document.createElement('nav'); bar.id = 'u2Steps'; bar.setAttribute('aria-label', '部分へ移る'); host.insertBefore(bar, host.firstChild); }
    bar.dataset.key = key;
    bar.innerHTML = cards.map(function (c, i) { return '<button type="button" data-i="' + i + '"><i>' + (i + 1) + '</i>' + key.split('|')[i].replace(/[<&>"]/g, '') + '</button>'; }).join('');
    bar.querySelectorAll('button').forEach(function (b) { b.onclick = function () { var c = cards[+b.dataset.i]; pick = +b.dataset.i; spy(); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; });
    spy();
  }
  function spy() {
    if (!bar) return;
    var line = (parseInt(getComputedStyle(H).getPropertyValue('--u2TopH')) || 60) + bar.offsetHeight + 20, on = 0;
    var r = cards.map(function (c) { return c.getBoundingClientRect(); }), best = -1e9;
    r.forEach(function (q, i) { if (q.top <= line && q.top > best + 4) { best = q.top; on = i; } });   // 横に並ぶときは左（番号の若い方）
    var two = r.some(function (q) { return Math.abs(q.left - r[0].left) > 40; }), p = r[pick];
    if (two && p && p.bottom > line && p.top < innerHeight - 80) on = pick;
    bar.querySelectorAll('button').forEach(function (b, i) { var o = i === on; if (b.classList.contains('on') !== o) { b.classList.toggle('on', o); if (o && b.scrollIntoView) bar.scrollLeft = Math.max(0, b.offsetLeft - 40); } });
  }
  // ボタンの先の絵文字を線のアイコンに（仕組みはポータルの ui2.js の ui2Emo を借りる。1か所で直せるように）（2026-12-25）
  var emoBusy = false;
  function emoRun() { emoBusy = false; try { if (parent !== window && parent.ui2Emo) parent.ui2Emo(document); } catch (e) {} }
  function start() {
    emoRun();
    new MutationObserver(function () { if (!emoBusy) { emoBusy = true; requestAnimationFrame(emoRun); } }).observe(document.body, { childList: true, subtree: true, characterData: true });
    topH(); build();
    window.addEventListener('resize', function () { topH(); spy(); });
    document.addEventListener('scroll', function () { spy(); }, true);
    document.addEventListener('focusin', function (e) { var i = cards.findIndex(function (c) { return c.contains(e.target); }); if (i >= 0) { pick = i; spy(); } });
    // カードの出る・消える（種類で中身が変わる画面）に合わせて作り直す。見張りが自分の書いた物で回らないよう、作り直しは間を置く
    var t = 0;
    new MutationObserver(function (ms) {
      if (ms.every(function (m) { return bar && bar.contains(m.target); })) return;
      clearTimeout(t); t = setTimeout(function () { topH(); build(); }, 250);
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
