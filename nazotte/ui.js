/* はじいて君 案A の並べ替え（2026-12-23 ユーザー指示）。今は 試し だけに入る（公開.js の UI_A）。
   ・左の帯：拾い・手拾い入力・見積・見積書・実行予算／新規・開く・保存／登録・集計（拾いの画面だけ）／一番下に 設定（前の「☰ その他」）
   ・上の帯：物件名の細い1行（押すと物件情報）と「保存していない所あり」だけ
   ・拾い：左は図面の一覧と「この図面」（名前・縮尺）。右は「拾う資材｜この図面の拾い」の切り替え。入れる所（工事区分・区分・系統）は右の上。
     拾っている間の操作（立上り・区切る・戻す など）は図面の下に浮かべる。なぞり方は 設定 の「画面・なぞり方の設定」の中
   ・見積・手拾い入力：自前のスクロールバー（⏫ 一番上へ・▲・つまみ・▼・⏬ 一番下へ）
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
  // 会社の設定・客先情報は帯の右に出す。開いている間に帯を押したら、先にその画面の「閉じる」を押す（直しかけがあれば確かめの窓が出て、帯の動きは止める）（2026-12-23）
  rail.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var p = ['shPane', 'kyakuPane', 'setteiPane', 'tankaPane', 'kanriPane'].map($).filter(function (x) { return x && !x.hidden; })[0]; if (!p) return;
    var c = $({ shPane: 'shNo', kyakuPane: 'kyNo', setteiPane: 'stNo', tankaPane: 'tkNo', kanriPane: 'knNo' }[p.id]); if (c) c.click();
    if (p.hidden) return;
    e.stopPropagation(); e.preventDefault();
    // 「保存しないで進む」を押して画面が閉じたら、押したボタンの動きを続ける（もう一度押さなくてよい。「やめる」なら何もしない）
    var m = $('modal'); if (!m || m.hidden || !window.MutationObserver) return;
    var ob = new MutationObserver(function () { if (!m.hidden) return; ob.disconnect(); setTimeout(function () { if (p.hidden) b.click(); }, 30); });
    ob.observe(m, { attributes: true, attributeFilter: ['hidden'] });
  }, true);
  document.body.appendChild(rail);
  var more = $('btnMore'), menu = $('moreMenu');
  if (more) { more.textContent = '設定'; more.title = '客先情報・会社の設定・画面となぞり方・フィードバック'; }
  if ($('btnSettings')) $('btnSettings').textContent = '画面・なぞり方の設定';
  // ログインの確かめが終わるまで、「ログアウト」の場所を空けておく（あとから足されてメニューが動かないように。login.js の addLogoutBtn が入れ替える）
  if (menu && !$('btnLogout') && menu.querySelector('.mVer')) { var ma = document.createElement('button'); ma.id = 'btnLogoutMachi'; ma.type = 'button'; ma.disabled = true; ma.textContent = 'ログアウト'; ma.style.visibility = 'hidden'; menu.insertBefore(ma, menu.querySelector('.mVer')); }
  if (more && menu) more.addEventListener('click', function () {   // 元は上の帯の右の下に出す。帯の横（スマホは上）に出し直す
    if (menu.hidden) return;
    var r = more.getBoundingClientRect(), w = menu.offsetWidth, yoko = r.top > innerHeight - 90 && r.left > 100;
    menu.style.right = menu.style.top = 'auto';   // 下の端を決めて置く。開いたあとで一番上にボタンが足されても（アカウント管理）、ほかのボタンは動かない（2026-12-30）
    if (yoko) { menu.style.left = Math.max(6, innerWidth - w - 6) + 'px'; menu.style.bottom = innerHeight - r.top + 8 + 'px'; }
    else { menu.style.left = (r.right + 8) + 'px'; menu.style.bottom = Math.max(6, innerHeight - r.bottom) + 'px'; }
    menu.style.maxHeight = innerHeight - parseFloat(menu.style.bottom) - 6 + 'px';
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
      right.insertBefore(sel, $('saikin') || $('cats'));   // 入れる所 → 最近使った資材 → 種類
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

  // ---------- 見積・手拾い入力・見積書・実行予算：自前のスクロールバー（2026-12-23 ユーザー「早送りボタンみたいな追加して、ブラウザの専用だったら全く同じの作ればいい」）
  //  上から ⏫（一番上へ）・▲・溝とつまみ・▼・⏬（一番下へ）。ブラウザのスクロールバーと同じ動き（▲▼は押し続けると続けて動く、溝を押すと1画面、つまみは引っぱる）。
  //  元のスクロールバーは ui.css で隠し、その幅だけ右を空ける。スマホの幅（620px以下）は元のまま ----------
  var SV = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="', SE = '"/></svg>';
  var sbar = div('', '<button type="button" data-s="top" title="一番上へ" aria-label="一番上へ">' + SV + 'M5 .5 9.5 4.5H.5zM5 5 9.5 9H.5z' + SE + '</button>' +
    '<button type="button" data-s="up" title="上へ" aria-label="上へ">' + SV + 'M5 2.5 9 7H1z' + SE + '</button><div class="uiSbT"><div class="uiSbK"></div></div>' +
    '<button type="button" data-s="dn" title="下へ" aria-label="下へ">' + SV + 'M5 7.5 9 3H1z' + SE + '</button>' +
    '<button type="button" data-s="bot" title="一番下へ" aria-label="一番下へ">' + SV + 'M5 9.5 9.5 5.5H.5zM5 5 9.5 1H.5z' + SE + '</button>');
  sbar.id = 'uiSB'; sbar.hidden = true; document.body.appendChild(sbar);
  var trk = sbar.querySelector('.uiSbT'), kn = sbar.querySelector('.uiSbK'), cur = null;
  function waku() {   // 今動かしている表の入れ物（見積＝#hjTbl、手拾い入力＝#hjTe、集計＝#sumPane .box、実行予算＝#hjJTbl、見積書＝#hjPages）
    if (innerWidth <= 620) return null;
    if ($('hjMitsu') && !$('hjMitsu').hidden) return $('hjTbl');
    if ($('hjJik') && !$('hjJik').hidden) return $('hjJTbl');
    if ($('hjSho') && !$('hjSho').hidden) return innerWidth > 900 ? $('hjPages') : null;   // 見積書の紙の並び
    if ($('hjSum') && !$('hjSum').hidden) return document.querySelector('#hjSum #sumPane .box');   // 集計
    var t = $('hjTe'); return t && !t.hidden ? t : null;
  }
  function oku() {
    var w = waku(); cur = w; if (!w) { sbar.hidden = true; return; }
    var r = w.getBoundingClientRect(), cs = getComputedStyle(w), bt = parseFloat(cs.borderTopWidth) || 0, bb = parseFloat(cs.borderBottomWidth) || 0, br = parseFloat(cs.borderRightWidth) || 0;
    sbar.hidden = false; sbar.style.top = (r.top + bt) + 'px'; sbar.style.height = Math.max(0, r.height - bt - bb) + 'px'; sbar.style.left = (r.right - br - sbar.offsetWidth) + 'px';
    sbar.style.borderTopRightRadius = w.id === 'hjTbl' ? Math.max(0, (parseFloat(cs.borderTopRightRadius) || 0) - br) + 'px' : '0';
    var can = w.scrollHeight > w.clientHeight + 1; sbar.classList.toggle('dame', !can);
    var th = trk.clientHeight, kh = can ? Math.max(24, th * w.clientHeight / w.scrollHeight) : th;
    kn.style.height = kh + 'px'; kn.style.transform = 'translateY(' + (can ? (th - kh) * w.scrollTop / (w.scrollHeight - w.clientHeight) : 0) + 'px)';
  }
  var kuri = null;   // ▲▼・溝を押し続けたとき
  function tomeru() { if (kuri) { clearTimeout(kuri.t); clearInterval(kuri.i); kuri = null; } }
  function nando(f) { tomeru(); f(); kuri = { t: setTimeout(function () { kuri.i = setInterval(f, 45); }, 350) }; }
  sbar.addEventListener('pointerdown', function (e) {
    var w = cur; if (!w || e.button) return; e.preventDefault();
    var b = e.target.closest('[data-s]'), s = b && b.getAttribute('data-s');
    if (s === 'top' || s === 'bot') { w.scrollTo({ top: s === 'bot' ? w.scrollHeight : 0, behavior: 'smooth' }); return; }
    if (s === 'up' || s === 'dn') { nando(function () { w.scrollBy(0, s === 'dn' ? 40 : -40); }); return; }
    if (e.target === kn) {   // つまみを引っぱる
      var y0 = e.clientY, t0 = w.scrollTop, hi = (w.scrollHeight - w.clientHeight) / Math.max(1, trk.clientHeight - kn.offsetHeight);
      kn.setPointerCapture(e.pointerId); kn.classList.add('on');
      var mv = function (ev) { w.scrollTop = t0 + (ev.clientY - y0) * hi; }, up = function () { kn.classList.remove('on'); kn.removeEventListener('pointermove', mv); kn.removeEventListener('pointerup', up); kn.removeEventListener('pointercancel', up); };
      kn.addEventListener('pointermove', mv); kn.addEventListener('pointerup', up); kn.addEventListener('pointercancel', up); return;
    }
    if (e.target === trk) {   // 溝を押す：つまみに届くまで1画面ずつ
      var y = e.clientY; nando(function () { var k = kn.getBoundingClientRect(); if (y < k.top) w.scrollBy(0, -w.clientHeight * .9); else if (y > k.bottom) w.scrollBy(0, w.clientHeight * .9); else tomeru(); });
    }
  });
  ['pointerup', 'pointercancel', 'blur'].forEach(function (n) { window.addEventListener(n, tomeru); });
  document.addEventListener('scroll', function (e) { if (e.target === cur) oku(); }, { capture: true, passive: true });   // 表を動かしたら、つまみも動かす

  // ---------- ときどき見直す（拾いの数・スクロールバーの場所と長さ） ----------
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
/* 待つ間の字にぐるぐるを付ける（2027-01-02 ユーザー「呼んでいますなどの時は、全部ぐるぐる付けた方がいい」）。
   字の終わりが「〜います…」「読み込み中…」の所を自動で見つけて data-guru を付けるだけ（マークは ui.css の ::after。字・中身・id は変えない）。字が替われば外れる。
   まん中に大きなマークが出る物（保存中・承認の確かめ・物件を開いている間）には付けない。新しい画面でも、待つ間の字を「〜います…」で書けば付く */
(function () {
  'use strict';
  var RE = /(います|読み込み中)(…|\.\.\.)/, OOI = '#hozonW, #kgMark, .yomuOoi, script, style, textarea';
  function miru(el) {   // この要素がじかに持つ字だけを見る
    if (!el || el.nodeType !== 1) return; var m = false, n = el.firstChild;
    for (; n && !m; n = n.nextSibling) m = n.nodeType === 3 && RE.test(n.data);
    if (m && !el.closest(OOI)) el.setAttribute('data-guru', ''); else if (el.hasAttribute('data-guru')) el.removeAttribute('data-guru');
  }
  function naka(el) {   // 足された物の中の字
    if (el.nodeType !== 1 || !RE.test(el.textContent)) return;
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), t; while ((t = w.nextNode())) if (RE.test(t.data)) miru(t.parentNode);
  }
  new MutationObserver(function (l) {
    l.forEach(function (m) { if (m.type === 'characterData') return miru(m.target.parentNode); miru(m.target); Array.prototype.forEach.call(m.addedNodes, naka); });
  }).observe(document.body, { childList: true, characterData: true, subtree: true });
  naka(document.body);
})();
