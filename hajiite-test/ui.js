/* はじいて君 案A の並べ替え（2026-12-23 ユーザー指示）。今は 試し だけに入る（公開.js の UI_A）。
   ・左の帯：拾い・手拾い入力・見積・見積書・実行予算／新規・開く・保存／登録・集計（拾いの画面だけ）／一番下に 設定（前の「☰ その他」）
   ・上の帯：物件名の細い1行（押すと物件情報）と「保存していない所あり」だけ
   ・拾い：左は図面の一覧と「この図面」（名前・縮尺）。右は「拾う資材｜この図面の拾い」の切り替え。入れる所（工事区分・区分・系統）は右の上。
     拾っている間の操作（立上り・区切る・戻す など）は図面の下に浮かべる。なぞり方は 設定 の「画面・なぞり方の設定」の中
   ・見積・手拾い入力：表の右下に「一番上へ」「一番下へ」の矢印
   ボタン・欄は元の物を動かすだけ（id も動きも同じ）。なぞって君の元のファイルは変えない */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); };
  var nav = $('hjNav'); if (!nav || $('uiRail')) return;
  function div(c, h) { var d = document.createElement('div'); if (c) d.className = c; if (h) d.innerHTML = h; return d; }
  function put(box, ids) { ids.forEach(function (i) { if ($(i)) box.appendChild($(i)); }); return box; }

  // ---------- 左の帯 ----------
  var rail = document.createElement('nav'); rail.id = 'uiRail';
  rail.appendChild(div('uiLogo'));
  rail.appendChild(nav);
  rail.appendChild(put(div('uiG uiF'), ['btnNew', 'btnOpen', 'btnSave']));
  rail.appendChild(put(div('uiG uiH'), ['btnMaster', 'btnSum']));
  rail.appendChild(div('uiSp'));
  rail.appendChild(put(div('uiG uiS'), ['btnMore']));
  document.body.appendChild(rail);
  var more = $('btnMore'), menu = $('moreMenu');
  if (more) { more.textContent = '設定'; more.title = '客先情報・会社の設定・画面となぞり方・フィードバック'; }
  if ($('btnSettings')) $('btnSettings').textContent = '画面・なぞり方の設定';
  if (more && menu) more.addEventListener('click', function () {   // 元は上の帯の右の下に出す。帯の横（スマホは上）に出し直す
    if (menu.hidden) return;
    var r = more.getBoundingClientRect(), h = menu.offsetHeight, w = menu.offsetWidth, yoko = r.top > innerHeight - 90 && r.left > 100;
    menu.style.right = 'auto';
    if (yoko) { menu.style.left = Math.max(6, innerWidth - w - 6) + 'px'; menu.style.top = Math.max(6, r.top - h - 8) + 'px'; }
    else { menu.style.left = (r.right + 8) + 'px'; menu.style.top = Math.max(6, Math.min(r.bottom - h, innerHeight - h - 6)) + 'px'; }
  });

  // ---------- 拾い：左 ----------
  var left = $('left'), right = $('right');
  if (left && $('drawBox') && $('scaleBox')) {
    left.insertBefore($('drawBox'), $('scaleBox'));   // この図面（名前）→ 縮尺 の順に1枚に見せる
    var cal = $('btnCalib'), sh = $('scaleBox').querySelector('.hint'); if (cal && sh) cal.title = sh.textContent;
  }
  // なぞり方 → 設定（画面・なぞり方の設定）の一番上
  var opt = left && left.querySelector('.optBox'), sp = $('setPane');
  if (opt && sp) { var sb = sp.querySelector('.box'), sbd = $('setBody'); sb.insertBefore(opt, sbd || null); }

  // ---------- 拾い：右（拾う資材｜この図面の拾い） ----------
  if (right && $('rbar')) {
    var sel = $('selBox');
    if (sel) {
      right.insertBefore(sel, $('cats'));
      var row = sel.querySelector('.row'); if (row) { row.textContent = '入れる所'; var ed = $('btnSelEdit'); if (ed) { ed.textContent = '名前を直す'; row.appendChild(ed); } }
    }
    var tabs = div('uiRTab', '<button type="button" data-rt="1" class="on">拾う資材</button><button type="button" data-rt="2">この図面の拾い<span id="uiRN"></span></button>');
    $('rbar').insertBefore(tabs, $('rDock'));
    var rtab = function (n) { right.classList.toggle('uiT2', n === 2); Array.prototype.forEach.call(tabs.children, function (b) { b.classList.toggle('on', +b.getAttribute('data-rt') === n); }); };
    tabs.addEventListener('mousedown', function (e) { e.stopPropagation(); });   // 帯をつまんで動かす動きにしない
    tabs.addEventListener('click', function (e) { var b = e.target.closest('[data-rt]'); if (b) rtab(+b.getAttribute('data-rt')); });
    var st = $('btnStart');   // 一覧から「直す」を押したら、拾う資材の方に戻す
    if (st && window.MutationObserver) new MutationObserver(function () { if (/^選んだ拾いを/.test(st.textContent)) rtab(1); }).observe(st, { childList: true, characterData: true, subtree: true });
  }
  // 拾っている間の操作は図面の下に浮かべる
  var vb = right && right.querySelector('.vbtns'), vw = $('viewWrap');
  if (vb && vw) {
    vw.appendChild(vb);
    [['btnUp', '立上り', 'U'], ['btnDown', '立下り', 'D'], ['btnBreak', '区切る', 'Esc'], ['btnStop', '終わる', ''], ['btnUndo', '戻す', 'Ctrl+Z'], ['btnRedo', '進む', 'Ctrl+Y'], ['btnDelSeg', '消す', 'Delete']].forEach(function (x) {
      var b = $(x[0]); if (!b) return; b.title = b.textContent.trim(); b.innerHTML = x[1] + (x[2] ? '<small>' + x[2] + '</small>' : '');
    });
  }

  // ---------- 見積・手拾い入力：一番上へ・一番下へ ----------
  var jp = div('', '<button type="button" data-j="0" title="一番上へ" aria-label="一番上へ"></button><button type="button" data-j="1" title="一番下へ" aria-label="一番下へ"></button>'); jp.id = 'uiJump'; jp.hidden = true;
  document.body.appendChild(jp);
  function waku() {   // 今動かしている表の入れ物
    if ($('hjMitsu') && !$('hjMitsu').hidden) return $('hjTbl');
    var t = $('hjTe'); if (!t || t.hidden) return null;
    if (t.scrollHeight > t.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(t).overflowY)) return t;
    return document.scrollingElement;
  }
  jp.addEventListener('click', function (e) { var b = e.target.closest('[data-j]'), w = waku(); if (!b || !w) return; w.scrollTo({ top: b.getAttribute('data-j') === '1' ? w.scrollHeight : 0, behavior: 'smooth' }); });
  function oku() {
    var w = waku(); if (!w || w.scrollHeight <= w.clientHeight + 40) { jp.hidden = true; return; }
    var r = w === document.scrollingElement ? { right: innerWidth, bottom: innerHeight } : w.getBoundingClientRect(), rr = rail.getBoundingClientRect(), soko = Math.min(r.bottom, innerHeight);
    if (rr.top > innerHeight / 2) soko = Math.min(soko, rr.top);   // スマホ：下の帯の上
    jp.hidden = false; jp.style.right = (innerWidth - Math.min(r.right, innerWidth) + 22) + 'px'; jp.style.bottom = (innerHeight - soko + 16) + 'px';
  }

  // ---------- ときどき見直す（拾いの数・矢印の場所） ----------
  function mawari() {
    oku();
    var n = $('listCount'), un = $('uiRN'); if (n && un) { var m = n.textContent.match(/\d+/); un.textContent = m ? ' ' + m[0] : ''; }
  }
  nav.addEventListener('click', function () { setTimeout(mawari, 60); });
  window.addEventListener('resize', mawari);
  setInterval(mawari, 700);
  mawari();
  document.body.classList.add('uiA');
})();
