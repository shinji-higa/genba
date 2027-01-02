/* ============================================================================
 * はじいて君（見積アプリ） — 承認済みの見積の鍵（2026-12-30 ユーザー決定「承認後は全てグレーアウトして、修正するボタン」）
 * Copyright (c) 2026 エクスケアダクト. All rights reserved.
 * 社外秘。許可なく複製・改変・再配布・解析・他システムへの流用を禁じます。
 *
 * 1人目が承認したときから、見積書の中身が変わる所（拾い・手拾い入力・見積・見積書の左の欄・物件情報・登録）を押せなくする。
 * 「修正する」（直せる人ならだれでも）で開く。押しただけでは承認は外れず、中身を変えたときに外れる。
 * 鍵がかかっているかは sho.js の kagi()。ここは見た目と、押せなくする所だけ。
 * 変えても承認が外れない物（書式と色・角印・実行予算の原価・別案・長さと吊り）と、見るだけの操作は OK に書く。
 * ========================================================================== */
(function () {
  'use strict';
  var H = window.HAJIITE, G = H.G, S = window.__hiroi, UI = window.NTSM_UI, SH = window.HAJIITE_SHO, $ = function (id) { return document.getElementById(id); };
  var OKU = ['left', 'right', 'viewWrap', 'hjTe', 'hjMitsu', 'hjSho', 'infoPane', 'btnMaster'];   // 押せなくする所
  var OK = ['.hjKagi button', '.uiRTab button', '#rDock', '#showLen', '#showSize', '#showOther', '#angleStep', '#btnKura', '#kuraBar [data-k=owari]', '#tglLeft', '#tglRight', '#btnFit', '#penKiri button',   // 拾い：見るだけの操作
    '#hjPick', '#hjTree [data-k]:not([data-mv])', '#hjBar [data-a=filter]', '#hjBar [data-a=kake]', '#hjBar [data-a=kan]', '#hjKan *', '#hjMitsu [data-a=yomu]', '#hjMitsu [data-a=yomiM]', '#hjMitsu [data-a=sho]',   // 見積
    '#hjMsg2 button', '#hjJun *', '#hjForm [data-s=shiki]', '#hjForm [data-s=inK]', '#hjForm [data-b=settei]', '#hjTot2 [data-b=zo]', '#hjTot2 [data-b=zi]', '#hjTot2 [data-b=xlsx]', '#hjTot2 [data-b=insatsu]',   // 見積書
    '#infoOk', '#infoFuku', '#infoCancel', '#inTanto', '#inMemo'].join(',');   // 物件情報：担当者とメモは見積書に出ない
  var on = false, obi = {}, t0 = 0;
  [['hiroi', 'viewWrap', 1], ['te', 'hjEnt', 0], ['mitsu', 'hjBar', 0]].forEach(function (x) {   // 知らせの帯（見積書は sho.js の知らせの行に出す）
    var d = document.createElement('div'), m = $(x[1]); d.className = 'hjKagi'; d.hidden = true; d.setAttribute('role', 'status'); if (x[2]) m.append(d); else m.before(d); obi[x[0]] = d;
    d.addEventListener('click', function (e) { var b = e.target.closest('[data-kagi]'); if (b) SH[b.getAttribute('data-kagi')](); });
  });
  /* 拾いの帯は「線に吸い付く」の真横、同じ段に置く（2026-12-30 ユーザー「承認済みは線を引くの真横に付けて。少し邪魔だね」）。
     狭いときは名前を省く。それでも入らない幅（iPad で左右の欄を出したときなど）だけ、下の段に置く */
  function narabu() {
    var w = $('viewWrap'), d = obi.hiroi, R = w.getBoundingClientRect(); if (d.hidden || !R.width) { w.style.removeProperty('--kgH'); return; }
    var l = ['tglLeft', 'btnFit', 'btnHani', 'btnKake', 'penKiri', 'btnKyu', 'tglRight'].map($).filter(function (e) { return e && e.getClientRects().length; }).map(function (e) { return e.getBoundingClientRect(); });
    var ue = R.top + 10, dan = l.filter(function (r) { return r.top < ue + 20 && r.left < R.left + R.width - 60; }), x = Math.max.apply(null, [R.left + 2].concat(dan.map(function (r) { return r.right; }))) + 8 - R.left, haba = R.width - 56 - x;
    d.style.maxWidth = 'none'; d.style.left = '0px'; var na = d.querySelector('.kgNa'); if (na) na.style.display = ''; var iru = d.offsetWidth, naW = na ? na.offsetWidth + 10 : 0, sita = haba < iru - naW;   // 名前を省けば真横に入るなら、真横のまま（全部の名前は、マウスを止めると出る）
    if (na && !sita && haba < iru - naW + 70) na.style.display = 'none';
    var l2 = l.filter(function (r) { return r.top >= ue + 20; }), x2 = l2.length ? Math.max.apply(null, l2.map(function (r) { return r.right; })) + 8 - R.left : 10, y2 = l2.length ? l2[0].top - R.top : 54;
    d.style.left = (sita ? x2 : x) + 'px'; d.style.top = (sita ? y2 : 10) + 'px'; d.style.maxWidth = (sita ? R.width - 10 - x2 : haba) + 'px';
    if (sita) w.style.setProperty('--kgH', (y2 + 44) + 'px'); else w.style.removeProperty('--kgH');   // 下の段に置いたときは、ほかの帯（同じ記号・拾いの帯）をさらに下げる
  }
  new ResizeObserver(narabu).observe($('viewWrap')); new MutationObserver(function () { setTimeout(narabu, 0); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  ['btnHani', 'btnKake', 'btnKyu', 'empty', 'viewWrap'].forEach(function (i) { if ($(i)) new MutationObserver(narabu).observe($(i), { attributes: true, attributeFilter: ['class', 'hidden'] }); });
  /* 物件を開いて、前の見積と承認を確かめている間は、真ん中に読み込みのマーク（2026-12-30 ユーザー）。下の画面は触れる（承認済みの物は、確かめ終わるまで直せない） */
  function mark() {
    var on = SH.tashiChu() || (G.yomi === 'yomu' && !!S.proj.driveId && !window.NTSM_NET.off), w = $('kgMark');
    if (!on) { if (w) w.remove(); return; }
    if (!w) { w = document.createElement('div'); w.id = 'kgMark'; w.setAttribute('role', 'status'); w.innerHTML = '<div class="hzB"><div class="hzL"><img alt="" src="' + UI.esc((document.querySelector('link[rel=icon]') || {}).href || 'icon.png') + '"></div><b></b></div>'; document.body.appendChild(w); }
    var t = SH.tashiChu() ? '承認を確かめています…' : '見積を読んでいます…', b = w.querySelector('b'); if (b.textContent !== t) b.textContent = t;
  }
  function shimeru(el) { if (el.disabled || el.matches(OK)) return; el.disabled = true; el.setAttribute('data-kg', ''); }
  function akeru(r) { var l = r.querySelectorAll('[data-kg]'); if (r.hasAttribute('data-kg')) { r.disabled = false; r.removeAttribute('data-kg'); } l.forEach(function (e) { e.disabled = false; e.removeAttribute('data-kg'); }); }
  function atarashii() { return $('infoTitle').textContent === '新しい物件'; }   // 新しい物件を作る窓は、今の見積と関係ない
  function kakeru(r) { if (r.id === 'infoPane' && atarashii()) return akeru(r); if (r.matches('button')) shimeru(r); r.querySelectorAll('input,select,textarea,button').forEach(shimeru); }
  // 描き直された所・app が押せるように戻した所にも、画面に出る前に掛け直す
  var mo = new MutationObserver(function (l) { if (!on) return; var s = []; l.forEach(function (m) { var r = OKU.map($).find(function (z) { return z && z.contains(m.target); }); if (r && s.indexOf(r) < 0) s.push(r); }); s.forEach(kakeru); });
  OKU.forEach(function (i) { var e = $(i); if (e) mo.observe(e, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'hidden'] }); });
  function dasu() {
    var k = SH.kagi(), h = SH.kagiJi(); mark();
    Object.keys(obi).forEach(function (i) { var d = obi[i]; if (d._h !== h) { d._h = h; d.innerHTML = h; } d.hidden = !h; if (i === 'hiroi') d.title = d.textContent.replace(/(修正する|修正を終わる)$/, '').trim(); }); narabu();
    if (k === on) return; on = k; document.body.classList.toggle('hj-kagi', on);
    if (on) { if (S.hjTomeru) S.hjTomeru(); if (G.nara) { G.nara = false; H.byoga(); } OKU.forEach(function (i) { if ($(i)) kakeru($(i)); }); } else OKU.forEach(function (i) { if ($(i)) akeru($(i)); });
  }
  function shiraseru() { if (Date.now() - t0 > 1500) { t0 = Date.now(); UI.toast('承認されているので直せません。直すときは「修正する」を押してください', true); } }
  function tomeru() { if (!on) return false; shiraseru(); return true; }   // 直す操作の入口で呼ぶ。鍵がかかっていれば知らせて true
  // 手拾い入力の一覧（行を押すと直す）
  $('hjTe').addEventListener('click', function (e) { if (on && e.target.closest('#hjTeList')) { e.stopPropagation(); shiraseru(); } }, true);
  // 図面のファイルを落とす・拾いのキー操作（戻す・進む・立上り・立下り・消す・サイズの切り替え）
  document.addEventListener('drop', function (e) { if (on && e.target.closest && e.target.closest('main')) { e.preventDefault(); e.stopPropagation(); document.querySelectorAll('.drag').forEach(function (x) { x.classList.remove('drag'); }); shiraseru(); } }, true);
  document.addEventListener('keydown', function (e) {
    if (!on || G.tab !== 'hiroi' || !$('modal').hidden || !$('infoPane').hidden || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.ctrlKey ? /^[zy]$/i.test(e.key) : /^(u|d|Delete|Backspace|F9)$/i.test(e.key)) { e.preventDefault(); e.stopPropagation(); shiraseru(); }
  }, true);
  window.HAJIITE_KAGI = { on: function () { return on; }, dasu: dasu, tomeru: tomeru }; dasu();
})();

;(window.HJ_HAN = window.HJ_HAN || {})['kagi.js'] = 'hk20270102-05t01021747';
