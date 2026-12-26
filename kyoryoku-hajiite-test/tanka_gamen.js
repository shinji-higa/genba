/* ============================================================================
 * はじいて君（見積アプリ） — 自社の単価表を入れる画面（協力会社用。2026-12-26 ユーザー決定「自社の単価表を持つ形」）
 * Copyright (c) 2026 エクスケアダクト. All rights reserved.
 * 社外秘。許可なく複製・改変・再配布・解析・他システムへの流用を禁じます。
 *
 * サーバーから届く、金額が空の表の形（H.G.kaiT.tanka・genka）に、自分の会社が入れた金額 v を重ねて出す。
 * 保存するのは金額だけ（{ マスの鍵: 数 }。鍵は hyo.js の masuZen）。弊社用の画面では動かない。ここに単価の数字を書かない。
 * ========================================================================== */
(function (root) {
  'use strict';
  if (!root.HJ_KAI) return;
  var H = root.HAJIITE, UI = root.NTSM_UI, Hy = root.HajiiteHyo, esc = UI.esc, $ = function (i) { return document.getElementById(i); };
  var BK = [['t', '見積に出す単価'], ['g', '原価（仕入れ）']], K = { v: {}, at: 0, hyo: null, b: 't', i: 0, q: '', nao: false, machi: false };
  var bt = document.createElement('button'); bt.id = 'btnTanka'; bt.type = 'button'; bt.textContent = '自社の単価表'; bt.title = '自分の会社の単価と原価を入れる'; $('moreMenu').prepend(bt);
  var P = document.createElement('div'); P.id = 'tankaPane'; P.hidden = true; document.body.appendChild(P);
  P.innerHTML = '<div class="kyH"><b>自社の単価表</b><span id="tkIma"></span><button type="button" id="tkOut">PCに控えを保存</button><button type="button" id="tkIn">PCの控えを読む</button><button type="button" id="tkSave" class="hoz">保存</button><button type="button" id="tkNo">閉じる</button></div>' +
    '<div id="tkM"><div id="tkL"></div><div id="tkR"></div></div><input type="file" id="tkF" accept=".json,application/json" hidden>';

  function kazoe() { var n = 0; for (var k in K.v) n++; return n; }
  function ima(t) { $('tkIma').textContent = t || ((K.nao ? '保存していない所があります　' : '') + '入れた単価 ' + kazoe().toLocaleString() + ' か所'); }
  function hyoB() { return K.hyo.filter(function (h) { return h.b === K.b; }); }
  async function hiraku() {
    P.hidden = false; $('tkL').innerHTML = ''; $('tkR').innerHTML = '<p>単価表を読んでいます…</p>'; ima(' ');
    try { await H.yomu(true); if (!H.G.kaiT) throw new Error(H.G.err || 'もう一度開いてください'); }
    catch (e) { $('tkR').innerHTML = '<p class="na">' + esc(e.message) + '</p>'; return; }
    var x = H.G.kaiT; K.v = Object.assign({}, x.v); K.at = x.at; K.nao = false;
    K.hyo = Hy.masuZen(x.tanka, 't').concat(Hy.masuZen(x.genka, 'g')); if (!hyoB()[K.i]) K.i = 0;
    hidari(); migi(); ima();
  }
  function haitta(h) { var n = 0; h.gyo.forEach(function (g) { g.k.forEach(function (k) { if (k && K.v[k] != null) n++; }); }); return n; }
  function hidari() {
    var tab = '';
    $('tkL').innerHTML = '<div class="tkB">' + BK.map(function (b) { return '<button type="button" data-b="' + b[0] + '" aria-pressed="' + (b[0] === K.b) + '">' + b[1] + '</button>'; }).join('') + '</div>' +
      hyoB().map(function (h, i) { var n = haitta(h), t = h.tab === tab ? '' : '<h4>' + esc(h.tab) + '</h4>'; tab = h.tab; return t + '<button type="button" class="tkT" data-i="' + i + '" aria-pressed="' + (i === K.i) + '"><span>' + esc(h.na) + '</span><small>' + (n || '') + '</small></button>'; }).join('');
  }
  function migi() {
    var h = hyoB()[K.i]; if (!h) { $('tkR').innerHTML = '<p>表がありません</p>'; return; }
    var hd = h.hd.map(function (r, y) {   // 見出し：同じ名前が続くマスは1つに
      var t = '', c = 0; while (c < r.length) { var n = 1; if (y < h.hd.length - 1) while (c + n < r.length && r[c + n] === r[c]) n++; t += '<th colspan="' + n + '">' + esc(r[c] === '仕切値' ? '原価' : r[c]) + '</th>'; c += n; }
      return '<tr>' + h.hidari.map(function (x) { return '<th class="s">' + (y === h.hd.length - 1 ? esc(x) : '') + '</th>'; }).join('') + t + '</tr>';
    }).join('');
    $('tkR').innerHTML = '<div class="tkH"><b>' + esc(h.tab + '　' + h.na) + '</b><input id="tkQ" placeholder="行をさがす（サイズ・材質など）" autocomplete="off" value="' + esc(K.q) + '"><span>Enter で下へ。Excel の表もそのまま貼り付けられます。空のマスは「単価なし」になります</span></div>' +
      '<div class="tkW"><table><thead>' + hd + '</thead><tbody>' + h.gyo.map(function (g, y) {
        return '<tr data-y="' + y + '">' + g.t.map(function (x) { return '<th class="s">' + esc(x) + '</th>'; }).join('') + g.k.map(function (k, x) { return k ? '<td><input data-x="' + x + '" inputmode="decimal" autocomplete="off" value="' + (K.v[k] == null ? '' : K.v[k]) + '"></td>' : '<td></td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
    shiboru();
  }
  function yose(s) { return String(s == null ? '' : s).normalize('NFKC').replace(/\s/g, '').toUpperCase(); }
  function shiboru() { var h = hyoB()[K.i], q = yose(K.q); Array.prototype.forEach.call($('tkR').querySelectorAll('tbody tr'), function (tr) { tr.hidden = !!q && yose(h.gyo[tr.getAttribute('data-y')].t.join(' ')).indexOf(q) < 0; }); }
  // 打った字 → 数。空は null、数でなければ undefined
  function kazu(s) { s = yose(s).replace(/[,¥￥円]/g, ''); if (!s) return null; return /^\d+(\.\d+)?$/.test(s) && Number(s) < 1e9 ? Number(s) : undefined; }
  function ireru(el, s) {
    var g = hyoB()[K.i].gyo[el.closest('tr').getAttribute('data-y')], k = g.k[el.getAttribute('data-x')], v = kazu(s); el.classList.toggle('bad', v === undefined); if (v === undefined) return false;
    if ((K.v[k] == null ? null : K.v[k]) !== v) { if (v == null) delete K.v[k]; else K.v[k] = v; K.nao = true; ima(); } return true;
  }
  function ugoku(el, dy, dx) {
    var tr = el.closest('tr'), x = Number(el.getAttribute('data-x')) + dx; while (dy) { tr = dy > 0 ? tr.nextElementSibling : tr.previousElementSibling; if (!tr) return null; if (!tr.hidden) dy -= dy > 0 ? 1 : -1; }
    return tr.querySelector('input[data-x="' + x + '"]');
  }
  $('tkR').addEventListener('input', function (e) { if (e.target.id === 'tkQ') { K.q = e.target.value; shiboru(); return; } if (e.target.hasAttribute('data-x')) ireru(e.target, e.target.value); });
  $('tkR').addEventListener('focusout', function (e) { if (e.target.hasAttribute('data-x')) hidariKazu(); });
  function hidariKazu() { var s = $('tkL').querySelector('.tkT[data-i="' + K.i + '"] small'); if (s) s.textContent = haitta(hyoB()[K.i]) || ''; }
  $('tkR').addEventListener('keydown', function (e) {
    if (!e.target.hasAttribute('data-x') || e.isComposing || e.keyCode === 229) return;
    var d = { Enter: e.shiftKey ? -1 : 1, ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); var n = ugoku(e.target, d, 0); if (n) { n.focus(); n.select(); }
  });
  $('tkR').addEventListener('paste', function (e) {   // Excel の表：押したマスから右・下へ
    if (!e.target.hasAttribute('data-x')) return; var t = (e.clipboardData || root.clipboardData).getData('text').replace(/\r\n?/g, '\n').replace(/\n$/, ''); if (!/[\t\n]/.test(t)) return;
    e.preventDefault(); var ng = 0, n = 0, hami = 0;
    t.split('\n').forEach(function (l, y) { l.split('\t').forEach(function (s, x) { var el = ugoku(e.target, y, x); if (!el) { hami++; return; } el.value = s.trim(); if (ireru(el, s)) n++; else ng++; }); });
    hidariKazu(); UI.toast(n + ' マスに入れました' + (ng ? '。数字でないマスが ' + ng + ' あります（赤い所）' : '') + (hami ? '。表からはみ出した ' + hami + ' マスは入れていません' : ''), !!(ng || hami));
  });
  $('tkL').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-b')) { K.b = b.getAttribute('data-b'); K.i = 0; } else K.i = Number(b.getAttribute('data-i')); K.q = ''; hidari(); migi();
  });
  async function hozon() {
    if (!K.hyo || K.machi) return; var bad = $('tkR').querySelector('input.bad'); if (bad) { bad.focus(); return UI.toast('数字でないマスがあります（赤い所）', true); }
    K.machi = true; var b = $('tkSave'); b.disabled = true; b.textContent = '保存しています…'; var v = Object.assign({}, K.v), okutta = JSON.stringify(v);
    try {
      var x = await H.srv('tankaSave', { v: v, at: K.at }); K.at = x.at; K.nao = JSON.stringify(K.v) !== okutta; await H.yomu(true); ima(); UI.toast('保存しました。作ってある見積に入れるときは、見積の「単価を読み直す」を押してください');
    } catch (e) { UI.toast('保存できませんでした：' + e.message, true); }
    K.machi = false; b.disabled = false; b.textContent = '保存';
  }
  function tojiru() { if (K.nao) UI.modal('<p>入れた単価を保存していません。<br>保存しないで進みますか？</p>', function () { K.nao = false; P.hidden = true; }, '保存しないで進む'); else P.hidden = true; }
  $('tkOut').onclick = function () {
    if (!K.hyo) return; var a = document.createElement('a'), d = new Date(), p = function (n) { return ('0' + n).slice(-2); };
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'hajiite-kai-tanka', ver: 1, v: K.v })], { type: 'application/json' })); a.download = '自社の単価表_' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '.json'; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000); UI.toast('PCに控えを保存しました：' + a.download);
  };
  $('tkIn').onclick = function () { if (K.hyo) $('tkF').click(); };
  $('tkF').onchange = async function () {
    var f = $('tkF').files[0]; $('tkF').value = ''; if (!f) return;
    try {
      var o = JSON.parse(await f.text()), ari = {}, v = {}, n = 0, nai = 0; if (o.app !== 'hajiite-kai-tanka' || !o.v) throw new Error('自社の単価表の控えではありません');
      K.hyo.forEach(function (h) { h.gyo.forEach(function (g) { g.k.forEach(function (k) { if (k) ari[k] = 1; }); }); });
      Object.keys(o.v).forEach(function (k) { if (ari[k] && typeof o.v[k] === 'number' && o.v[k] >= 0) { v[k] = o.v[k]; n++; } else nai++; });
      UI.modal('<p>控えの単価 ' + n + ' か所に入れ替えます。<br>今の画面の単価 ' + kazoe() + ' か所は消えます。「保存」を押すまでは元に戻せます。</p>' + (nai ? '<p class="na">今の表に無い ' + nai + ' か所は入りません。</p>' : ''), function () { K.v = v; K.nao = true; hidari(); migi(); ima(); }, '入れ替える');
    } catch (e) { UI.toast('控えを読めませんでした：' + e.message, true); }
  };
  bt.onclick = hiraku; $('tkSave').onclick = hozon; $('tkNo').onclick = tojiru;
  root.addEventListener('beforeunload', function (e) { if (K.nao) { e.preventDefault(); e.returnValue = ''; } });
  root.HajiiteTankaGamen = { hiraku: hiraku, K: K };
})(typeof window !== 'undefined' ? window : this);

;(window.HJ_HAN = window.HJ_HAN || {})['tanka_gamen.js'] = '20261226-07t12261519';
