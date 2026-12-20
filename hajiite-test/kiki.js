/* ============================================================================
 * はじいて君（見積アプリ） — 機器の定価から型番で選ぶ部品（2026-12-19）
 * Copyright (c) 2026 エクスケアダクト. All rights reserved.
 * 社外秘。許可なく複製・改変・再配布・解析・他システムへの流用を禁じます。
 *
 * ここには値段を書かない（公開のリポジトリに入るため）。値段は はじいて君専用のサーバーの「kiki」から受け取る。
 * 元＝はじいて君データ／単価／機器の定価（三菱電機・パナソニック・ダイキン・アステム・空研工業・協立エアテック）。
 * 2026-12-19 ユーザー決定：見積で型番を打って選ぶ。選ぶと定価が入る。仕入れ（原価）と売値は、金額か定価×掛率で入れる。
 * 機器・制気口・ダンパーの行で使える（mitsu.js の KIKI_SEC）。
 * ========================================================================== */
(function (root) {
  'use strict';
  // 探すときの文字：全角半角・大文字小文字・空白・ハイフンなどを無視する（BFS15 で BFS-15SG2 が出る）
  function kagi(v) { return String(v == null ? '' : v).normalize('NFKC').toUpperCase().replace(/[\s\-‐－―ー_・/／.,()（）「」〈〉<>]/g, ''); }
  // サーバーの小さい形 { mk, s, r } を、1行1つの物にする
  function hodoku(x) {
    var s = x.s || [], mk = x.mk || [];
    return (x.r || []).map(function (r, i) {
      var o = { i: i, mk: mk[r[0]] || '', cat: s[r[1]] || '', kb: s[r[2]] || '', nm: s[r[3]] || '', kt: s[r[4]] || '', sz: s[r[5]] || '', sei: s[r[6]] || '', te: r[7], itsu: s[r[8]] || '', bi: s[r[9]] || '' };
      if (typeof o.te !== 'number') o.te = String(o.te == null ? '' : o.te).trim(); else if (!(o.te > 0)) o.te = '';   // 定価 0＝金額なし（空研に489行）。0円で決まった行にしない
      o.k = kagi([o.kt, o.nm, o.sz, o.mk, o.cat].join(' ')); o.kk = kagi(o.kt || o.nm);
      return o;
    });
  }
  // 打った言葉（空白で区切る）が全部入っている物。型番がその言葉で始まる物を先に。多すぎるときは max まで
  function sagasu(list, q, max) {
    var w = String(q || '').normalize('NFKC').trim().split(/\s+/).map(kagi).filter(Boolean); if (!w.length) return { l: [], n: 0 };
    var hit = [], n = 0;
    for (var i = 0; i < list.length; i++) { var o = list[i], ok = true; for (var j = 0; j < w.length; j++) if (o.k.indexOf(w[j]) < 0) { ok = false; break; } if (ok) { n++; hit.push(o); } }
    var w0 = w[0]; hit.sort(function (a, b) { var x = a.kk.indexOf(w0) === 0 ? 0 : 1, y = b.kk.indexOf(w0) === 0 ? 0 : 1; return x - y || (a.kb === '機器' ? 0 : 1) - (b.kb === '機器' ? 0 : 1) || a.i - b.i; });
    return { l: hit.slice(0, max || 40), n: n };
  }
  // 見積の中に控える形（あとで機器の定価の表が変わっても、出した見積は変わらない）
  function kotei(o) { var t = { mk: o.mk, kt: o.kt, nm: o.nm, sz: o.sz, cat: o.cat, te: o.te }; if (o.itsu) t.itsu = o.itsu; if (o.sei) t.sei = o.sei; return t; }   // sei＝性能（見積書の機能の行。2026-12-20 ユーザー「定価表の性能だけ」）
  // 定価×掛率の掛率。0.45・45%・45％・45 を受ける。返り：数・null（空）・NaN（まちがい）
  function ritsu(v) {
    var s = String(v == null ? '' : v).normalize('NFKC').replace(/,/g, '').trim(); if (!s) return null;
    var p = /%$/.test(s), n = Number(s.replace(/%$/, '')); if (!isFinite(n)) return NaN; if (p || (n > 5 && n <= 100)) n = n / 100;   // 45 も 45% とみなす
    return n > 0 && n <= 5 ? Math.round(n * 10000) / 10000 : NaN;
  }
  var api = { kagi: kagi, hodoku: hodoku, sagasu: sagasu, kotei: kotei, ritsu: ritsu };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HajiiteKiki = api;
})(typeof window !== 'undefined' ? window : this);

;(window.HJ_HAN = window.HJ_HAN || {})['kiki.js'] = '20261220-11t12201620';
