/* ============================================================================
 * はじいて君（見積アプリ） — 単価を引く部品
 * Copyright (c) 2026 エクスケアダクト. All rights reserved.
 * 社外秘。許可なく複製・改変・再配布・解析・他システムへの流用を禁じます。
 *
 * ここには単価の数字を書かない（公開のリポジトリに入るため）。
 * 単価は、ログインした人が見積の権限を持つときだけ、サーバーから受け取る。
 * ========================================================================== */
(function (root) {
  'use strict';

  // 単価表の列（どの表も左の22列は同じ並び）
  var C = { kj: 0, ik: 1, zs: 2, kh: 3, inn: 4, unit: 5, s1: 6, s2: 7, s3: 8, s4: 9, s5: 10, mk: 11, mt: 12, mf: 13, gk: 14, gt: 15, gf: 16, tei: 17, a1: 18, a2: 19, b1: 20, b2: 21 };

  // 分類ごとの、単価表のファイル名とシート。koji＝工事用の見積、sei＝製作用の見積（製作が主の見積）
  var TABLES = {
    '角ダクト': { koji: [['角ダクト単価', '角ダクト']], sei: [['角ダクト製作単価', '角ダクト']] },
    'ボックス': { koji: [['ボックス単価', 'ボックス']], sei: [['ボックス製作単価', 'ボックス']] },
    'チャンバー': { koji: [['チャンバー単価', 'チャンバー']], sei: [['チャンバー製作単価', 'チャンバー']] },
    '消音エルボ': { koji: [['消音エルボ単価', '消音エルボ']], sei: [['消音エルボ製作単価', '消音エルボ']] },
    '角丸': { koji: [['角丸単価', '角丸']], sei: [['角丸製作単価', '角丸']] },
    '実管ダクト': { koji: [['実管ダクト単価', '実管']], sei: [['実管ダクト製作単価', '実管']] },
    'キャンバス': { koji: [['キャンバス単価', 'キャンバス']], sei: [['キャンバス製作単価', 'キャンバス']] },
    'SUS金網': { koji: [['SUS金網単価', 'SUS金網']], sei: [['SUS金網製作単価', 'SUS金網']] },
    '金物類': { koji: [['金物類単価', '金物類']], sei: [['金物類製作単価', '金物類']] },
    // 丸ダクト：板厚とサイズで引く表（2026-12-15 ユーザー「単価表に仕様の概念は必要ありません」）。材工共は前の表のまま
    '丸ダクト': { kyodo: [['丸ダクト単価', '材工共'], ['丸ダクト板厚', '継手']], koji: [['丸ダクト板厚', '直管'], ['丸ダクト板厚', '継手']] },
    'フレキ類': { koji: [['フレキ単価', 'フレキ']] },
    'フード類': { koji: [['フード単価', 'フード'], ['フード単価', 'ハイガード']] },
    'ダンパー類': { koji: [['ダンパー単価', 'ダンパー']] },
    'ダンパー取付': { koji: [['ダンパー類取付単価', 'ダンパー類取付工事']] },
    '器具類': { koji: [['器具単価', '器具']] },
    '器具類取付': { koji: [['器具類取付単価', '器具類取付工事']] },
    '機器類取付': { koji: [['機器類取付単価', '機器類取付工事'], ['機器類取付単価', 'ダクト機器類取付工事']] },
    '点検口類': { koji: [['点検口類単価', '点検口類']] },
    'ダクト附帯': { koji: [['ダクト附帯工事', 'ダクト附帯工事'], ['ダクト附帯工事', '工事項目']] },
    '撤去工事': { koji: [['撤去工事', '撤去工事']] }
  };

  /* 丸ダクトの板厚（2026-12-15 ユーザー決定）。単価は板厚とサイズで引き、仕様は板厚を決めるためだけに使う
     一般（標準）：直管＝要領書 No.15（450φ以下0.5／710以下0.6／1000以下0.8／それより太い1.0）、継手＝No.15 の差込み継手（315φ以下0.6／710以下0.8／1000以下1.0／それより太い1.2）
     排煙：要領書 No.19（直管 450φ以下0.8／700以下1.0／それより太い1.2、継手 450φ以下1.0／それより太い1.2）。丸ダクトの「高圧」は使わない（「高圧の欄を排煙に使って」）ので、前の見積の高圧は排煙の板厚
     厨房排気：消防予第78号の表2（300φ以下0.5／750以下0.6／1000以下0.8／1250以下1.0／それより太い1.2）と一般の板厚の厚い方（2026-12-15 ユーザー「表2」）
     見積書の品名には、板厚ではなく仕様（低圧・排煙・厨房排気）を書く（2026-12-16 ユーザー「見積は低圧などの仕様を記入します」） */
  function hyo2(d) { return d <= 300 ? 0.5 : d <= 750 ? 0.6 : d <= 1000 ? 0.8 : d <= 1250 ? 1.0 : 1.2; }
  var MARU = {
    choku: { ippan: function (d) { return d <= 450 ? 0.5 : d <= 710 ? 0.6 : d <= 1000 ? 0.8 : 1.0; }, haien: function (d) { return d <= 450 ? 0.8 : d <= 700 ? 1.0 : 1.2; } },
    tsugi: { ippan: function (d) { return d <= 315 ? 0.6 : d <= 710 ? 0.8 : d <= 1000 ? 1.0 : 1.2; }, haien: function (d) { return d <= 450 ? 1.0 : 1.2; } }
  };
  MARU.choku.chubo = function (d) { return Math.max(MARU.choku.ippan(d), hyo2(d)); };
  MARU.tsugi.chubo = function (d) { return Math.max(MARU.tsugi.ippan(d), hyo2(d)); };
  // 丸ダクトの仕様（見積書の品名に出す）
  var MARU_SIYO = ['低圧', '排煙', '厨房排気'];
  function maruSiyo(v) { var n = norm(v); return /排煙/.test(n) ? '排煙' : /厨房/.test(n) ? '厨房排気' : /低圧/.test(n) ? '低圧' : ''; }   // 仕様の名前から。高圧・分からない物は ''（選んでもらう）
  // 丸ダクトの品名（直管か継手か）と仕様（低圧・排煙・厨房排気。前の見積の高圧＝排煙）と太さ → 板厚
  function maruAtsu(kj, ik, D) { var k = norm(kj) === norm('直管') ? 'choku' : 'tsugi', d = Number(D) || 0, n = String(ik || ''); if (!(d > 0)) return null; return MARU[k][/高圧|排煙/.test(n) ? 'haien' : /厨房/.test(n) ? 'chubo' : 'ippan'](d); }

  // 全角・半角、大文字・小文字、空白のちがいをそろえる
  function norm(v) {
    if (v == null) return '';
    return String(v).normalize('NFKC').toUpperCase().replace(/\s+/g, '').replace(/[･・]/g, '・');
  }
  function num(v) { if (v === '' || v == null) return null; var n = Number(v); return isFinite(n) ? n : null; }
  function sz(v) { var n = num(v); return n == null ? norm(v) : (n === 0 ? '' : String(n)); }

  // 表のサイズの欄が W・L・H・φ の字だけのとき＝どの大きさでも同じ単価
  function anySize(v) { return /^[WLHΦ]$/.test(norm(v)); }

  // 材質の呼び名を単価表の書き方にそろえる
  var ZS = { '亜鉛': '亜鉛引鉄板', '亜鉛鉄板': '亜鉛引鉄板', 'ガルバ': 'ガルバリウム', '塩ビ': '塩ビ被覆鉄板', '1.6鋼板': '1.6T鋼板', '1.5SUS': '1.5TSUS', '1.6ガルバ': '1.6Tガルバ', '1.6塩ビ': '1.6T塩ビ被覆', '1.6ダイマ': '1.6Tダイマ', 'ステンレス': 'SUS' };
  function zai(v) { var n = norm(v); return ZS[n] || n; }

  function priceOf(r) {
    function g(a, b, c) { var k = num(r[a]), t = num(r[b]), f = num(r[c]); return { seisaku: k, toritsuke: t, fukugo: f }; }
    return { mitsumori: g(C.mk, C.mt, C.mf), genka: g(C.gk, C.gt, C.gf), teika: num(r[C.tei]), unit: String(r[C.unit] || '') };
  }
  // 見積書に出す文字。\ZS などの差し込みを、その行の中身に替える
  function fill(t, r, s) {
    var m = { KJ: r[C.kj], IK: r[C.ik], ZS: r[C.zs], KH: r[C.kh], IN: r[C.inn] };
    return String(t == null ? '' : t).replace(/[\\¥￥](KJ|IK|ZS|KH|IN)/g, function (_, k) { return m[k] == null ? '' : String(m[k]); })
      .replace(/[\\¥￥]S([1-5])/g, function (_, i) { var v = s && s[i - 1]; if (v == null || v === '') v = r[C.s1 + Number(i) - 1]; return v == null ? '' : String(v); });
  }

  /* フカガワの仕切値（2026-12-15 ユーザー決定「①仕入れ値＝仕切値」「②厚さで選ぶ」）
     原価表のタブ「フカガワ」（材質・品名・板厚・太さ φ・枝管 φ・長さ・単位・定価・掛率・仕切値・価格表のシート・備考）を、丸ダクトの直管と継手の原価（製作）に使う。
     取付の原価と、見積の単価（単価表）は変えない。当て方の版3から（q.fk。前の見積は変わらない）
     - 板厚：直管は拾いの板厚。継手は拾いの板厚（無ければ 板厚基準と太さから、丸ダクトの仕様で決める）
     - 同じ板厚の行 → 無ければ、継手で板厚が低圧の板厚以下なら「標準」の行（標準が無い太さは「通常板厚」の行）→ 無ければ前の原価
     - エルボは 200φ まで プレス、それより太いとハゼ（ユーザー）。プレスが無い材質・太さはハゼ
     - Ｔカラー＝カラー（ユーザー）、片落管＝R管、Ｓ管＝45°エルボ2個分。ネック・キャップなどフカガワに無い物は前の原価
     - 備考が「確認：」の行（フカガワに確認が要る数字）は使わない */
  var FZ = { '亜鉛引鉄板': '亜鉛', 'ガルバリウム': 'ガルバ', 'SUS': 'ステンレス', '塩ビ被覆鉄板': '塩ビ', 'ダイマ': 'ダイマ' };
  var FH = { '直管': ['直管'], '90°エルボ': ['エルボ', '90°'], '45°エルボ': ['エルボ', '45°'], 'S管': ['エルボ', '45°', 2], 'ニップル': ['ニップル'], 'Tカラー': ['カラー'], '片落管': ['R管', 1], 'T管': ['T管', 2], 'Y管': ['Y管', 2], 'RT管': ['RT管', 2], 'RY管': ['RY管', 2] };
  function fukaIx(rows) {
    var ix = {}; if (!rows) return null;
    rows.forEach(function (r) {
      var v = num(r[9]), d = num(r[3]); if (!(v > 0) || !(d > 0)) return;
      var e = String(r[4] == null ? '' : r[4]).normalize('NFKC').match(/(\d+)\D+(\d+)/), t = String(r[2]).trim();
      (ix[norm(r[0]) + '|' + norm(r[1]) + '|' + d] = ix[norm(r[0]) + '|' + norm(r[1]) + '|' + d] || []).push({
        t: t === '標準' ? '標準' : num(t.replace(/t$/i, '')), tsujo: /通常/.test(String(r[10])), a: e ? Number(e[1]) : null, b: e ? Number(e[2]) : null,
        v: v, tei: num(r[7]), kake: num(r[8]), kakunin: /^確認/.test(String(r[11] || '')), sheet: String(r[10] || ''), hin: String(r[1]), ita: t
      });
    });
    return Object.keys(ix).length ? ix : null;
  }
  // 丸ダクトの1つの原価を、フカガワの表から探す。返り：{ v, x:行, memo } か { nai:'理由' }
  Tanka.prototype.fukaFind = function (q) {
    var z = FZ[zai(q.zs)], kj = norm(q.kj), h = FH[kj], s = q.s || [], D = num(s[0]), ix = this.fuka, self = this;
    if (!h || !z) return { nai: 'フカガワの価格表に無い物' };
    var br = h[1] === 1 ? num(s[1]) : h[1] === 2 || (h[0] === 'RY管') ? num(s[2]) : null, t = num(q.inn);
    if (t == null && q.ik && this.atsu) t = this.atsu(q.ik, Math.max(D || 0, num(s[1]) || 0, num(s[2]) || 0));
    if (t == null) return { nai: '板厚が分からない' };
    var names = h[0] === 'エルボ' ? (D <= 200 ? ['プレスエルボ' + h[1], 'ハゼエルボ' + h[1]] : ['ハゼエルボ' + h[1]]) : [h[0]];
    var std = this.atsu ? this.atsu('低圧', D) : null, kak = null;
    for (var i = 0; i < names.length; i++) {
      var l = (ix[norm(z) + '|' + norm(names[i]) + '|' + D] || []).filter(function (x) { return br == null ? x.a == null : x.a != null && x.a <= br && br <= x.b; });
      if (!l.length) continue;
      var x = l.filter(function (x) { return x.t === t; })[0];
      if (!x && h[0] !== '直管' && std != null && t <= std) x = l.filter(function (x) { return x.t === '標準'; })[0] || l.filter(function (x) { return x.tsujo; })[0];
      if (!x) { if (!kak) kak = { nai: 'フカガワの表に ' + t + 't の物が無い' }; continue; }
      if (x.kakunin) return { nai: 'フカガワの表の数字に確認が要る', x: x };
      var k = h[2] || 1;
      return { v: x.v * k, x: x, memo: '原価はフカガワの仕切値（' + x.hin + ' ' + (x.ita === '標準' ? '標準' : x.ita) + (x.tsujo ? '・通常板厚' : '') + (k > 1 ? '×' + k + '個' : '') + '）' };
    }
    return kak || { nai: 'フカガワの表にこの太さが無い' };
  };

  // book: { ファイル名: { シート名: [[行], …] } }（見出しの2行を含む、単価表そのままの形）
  // o.fuka：原価表のタブ「フカガワ」の行、o.atsu(板厚基準, 太さ)：丸ダクトの仕様の板厚（どちらも無くてもよい）
  function Tanka(book, o) {
    var self = this; this.book = book; this.ix = {}; this.missing = [];
    this.fuka = fukaIx(o && o.fuka); this.atsu = o && o.atsu || null;
    Object.keys(TABLES).forEach(function (t) {
      ['koji', 'kyodo', 'sei'].forEach(function (u) {
        if (!TABLES[t][u]) return;
        var m = self.ix[t + '|' + u] = {};
        TABLES[t][u].forEach(function (fs) {
          var rows = book[fs[0]] && book[fs[0]][fs[1]];
          if (!rows) { self.missing.push(fs.join('／')); return; }
          for (var i = 2; i < rows.length; i++) {
            var r = rows[i]; if (!r || !norm(r[C.kj])) continue;
            var k = norm(r[C.kj]); (m[k] = m[k] || []).push({ r: r, file: fs[0], sheet: fs[1], line: i + 1 });
          }
        });
      });
    });
    hojo(this.ix);
  }
  /* 単価表に無い所を補う（2026-12-14 ユーザー決定）。表は書きかえない。表に入っている数字がいつも勝つ
     - 丸の継手の取付（単価・原価）：空の所は、同じ圧力・材質・太さの直管1mの取付。継手1個＝直管1m分の手間と見る
     - Ｓ管：45°エルボ2個分（取付は1個分）
     - ＲＹ管：Ｒ管（片落管。元→先）＋Ｙ管（元と取出）（取付はＹ管の1個分）。どちらかの単価が無ければ作らない
     - 角丸の原価：同じ圧力・材質・工法・板厚の角ダクトの原価 */
  function aru(v) { return num(v) > 0; }
  function utsusu(h, f) { var r = h.r.slice(); if (h.r.ita) r.ita = h.r.ita; if (h.r.fk) r.fk = h.r.fk; var memo = f(r); if (h.r.genDake) r.genDake = h.r.genDake; if (memo === false) return h; r[C.mf] = aru(r[C.mk]) || aru(r[C.mt]) ? (num(r[C.mk]) || 0) + (num(r[C.mt]) || 0) : r[C.mf]; return { r: r, file: h.file, sheet: h.sheet, line: h.line, memo: memo || h.memo || '' }; }
  function na(t, re, n) { t = String(t || ''); return /\\(IK|IN)/.test(t) && re.test(t) ? t.replace(re, n) : /\\KJ/.test(t) ? t.replace(/\\KJ/, n) : '\\ZS ' + n + (/\\IN/.test(t) ? '(\\INt)' : '(\\IK)'); }   // 見積書の品名は、元の継手の書き方（亜鉛 Y管(低圧) など）に合わせる
  function hojo(ix) {
    var m = ix['丸ダクト|koji'], ch = {}, kd = {}, key = function (r, l) { return l.map(function (c) { return c === C.s1 || c === C.inn ? sz(r[c]) : norm(r[c]); }).join('|'); }, K1 = [C.ik, C.zs, C.s1], K1i = [C.ik, C.zs, C.inn, C.s1], K2 = [C.ik, C.zs, C.kh, C.inn], s45 = norm('45°エルボ'), sk = norm('Ｓ管');
    if (m) {
      (m[norm('直管')] || []).forEach(function (h) { ch[key(h.r, K1)] = h.r; });
      Object.keys(m).forEach(function (k) {
        if (k === norm('直管')) return;
        m[k] = m[k].map(function (h) {
          var c = ch[key(h.r, K1)], a = c && !aru(h.r[C.mt]) && aru(c[C.mt]), b = c && !aru(h.r[C.gt]) && aru(c[C.gt]);
          return a || b ? utsusu(h, function (r) { if (a) r[C.mt] = c[C.mt]; if (b) r[C.gt] = c[C.gt]; return a ? '取付は、同じ太さの直管1mの単価で出しました（単価表の継手の取付が空）' : ''; }) : h;
        });
      });
      if (m[s45] && !m[sk]) m[sk] = m[s45].map(function (h) {
        return utsusu(h, function (r) { r[C.kj] = 'Ｓ管'; delete r.fk; [C.mk, C.gk].forEach(function (c) { if (aru(r[c])) r[c] = num(r[c]) * 2; }); r[C.tei] = ''; r[C.a1] = na(r[C.a1], /45°(エルボ|ｴﾙﾎﾞ)/, 'S管'); return '45°エルボ2個分の金額で出しました（取付は1個分）'; });
      });
      var ry = norm('ＲＹ管'), rk = {};
      if (!m[ry] && m[norm('Ｙ管')] && m[norm('片落管')]) {
        m[norm('片落管')].forEach(function (h) { var k = key(h.r, K1i); if (sz(h.r[C.s2])) (rk[k] = rk[k] || []).push(h.r); });
        var l = []; m[norm('Ｙ管')].forEach(function (h) {
          (rk[key(h.r, K1i)] || []).forEach(function (a) {
            if (!aru(a[C.mk]) || !aru(h.r[C.mk])) return;
            var x = utsusu(h, function (r) { r[C.kj] = 'ＲＹ管'; delete r.fk; r[C.s2] = a[C.s2]; r[C.mk] = num(r[C.mk]) + num(a[C.mk]); r[C.gk] = aru(r[C.gk]) && aru(a[C.gk]) ? num(r[C.gk]) + num(a[C.gk]) : ''; r[C.gf] = aru(r[C.gk]) || aru(r[C.gt]) ? (num(r[C.gk]) || 0) + (num(r[C.gt]) || 0) : ''; r[C.tei] = ''; r[C.a1] = na(r[C.a1], /[YＹ]管/, 'RY管'); r[C.a2] = '\\S1φ×\\S2φ×\\S3φ'; return 'R管とY管を足した金額で出しました（取付は1個分）'; });
            if (a.genDake) x.r.genDake = true; l.push(x);
          });
        });
        if (l.length) m[ry] = l;
      }
    }
    (ix['角ダクト|koji'] && ix['角ダクト|koji'][norm('角ダクト')] || []).forEach(function (h) { kd[key(h.r, K2)] = h.r; });
    ['koji', 'sei'].forEach(function (u) {
      var k = ix['角丸|' + u], n = norm('角丸'); if (!k || !k[n]) return;
      k[n] = k[n].map(function (h) {
        var c = kd[key(h.r, K2)], a = c && !aru(h.r[C.gk]) && aru(c[C.gk]), b = c && u === 'koji' && !aru(h.r[C.gt]) && aru(c[C.gt]);
        return a || b ? utsusu(h, function (r) { if (a) r[C.gk] = c[C.gk]; if (b) r[C.gt] = c[C.gt]; return ''; }) : h;
      });
    });
  }
  Tanka.prototype.rows = function (table, use, kj) {
    var m = this.ix[table + '|' + use] || this.ix[table + '|koji']; return (m && m[norm(kj)]) || [];
  };

  function result(hit, q, how) {
    var p = priceOf(hit.r), o = { found: true, how: how || '', file: hit.file, sheet: hit.sheet, line: hit.line, name: String(hit.r[C.kj]) };
    Object.keys(p).forEach(function (k) { o[k] = p[k]; });
    var r = hit.r; if (r.ita) { r = r.slice(); r[C.ik] = q.ik || ''; }   // 板厚の表の行：見積書の品名には仕様を書く（亜鉛 直管(低圧)）。前の版の見積は 低圧・高圧
    o.hyoji = [fill(r[C.a1], r, q.s), fill(r[C.a2], r, q.s), fill(r[C.b1], r, q.s), fill(r[C.b2], r, q.s)];
    if (hit.r.fk) o.fkInfo = hit.r.fk;
    if (hit.memo) o.memo = hit.memo; var m = o.mitsumori; o.zero = !(m.seisaku || m.toritsuke || m.fukugo);   // 行はあるが単価が入っていない
    return o;
  }
  function times(o, k) {
    ['mitsumori', 'genka'].forEach(function (g) { Object.keys(o[g]).forEach(function (x) { if (o[g][x] != null) o[g][x] = Math.round(o[g][x] * k); }); });
    o.how = k + 'm分'; return o;
  }
  function none(why) { return { found: false, why: why }; }

  /* 単価を引く
     q = { table:'角ダクト', use:'koji'|'kyodo'|'sei', kj, ik:'低圧', zs:'亜鉛', kh:'共板', inn:0.6, uchi:25|50, s:[S1..S5] } */
  Tanka.prototype.find = function (q) {
    var o = this.find0(q);
    if (o.found && o.fkInfo) {   // 板厚の表の行：原価（製作）は表の仕切値。無い・確認中なら前の原価表の数字
      var x = o.fkInfo, mm = x.moto === 'fuka' ? x.tei == null ? '' : '原価はフカガワの仕切値（' + x.tei + '×' + x.kake + '）' : x.moto === 'mae' ? '原価は前の原価表の数字です（' + (x.kaku ? 'フカガワの仕切値は確認中' : 'フカガワの表にこの板厚が無い') + '）' : x.kaku ? '原価がありません（フカガワの仕切値は確認中）' : '';
      if (x.moto === 'fuka') o.fuka = { v: o.genka.seisaku, tei: x.tei, kake: x.kake, sheet: '単価表' };
      if (mm) o.memo = [o.memo, mm].filter(Boolean).join('／');
      delete o.fkInfo; return o;
    }
    if (o.found && q.fk && q.table === '丸ダクト' && this.fuka) {
      var f = this.fukaFind(q), g = o.genka;
      if (f.v > 0) { g.seisaku = f.v; g.fukugo = f.v + (g.toritsuke > 0 ? g.toritsuke : 0); o.fuka = { v: f.v, tei: f.x.tei, kake: f.x.kake, sheet: f.x.sheet }; }
      o.memo = [o.memo, f.memo || '原価は前の原価表の数字です（' + f.nai + '）'].filter(Boolean).join('／');
    }
    return o;
  };
  Tanka.prototype.find0 = function (q) {
    // 製作用のキャンバス・SUS金網は、角と丸で行が分かれている（角＝W×L×H、丸＝φ×L）。一覧から「一般角」などを選んだ物は、そのまま引く
    var kd = q.use === 'sei' && (q.table === 'キャンバス' || q.table === 'SUS金網') && !this.rows(q.table, 'sei', norm(q.kj)).length;
    if (kd && q.table === 'キャンバス') q = Object.assign({}, q, { kj: q.kj + (q.round || !sz((q.s || [])[2]) ? '丸' : '角') });
    if (kd && q.table === 'SUS金網') q = Object.assign({}, q, { kj: q.kj + (q.round || !sz((q.s || [])[1]) ? '丸' : '角') });
    var kj = norm(q.kj) + (q.table === 'ダンパー類' && q.round ? '_丸' : '') + (q.uchi ? norm(q.uchi + 't') : '');
    var list = this.rows(q.table, q.use || 'koji', kj);
    // 前の版（3まで）の丸ダクトの問いは、板厚基準（低圧・高圧）で引いていた。板厚の表では、板厚基準と太さから板厚を決めて引く（低圧＝一般の板厚なので、売値は前と同じ）
    if (q.kyu && q.table === '丸ダクト' && list.some(function (h) { return h.r.ita; })) q = Object.assign({}, q, { inn: maruAtsu(q.kj, q.ik, (q.s || [])[0]) });
    if (!list.length) return none('単価表に「' + q.kj + (q.uchi ? ' 内貼' + q.uchi + 't' : '') + '」がありません');
    var s = [0, 1, 2, 3, 4].map(function (i) { return sz((q.s || [])[i]); });
    var keys = [['ik', C.ik, norm(q.ik)], ['zs', C.zs, zai(q.zs)], ['kh', C.kh, norm(q.kh)]], lab = { ik: '板厚基準', zs: '材質', kh: '工法' };
    for (var i = 0; i < keys.length; i++) {
      var col = keys[i][1], want = keys[i][2];
      if (!list.some(function (h) { return norm(h.r[col]); })) continue;   // この表では使わない鍵
      var n = list.filter(function (h) { return norm(h.r[col]) === want; });
      if (!n.length) return none(lab[keys[i][0]] + '「' + (want || '空') + '」の単価がありません');
      list = n;
    }
    if (list.some(function (h) { return norm(h.r[C.inn]); })) {
      var t = num(q.inn), n2 = list.filter(function (h) { return num(h.r[C.inn]) === t; });
      if (!n2.length) return none('板厚 ' + (t == null ? '空' : t + 't') + ' の単価がありません');
      list = n2;
    }
    // ブリーズラインの取付は 1m あたりの単価。長さを掛ける
    if (q.table === '器具類取付' && norm(list[0].r[C.s2]) === 'L') { var len = num((q.s || [])[1]); return len ? times(result(list[0], q), len / 1000) : none('長さがありません'); }
    var head = norm(list[0].r[C.s1]);
    if (head === 'W×H' || head === 'W+H') return this.band(list, q);
    var used = [0, 1, 2, 3, 4].filter(function (i) { return list.some(function (h) { return sz(h.r[C.s1 + i]) && !anySize(h.r[C.s1 + i]); }); });
    if (!used.length) return result(list[0], q);
    var hit = list.filter(function (h) { return used.every(function (i) { return sz(h.r[C.s1 + i]) === s[i]; }); });
    // ダンパーの表は「長い方×短い方」で入っているので、300×650 は 650×300 で探す（らくらく と同じ）
    if (!hit.length && q.table === 'ダンパー類' && !q.round) q = Object.assign({}, q, { swap: [0, 2] });
    if (!hit.length && q.swap) { var a = q.swap[0], b = q.swap[1], s2 = s.slice(); s2[a] = s[b]; s2[b] = s[a]; hit = list.filter(function (h) { return used.every(function (i) { return sz(h.r[C.s1 + i]) === s2[i]; }); }); }
    // 丸の継手で、フカガワにだけある枝の範囲の行（「101～200」など）
    if (!hit.length) hit = list.filter(function (h) { return used.every(function (i) { var v = String(h.r[C.s1 + i] == null ? '' : h.r[C.s1 + i]); if (/～/.test(v)) { var p = v.split('～').map(num), x = num(s[i]); return x != null && p[0] <= x && x <= p[1]; } return sz(h.r[C.s1 + i]) === s[i]; }); });
    // 表にだけある欄（ガルバのエルボの R など）は、拾いが空なら1つ目の行を使う
    if (!hit.length) hit = list.filter(function (h) { return used.every(function (i) { return s[i] === '' || sz(h.r[C.s1 + i]) === s[i]; }); }).slice(0, used.some(function (i) { return s[i] !== ''; }) ? 1 : 0);
    if (!hit.length) return none('サイズ ' + (q.s || []).filter(function (v) { return v !== '' && v != null; }).join('×') + ' の単価がありません');
    return result(hit[0], q);
  };

  // 「W×H が 0.3㎡以下」「W＋H が 2m以下」のような幅のある表。入る中でいちばん小さい行を使う
  Tanka.prototype.band = function (list, q) {
    var by = norm(q.by || 'W×H'), W = num((q.s || [])[0]) || 0, H = num((q.s || [])[1]) || 0;
    if (by === 'W×H' && !list.some(function (h) { return norm(h.r[C.s1]) === by; }) && list.some(function (h) { return norm(h.r[C.s1]) === 'W+H'; })) by = 'W+H';   // ㎡以下の単価が1つも無く、W＋H の単価だけ入れてある会社（2026-12-27）
    if (q.round && by === 'W+H') return none('丸い物は W＋H の表では引けません');
    var v = by === 'W+H' ? (W + H) / 1000 : (q.round ? Math.PI / 4 * W * W : W * H) / 1e6;   // 丸は円の面積（らくらく の過去の見積と同じ：350φ＝0.1㎡以下、400φ＝0.3㎡以下）
    if (!(v > 0)) return none('サイズがありません');
    var l = list.filter(function (h) { return norm(h.r[C.s1]) === by && num(h.r[C.s2]) >= v - 1e-9; }).sort(function (a, b) { return num(a.r[C.s2]) - num(b.r[C.s2]); });
    return l.length ? result(l[0], Object.assign({}, q, { s: null })) : none('単価表の範囲より大きいサイズです');   // 文字は表の「○㎡以下」をそのまま出す
  };

  var api = { Tanka: Tanka, TABLES: TABLES, COL: C, norm: norm, zai: zai, num: num, fill: fill, MARU: MARU, maruAtsu: maruAtsu, MARU_SIYO: MARU_SIYO, maruSiyo: maruSiyo };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HajiiteTanka = api;
})(typeof window !== 'undefined' ? window : this);

;(window.HJ_HAN = window.HJ_HAN || {})['tanka.js'] = 'hk20261227-13t12271530';
