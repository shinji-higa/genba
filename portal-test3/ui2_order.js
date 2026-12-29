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
    if (H.classList.contains('u2-folds')) return;   // 折りたたみのある画面は短いので、飛ぶ帯は出さない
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
  /* 折りたたみ（2026-12-25 ④）：もう入っている所（注文書の情報・ダクト仕様）は1行にして、部材をすぐ下に出す。「直す」で今までの欄が開く。
     搬入日は1行で外に出し、空のときは黄色。欄（id・保存・検査）は今のまま。閉じた欄にカーソルが入ったら（入れ忘れの案内など）自動で開く */
  var FOLD = { '注文書の情報': 'info', '伝票情報': 'info', 'ダクト仕様': 'spec' }, folds = [], dRow = null;
  var $ = function (id) { return document.getElementById(id); }, val = function (id) { var e = $(id); return e ? String(e.value || '').trim() : ''; };
  var ons = function (root) { return Array.prototype.map.call(root.querySelectorAll('.chip.on'), function (c) { return c.textContent.trim(); }).filter(Boolean); };
  var md = function (v, w) { var m = v.match(/^(\d+)-(\d+)-(\d+)$/); return m ? (+m[2]) + '/' + (+m[3]) + (w ? '（' + '日月火水木金土'[new Date(+m[1], m[2] - 1, +m[3]).getDay()] + '）' : '') : ''; };
  function txt(el, t) { if (el.textContent !== t) el.textContent = t; }
  function sum() {
    folds.forEach(function (f) {
      var a, b, no = false;
      if (f.k === 'info') { a = val('fSite'); no = !a; if (no) a = '現場名が空です'; b = [val('fOrderer'), $('cDest') ? ons($('cDest')).join('・') : '', md(val('fOrderDate')) && '発注 ' + md(val('fOrderDate')), val('fRoom')].filter(Boolean).join('　'); }
      else { a = ons(f.c).join('・'); no = !a; if (no) a = 'まだ選んでいません'; b = 'ダクト仕様'; }
      var act = document.activeElement; if (act && act !== document.body && act !== f.s && !act.classList.contains('u2-shut') && f.c.contains(act) && !f.c.classList.contains('open')) open(f, true);   // 画面の側がカーソルを入れたとき
      txt(f.a, a); txt(f.b, b); f.s.classList.toggle('no', no);
    });
    if (dRow) { var v = val('fDelivDate'); dRow.classList.toggle('no', !v); txt(dRow.querySelector('b'), v ? '搬入日　' + md(v, 1) : '搬入日を選んでください'); var i = dRow.querySelector('input'), s = $('fDelivDate'); if (i.value !== s.value && document.activeElement !== i) i.value = s.value; if (i.disabled !== s.disabled) i.disabled = s.disabled; }
  }
  function open(f, on) { f.c.classList.toggle('open', on); f.s.setAttribute('aria-expanded', on); }
  function fold() {
    document.querySelectorAll('.col-left > .card').forEach(function (c) {
      var h = c.querySelector(':scope > .card-h'), k = h && FOLD[h.textContent.trim()]; if (!k) return;
      var s = document.createElement('button'); s.type = 'button'; s.className = 'u2-sum'; s.innerHTML = '<span><b></b><small></small></span><u></u>';
      s.lastChild.textContent = '直す';
      var x = document.createElement('button'); x.type = 'button'; x.className = 'u2-shut'; x.textContent = '閉じる'; h.appendChild(x);
      c.insertBefore(s, c.firstChild); c.classList.add('u2-fold');
      var f = { c: c, k: k, s: s, a: s.querySelector('b'), b: s.querySelector('small') }; folds.push(f);
      s.onclick = function () { open(f, true); }; x.onclick = function () { open(f, false); sum(); };
      c.addEventListener('focusin', function (e) { if (e.target !== s && e.target !== x) open(f, true); });
    });
    if (!folds.length) return;
    H.classList.add('u2-folds');
    if ($('fDelivDate')) {
      dRow = document.createElement('label'); dRow.className = 'u2-need'; dRow.innerHTML = '<i class="k-ic" aria-hidden="true"></i><b></b><u></u><input type="date" aria-label="搬入日">'; dRow.querySelector('u').textContent = '選ぶ';
      var last = folds[folds.length - 1].c; last.parentElement.insertBefore(dRow, last.nextSibling);
      var i = dRow.querySelector('input');
      i.onclick = function () { try { i.showPicker(); } catch (e) {} };
      i.onchange = function () { var s = $('fDelivDate'); s.value = i.value; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); sum(); };
    }
    sum(); setInterval(sum, 600);   // 一覧から開いたときなど、画面の側で値が入ることがあるので見直す
  }
  /* 搬入日が空のまま「工場へ提出」を押したら確認を出す。空のままでも提出できる（2026-12-29 ユーザー指示）。6種類の注文書で共通 */
  function dateAsk() {
    var f = window.openSubmit, host = window.HOST; if (typeof f !== 'function' || !$('fDelivDate') || !host || !host.confirm) return;
    window.openSubmit = function () {
      var me = this, a = arguments;
      if (val('fDelivDate') || !window.S || !(S.items || []).length || (window.revLocked && revLocked())) return f.apply(me, a);
      host.confirm('搬入日が空です。このまま提出しますか？', 'このまま提出', '搬入日を入れる').then(function (ok) {
        if (ok) return f.apply(me, a);
        if ($('pvBg') && $('pvBg').classList.contains('open')) closeSheet('pvBg');   // 出来上がりの注文書を見ているとき
        var r = dRow || $('fDelivDate'), i = dRow ? dRow.querySelector('input') : r; r.scrollIntoView({ block: 'center' }); i.focus({ preventScroll: true }); try { i.showPicker(); } catch (e) {}
      });
    };
  }
  function start() {
    fold();
    dateAsk();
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
