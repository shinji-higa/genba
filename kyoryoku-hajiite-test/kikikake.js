/* ============================================================================
 * はじいて君（見積アプリ） — 機器の掛率（メーカーごとの初めの掛率。2026-12-27 ユーザー決定）
 * Copyright (c) 2026 エクスケアダクト. All rights reserved.
 * 社外秘。許可なく複製・改変・再配布・解析・他システムへの流用を禁じます。
 *
 * 会社ごとに1つ（単価／機器の掛率.json。弊社も協力会社も）。型番を選んだとき、掛率の欄が空なら入れる。1台ずつ直せる。作ってある見積は変えない。
 * ここに掛率の数字を書かない。
 * ========================================================================== */
(function (root) {
  'use strict';
  /* 型番を選んだときの掛率。d＝{ メーカー: { g, u } }、mae＝前に選んでいた型番（無ければ null）、ato＝選んだ型番、ima＝今の値 { g, u }（空は null か ''）
     返り { g, u }：入れる値だけ（null は「空にする」）。前のメーカーの初めの掛率がそのまま残っているときは、新しいメーカーの物に替える（無ければ空にする） */
  function hajime(d, mae, ato, ima) {
    var r = {}, n = (d || {})[ato.mk] || {}, m = mae && (d || {})[mae.mk] || {}; if (typeof ato.te !== 'number') n = {};
    ['g', 'u'].forEach(function (k) {
      var v = ima[k], kara = v == null || v === ''; if (kara) { if (n[k]) r[k] = n[k]; return; }
      if (mae && mae.mk !== ato.mk && m[k] && Number(v) === m[k] && n[k] !== m[k]) r[k] = n[k] || null;
    });
    return r;
  }
  var api = { hajime: hajime }; if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; } root.HajiiteKikiKake = api;

  var H = root.HAJIITE, UI = root.NTSM_UI, Ki = root.HajiiteKiki, esc = UI.esc, $ = function (i) { return document.getElementById(i); };
  var bt = document.createElement('button'); bt.id = 'btnKikiKake'; bt.type = 'button'; bt.textContent = '機器の掛率'; bt.title = 'メーカーごとの、仕入れと売値の初めの掛率'; $('btnSettei').after(bt);
  bt.onclick = async function () {
    UI.toast('機器の掛率を読んでいます…'); var l, d;
    try { var x = await Promise.all([H.kikiYomu(), H.srv('kikiKakeGet')]); d = x[1].d || {}; H.G.kikiKake = d; l = x[0].reduce(function (a, o) { if (a.indexOf(o.mk) < 0) a.push(o.mk); return a; }, []); }
    catch (e) { return UI.toast('読めませんでした：' + e.message, true); }
    Object.keys(d).forEach(function (m) { if (l.indexOf(m) < 0) l.push(m); });   // 定価の表から無くなったメーカーの掛率も消さない
    UI.modal('<h3>機器の掛率（メーカーごと）</h3><p>型番を選んだときに、定価×この掛率が自動で入ります。1台ずつ直せます。作ってある見積は変わりません。</p><table class="kkT"><thead><tr><th>メーカー</th><th>仕入れ 定価×</th><th>売値 定価×</th></tr></thead><tbody>' + l.map(function (m, i) {
      return '<tr><th>' + esc(m) + '</th>' + ['g', 'u'].map(function (k) { return '<td><input data-kk="' + i + k + '" inputmode="decimal" autocomplete="off" placeholder="例 0.45" aria-label="' + esc(m) + (k === 'g' ? ' 仕入れ' : ' 売値') + '" value="' + ((d[m] || {})[k] || '') + '"></td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table><p id="kkM" class="na" role="status"></p>', function () {
      var o = {}, bad = null; l.forEach(function (m, i) { o[m] = {}; ['g', 'u'].forEach(function (k) { var el = document.querySelector('[data-kk="' + i + k + '"]'), v = Ki.ritsu(el.value); el.classList.toggle('bad', v !== null && isNaN(v)); if (v !== null && isNaN(v)) bad = bad || el; else if (v) o[m][k] = v; }); });
      if (bad) { $('kkM').textContent = '掛率は 0.45 か 45% のように入れてください'; bad.focus(); return false; }
      if (bt.machi) return false; bt.machi = true; $('kkM').textContent = '保存しています…';
      H.srv('kikiKakeSave', { d: o }).then(function (x) { H.G.kikiKake = x.d; $('modalCancel').click(); UI.toast('機器の掛率を保存しました'); }, function (e) { if ($('kkM')) $('kkM').textContent = '保存できませんでした：' + e.message; }).then(function () { bt.machi = false; });
      return false;
    }, '保存');
  };
})(typeof window !== 'undefined' ? window : this);

;(window.HJ_HAN = window.HJ_HAN || {})['kikikake.js'] = 'hk20261229-06t12291511';
