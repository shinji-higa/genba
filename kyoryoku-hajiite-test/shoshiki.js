// 自社の書式を追加するお願い（会社の設定の「見積書の書式と色」。2026-12-30 ユーザー決定）
// 今使っている見積書のファイルを入れて送ると、フィードバックの表とチャットに届き、こちらで書式を作る。1つの会社に2個まで（お願い中も数える。サーバーも同じように断る＝gas-hajiite 共通.js の skOkuru_）
(function (root) {
  'use strict';
  var H = root.HAJIITE, UI = root.NTSM_UI, $ = function (id) { return document.getElementById(id); }, e = UI.esc;
  var KATA = ['xlsx', 'xlsm', 'xls', 'docx', 'doc', 'pdf', 'jpg', 'jpeg', 'png', 'heic', 'webp'], EXCEL = /\.(xlsx|xlsm|xls)$/i, KAZU = 5, OKISA = 20 * 1024 * 1024;
  var ST = { x: null, el: null, miru: false, fl: [], i: '', okuri: false };   // x＝サーバーの控え { max, l }（読めなければ null）、fl＝入れたファイル、i＝送る印（つながらずに送り直しても2個にならないように）

  // 会社の設定の中の欄
  function ran(el, miru) {
    ST.el = el; ST.miru = miru; if (!el) return;
    var x = ST.x, l = x ? x.l : [], machi = l.filter(function (y) { return !y.k; }), ippai = !!x && l.length >= x.max, hi = function (t) { var d = new Date(t + 9 * 3600000); return (d.getUTCMonth() + 1) + '/' + d.getUTCDate(); };
    el.innerHTML = '<button type="button" class="b" id="skTasu"' + (miru || ippai ? ' disabled' : '') + '>＋ 自社の書式を追加</button><p class="hint">' +
      (machi.length ? '<b>お願い中：' + machi.length + '個（' + machi.map(function (y) { return hi(y.t) + ' ' + e(y.na); }).join('、') + '）</b><br>' : '') +
      (ippai ? '自社の書式は' + x.max + '個までです。' : '今お使いの見積書を送ると、同じ形の書式をこちらで作って、ここに追加します（' + (x ? x.max : 2) + '個まで）。') + '</p>';
    $('skTasu').onclick = hiraku;
  }
  function yomu() { ST.x = null; return H.srv('shoshikiGet').then(function (x) { ST.x = x && Array.isArray(x.l) ? x : null; if (ST.el && ST.el.isConnected) ran(ST.el, ST.miru); }, function () { }); }   // 読めなくても送れる（数はサーバーが確かめる）

  // お願いの窓
  var P = document.createElement('div'); P.id = 'skPane'; P.className = 'modal'; P.hidden = true; document.body.appendChild(P);
  P.innerHTML = '<div class="box"><div class="sumHead"><h2>自社の書式を追加</h2><button type="button" id="skX">閉じる</button></div>' +
    '<p>今お使いの見積書を入れて送ってください。同じ形の書式をこちらで作って追加します。<br><b>できれば Excel ファイルでお願いします。</b>写真や PDF の場合は、元の見積書と少し変わることがあります。</p>' +
    '<p>表紙・内訳書・明細書が全部そろった物を入れてください。</p>' +
    '<div id="skOki" tabindex="0"><b>ここにファイルを貼り付け（Ctrl＋V）か、ドラッグして入れる</b><label class="b">ファイルを選ぶ<input type="file" id="skFile" multiple accept="' + KATA.map(function (k) { return '.' + k; }).join(',') + ',image/*" hidden></label><small>Excel・Word・PDF・写真。' + KAZU + 'つまで、全部で20MBまで</small></div>' +
    '<div id="skL"></div><label class="skH">ひとこと（なくてもよい）<textarea id="skText" rows="3" maxlength="5000" placeholder="例：表紙の色は紺のままで。担当者の印の枠は2つ。"></textarea></label><div id="skMsg" role="status"></div>' +
    '<div class="mbtns"><button type="button" id="skOkuru" class="go">送る</button></div></div>';
  function hiraku() { if (!ST.i) ST.i = 'sk' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); P.hidden = false; msg(''); narabe(); $('skOki').focus(); }
  function tojiru() { if (!ST.okuri) P.hidden = true; }   // 閉じても、入れた物は次に開くまで残る
  function msg(t, ng) { $('skMsg').textContent = t; $('skMsg').className = ng ? 'err' : ''; }
  function mb(n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB'; }
  function narabe() {
    $('skL').innerHTML = ST.fl.map(function (f, i) { return '<div><span>' + e(f.name) + '</span><small>' + mb(f.size) + '</small><button type="button" class="b" data-i="' + i + '">外す</button></div>'; }).join('') +
      (ST.fl.length && !ST.fl.some(function (f) { return EXCEL.test(f.name); }) ? '<p><b>Excel ファイルが入っていません。このまま送れますが、できた書式は元の見積書と少し変わることがあります。</b></p>' : '');
    $('skOkuru').disabled = ST.okuri || !ST.fl.length;
  }
  function ireru(l) {
    if (ST.okuri) return; var ng = [];
    Array.prototype.forEach.call(l, function (f) {
      var k = (/\.([a-z0-9]+)$/i.exec(f.name) || [])[1]; k = String(k || '').toLowerCase();
      if (KATA.indexOf(k) < 0) return ng.push('「' + f.name + '」は入れられません（Excel・Word・PDF・写真だけ）');
      if (!f.size) return ng.push('「' + f.name + '」は中身が空です');
      if (ST.fl.some(function (g) { return g.name === f.name && g.size === f.size && g.lastModified === f.lastModified; })) return;
      if (ST.fl.length >= KAZU) return ng.push('ファイルは' + KAZU + 'つまでです');
      if (ST.fl.reduce(function (a, g) { return a + g.size; }, f.size) > OKISA) return ng.push('「' + f.name + '」を入れると、全部で20MBを超えます'); ST.fl.push(f);
    });
    msg(ng.filter(function (t, i) { return ng.indexOf(t) === i; }).join('\n'), true); narabe();
  }
  function b64(f) { return new Promise(function (ok, ng) { var r = new FileReader(); r.onload = function () { ok({ na: f.name, b: String(r.result).split(',')[1] || '' }); }; r.onerror = function () { ng(new Error('「' + f.name + '」を読めませんでした。ファイルを開いているときは、閉じてから入れ直してください')); }; r.readAsDataURL(f); }); }
  async function okuru() {
    if (ST.okuri || !ST.fl.length) return; ST.okuri = true; narabe(); $('skX').disabled = $('skText').disabled = true; msg('送っています…（ファイルが大きいと1分ほどかかります）');
    try {
      ST.x = await H.srv('shoshikiOkuru', { i: ST.i, ver: root.APP_VER || '', text: $('skText').value, fl: await Promise.all(ST.fl.map(b64)) });
      ST.fl = []; ST.i = ''; $('skText').value = ''; P.hidden = true; UI.toast('お願いを送りました。できたら、この書式の欄に追加します'); if (ST.el && ST.el.isConnected) ran(ST.el, ST.miru);
    } catch (x) { msg('送れませんでした：' + x.message, true); }
    ST.okuri = false; $('skX').disabled = $('skText').disabled = false; $('skOkuru').disabled = !ST.fl.length;
  }
  $('skX').onclick = tojiru; $('skOkuru').onclick = okuru;
  $('skFile').onchange = function () { ireru(this.files); this.value = ''; };
  $('skL').onclick = function (ev) { var b = ev.target.closest('[data-i]'); if (b && !ST.okuri) { ST.fl.splice(Number(b.getAttribute('data-i')), 1); msg(''); narabe(); } };
  // 窓のどこに落としても入る（外の画面には渡さない）
  ['dragover', 'dragleave', 'drop'].forEach(function (n) { P.addEventListener(n, function (ev) { ev.preventDefault(); ev.stopPropagation(); $('skOki').classList.toggle('ue', n === 'dragover'); if (n === 'drop') ireru(ev.dataTransfer.files); }); });
  document.addEventListener('paste', function (ev) {
    if (P.hidden) return; var c = ev.clipboardData, l = c ? c.files : []; if (!l.length) { if (ev.target.id !== 'skText') msg('ファイルが貼り付いていません。ファイルそのものをコピーしてから貼り付けてください', true); return; }
    ev.preventDefault(); ev.stopPropagation(); var hyo = Array.prototype.indexOf.call(c.types, 'text/html') >= 0 && l.length === 1 && /^image\//.test(l[0].type); ireru(l);
    if (hyo) msg('Excel のマスをコピーした物は、写真として入りました。Excel ファイルそのものを入れると、元の形に近く作れます', true);
  }, true);
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !P.hidden) { ev.stopPropagation(); tojiru(); } }, true);
  root.HajiiteShoshiki = { ran: ran, yomu: yomu };
})(window);

;(window.HJ_HAN = window.HJ_HAN || {})['shoshiki.js'] = 'hk20261230-12t12301514';
