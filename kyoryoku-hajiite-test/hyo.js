/* ============================================================================
 * はじいて君（見積アプリ） — 単価表の形（2026-12-12 ユーザー決定：縦横の表にまとめる・複合はなし）
 * Copyright (c) 2026 エクスケアダクト. All rights reserved.
 * 社外秘。許可なく複製・改変・再配布・解析・他システムへの流用を禁じます。
 *
 * 単価表（Googleスプレッドシート1冊）の縦横の表と、単価を引く部品（tanka.js）の1行ずつの形を、行き来させる。
 * ここには単価の数字を書かない。
 *   hodoku(tabs)  … 縦横の表 → 1行ずつ（アプリが使う）
 *   kumu(book, 列) … 1行ずつ → 縦横の表（表を作るときに使う）
 * 表の書き方：「■ 名前」の行 → 見出し → 単価の行 → 空の行。行や列を足してもよい。「、」で並べた物は同じ単価
 * 丸ダクトの板厚の表（2026-12-15〜）：「◆ 品名｜材質」の行 → 見出し2段（板厚／売値・定価・掛率・仕切値、右端に取付）→ 行（φ、太い×細い、太い×枝の範囲「101～200」）。yomuIta
 * ========================================================================== */
(function (root) {
  'use strict';
  var T = (typeof module !== 'undefined' && module.exports) ? require('./tanka.js') : root.HajiiteTanka;
  var N = T.norm, num = T.num;
  function has(v) { return N(v) !== ''; }

  // 材質・工法の、画面の呼び名 ⇔ 元の書き方
  var ZS = [['亜鉛鉄板', '亜鉛引鉄板'], ['鋼板 1.6t', '1.6t鋼板'], ['ガルバ', 'ｶﾞﾙﾊﾞﾘｳﾑ'], ['ガルバ 1.6t', '1.6tｶﾞﾙﾊﾞ'], ['ダイマ', 'ﾀﾞｲﾏ'], ['ダイマ 1.6t', '1.6tﾀﾞｲﾏ'], ['ステンレス', 'SUS'], ['ステンレス 1.5t', '1.5tSUS'], ['塩ビ被覆', '塩ﾋﾞ被覆鉄板'], ['塩ビ被覆 1.6t', '1.6t塩ビ被覆']];
  var KH = [['共板', '共板'], ['アングル（FG）', 'FG'], ['アングル（亜鉛FG）', '亜鉛FG'], ['アングル（SUSFG）', 'SUSFG']];
  function to(map, v) { var n = N(v); for (var i = 0; i < map.length; i++) if (N(map[i][1]) === n) return map[i][0]; return String(v == null ? '' : v); }
  function from(map, v) { var n = N(v); for (var i = 0; i < map.length; i++) if (N(map[i][0]) === n) return map[i][1]; return String(v == null ? '' : v); }
  // 板厚の表では、厚い板（1.5t・1.6t）を同じ材質の行の「1.5/1.6」の欄に入れる
  var ATSU = '1.5/1.6';
  var OYA = { '亜鉛鉄板': ['亜鉛引鉄板', '', 0], '鋼板': ['', '1.6t鋼板', 1.6], 'ガルバ': ['ｶﾞﾙﾊﾞﾘｳﾑ', '1.6tｶﾞﾙﾊﾞ', 1.6], 'ダイマ': ['ﾀﾞｲﾏ', '1.6tﾀﾞｲﾏ', 1.6], 'ステンレス': ['SUS', '1.5tSUS', 1.5], '塩ビ被覆': ['塩ﾋﾞ被覆鉄板', '1.6t塩ビ被覆', 1.6] };
  function oya(zs) {
    var n = N(zs);
    for (var k in OYA) { if (n && N(OYA[k][0]) === n) return [k, false]; if (n && N(OYA[k][1]) === n) return [k, true]; }
    return [String(zs), false];
  }

  function row(o) { var s = o.s || []; return [o.kj, o.ik, o.zs, o.kh, o.inn, o.unit, s[0], s[1], s[2], s[3], s[4]].map(function (v) { return v == null ? '' : v; }); }
  function S(r, i) { return r[5 + i]; }
  function nv(v) { var n = num(v); return n == null ? String(v) : n; }

  /* 表の決まり。enc(r)＝元の1行 → [縦の名前…], [横の名前…]（使わない行は null）、dec(縦, 横)＝その逆
     hd：見出しの段の並び（'@'＝製作／取付 の段）。tate：縦の見出し。matome：同じ単価の列をまとめる
     kara：単価が空の物も載せる。iru：製作の単価が1つも無い物は載せない */
  // 縦＝（形状・内貼）材質・工法・圧、横＝板厚
  function itaatsu(id, tab, src, o) {
    return {
      id: id, tab: tab, src: src, unit: '㎡', hd: ['@', '板厚'], atsu: true, iru: true, ikNashi: o.ikNashi,
      tate: (o.kata ? ['形状', '内貼'] : []).concat(['材質'], o.kh ? ['工法'] : [], ['圧']),
      enc: function (r) {
        var m = N(r[0]).match(/^(.*?)(25T|50T)?$/), kata = m[1];
        if (o.kata ? !o.kata.some(function (k) { return N(k) === kata; }) : kata !== N(o.kj)) return null;
        if (o.kh && N(r[3]) === N('ﾒｯﾂ')) return null;
        var z = oya(r[2]), t = [z[0]];
        if (o.kh) t.push(to(KH, r[3]));
        t.push(String(r[1]));
        if (o.kata) t = [o.kata.find(function (k) { return N(k) === kata; }), m[2] ? m[2].toLowerCase() : 'なし'].concat(t);
        var a = num(r[4]);
        return [t, [z[1] ? ATSU : a % 1 ? String(a) : a + '.0']];
      },
      dec: function (t, y) {
        var i = 0, kj = o.kj;
        if (o.kata) { kj = t[0] + (/^(25|50)/.test(N(t[1])) ? N(t[1]).slice(0, 2) + 't' : ''); i = 2; }
        var z = OYA[String(t[i]).trim()], a = String(y[0]) === ATSU, zs = z ? (a ? z[1] : z[0]) : t[i], ik = t[t.length - 1];
        if (!zs) return [];
        return (ik === '共通' ? ['低圧', '高圧'] : [ik]).map(function (p) { return { kj: kj, ik: p, zs: zs, kh: o.kh ? from(KH, t[i + 1]) : '', inn: a ? (z ? z[2] : '') : num(y[0]), unit: '㎡' }; });
      }
    };
  }
  // 丸ダクト 直管：縦＝φ、横＝材質
  function chokkan(id, sheet, ik, both) {
    return {
      id: id, tab: '丸ダクト', src: ['丸ダクト単価', sheet], unit: 'm', hd: ['@', '材質'], tate: ['φ'], iru: true,
      enc: function (r) { return N(r[0]) !== '直管' || N(r[1]) !== ik ? null : [[nv(S(r, 1))], [to(ZS, r[2])]]; },
      dec: function (t, y) { return (both ? ['低圧', '高圧'] : [ik]).map(function (p) { return { kj: '直管', ik: p, zs: from(ZS, y[0]), unit: 'm', s: [num(t[0])] }; }); }
    };
  }
  // 丸継手：縦＝φ（または 太い×細い）、横＝材質→製作・取付→形状
  var TSUGI2 = ['片落管', 'Ｔ管', 'Ｙ管', 'ＲＴ管', 'クロス管', 'Ｒクロス管'].map(N);
  function tsugite(id, ik, two) {
    return {
      id: id, tab: '丸継手 ' + ik, src: ['丸部材単価', ik + '_丸部材'], unit: '個', hd: ['材質', '@', '形状'], tate: [two ? '太い×細い' : 'φ'],
      enc: function (r) {
        var t = TSUGI2.indexOf(N(r[0])) >= 0; if (t !== two || !has(S(r, 1))) return null;
        var b = N(r[0]) === '片落管' ? S(r, 2) : S(r, 3);
        return [[two ? S(r, 1) + '×' + b : nv(S(r, 1))], [to(ZS, r[2]), r[0]]];
      },
      dec: function (t, y) {
        var d = String(t[0]).split('×').map(num), s = !two ? [d[0]] : N(y[1]) === '片落管' ? [d[0], d[1]] : [d[0], '', d[1]];
        return [{ kj: y[1], ik: ik, zs: from(ZS, y[0]), unit: '個', s: s }];
      }
    };
  }
  // 縦＝サイズ、横＝種類
  function syurui(id, tab, src, unit, label, o) {
    return {
      id: id, tab: tab, src: src, unit: unit, hd: o.hd || ['@', '種類'], tate: [label], matome: o.matome, kara: o.kara, both: o.both,
      enc: function (r) { if (!o.kj(r)) return null; var l = o.sz(r); return has(l) ? [[l], [o.yoko ? o.yoko(r) : r[0]]] : null; },
      dec: function (t, y) { return String(y[0]).split('、').map(function (k) { var b = { kj: k, unit: unit, s: o.s(t[0]) }; return o.mod ? o.mod(b, k) : b; }); }
    };
  }
  // 幅×高さ の表（種類ごとに1つ）。■ 名前｜種類｜材質
  function masu(id, tab, src, o) {
    return {
      id: id, tab: tab, src: src, unit: '台', masu: true,
      enc: function (r) { if (!o.kj(r)) return null; var w = num(S(r, 1)), h = num(S(r, o.h)); return w && h ? { k: r[0], z: o.zs ? to(ZS, r[2]) : String(S(r, 5)), w: w, h: h } : null; },
      dec: function (k, z, w, h) { var s = [w]; s[o.h - 1] = h; if (!o.zs && z) s[4] = z; return { kj: k, zs: o.zs ? from(ZS, z) : '', unit: '台', s: s }; }
    };
  }
  // 取付：縦＝種類、横＝面積（幅×高さ ㎡以下）・幅＋高さ（m以下）・大きさ
  var OKISA = ['小', '中', '大', '特大', '特大超'];
  function haba(id, tab, src) {
    return {
      id: id, tab: tab, src: src, unit: '台', hd: ['@', '大きさの決め方', '以下'], tate: ['種類'],
      enc: function (r) {
        var a = N(S(r, 1)), b = S(r, 2);
        if (a === 'W×H') return [[r[0]], ['幅×高さ（㎡以下）', nv(b)]];
        if (a === 'W+H') return [[r[0]], ['幅＋高さ（m以下）', nv(b)]];
        return OKISA.indexOf(String(b)) >= 0 ? [[r[0]], ['大きさ', b]] : null;
      },
      dec: function (t, y) { return [{ kj: t[0], unit: '台', s: /×/.test(y[0]) ? ['W×H', num(y[1])] : /[＋+]/.test(y[0]) ? ['W+H', num(y[1])] : [OKISA.indexOf(String(y[1])) + 1, y[1]] }]; }
    };
  }
  // 名前の一覧
  function ichiran(id, tab, src, o) {
    o = o || {};
    return {
      id: id, tab: tab, src: src, hd: ['@'], tate: ['名前'].concat(o.sz ? [o.szn || 'サイズ'] : [], ['単位']), kara: o.kara, tori: o.tori,
      enc: function (r) { return o.kj && !o.kj(r) ? null : [[r[0]].concat(o.sz ? [o.sz(r)] : [], [r[5]]), []]; },
      dec: function (t) { return [{ kj: t[0], unit: t[t.length - 1], s: o.sz && has(t[1]) ? o.s(t[1]) : [] }]; }
    };
  }

  function is() { var l = [].slice.call(arguments).map(N); return function (r) { return l.indexOf(N(r[0])) >= 0; }; }
  function not(f) { return function (r) { return !f(r); }; }
  function al(r) { return N(S(r, 5)) === 'アルミ'; }
  function s1(r) { return has(S(r, 1)) ? nv(S(r, 1)) : ''; }
  function s2(r) { return nv(S(r, 2)); }
  function s4(r) { return has(S(r, 4)) ? nv(S(r, 4)) : ''; }
  function d1(v) { return [num(v)]; }
  function d4(v) { return ['', '', '', nv(v)]; }
  function wh(r) { return num(S(r, 1)) && num(S(r, 2)) ? S(r, 1) + '×' + S(r, 2) : ''; }
  function dwh(v) { return String(v).split('×').map(num); }
  function maruD(r) { return /_丸$/.test(N(r[0])); }
  function alumi(b) { b.s[4] = 'アルミ'; return b; }
  function m1(r) { return N(S(r, 2)) === 'L' ? '長さ1mあたり' : wh(r); }
  function dm1(v) { return /1M/.test(N(v)) ? ['', 'L'] : dwh(v); }
  function dL(v) { return [num(v), 'L']; }
  function zsYoko(r) { return to(ZS, r[2]); }
  function jikkan(b, k) { b.kj = '実管（丸）'; b.zs = from(ZS, k); return b; }
  function inNashi(r) { return !N(r[4]); }

  var KATA = ['６面ボックス', '５面ボックス'], CH = ['チャンバー', 'ガラリ', 'パネル'], SH = ['消音エルボ', '消音器'];
  var KG = ['器具単価', '器具'], KT = ['器具類取付単価', '器具類取付工事'], KK = ['機器類取付単価', '機器類取付工事'], FD = ['フード単価', 'フード'], DP = ['ダンパー単価', 'ダンパー'], KD = ['角ダクト単価', '角ダクト'], KDS = ['角ダクト製作単価', '角ダクト'], TK = ['撤去工事', '撤去工事'], KA = ['SUS金網単価', 'SUS金網'];
  var ANEMO = is('Ｃ２', 'Ｅ２', 'ＰＣ', 'ＰＥ', 'ＡＣ', 'ＡＥ', 'ＡＰＣ'), NOPK = is('ノズル', 'ＰＫ'), BL = is('ＢＬ'), CL = is('ＣＬ'), TEKKYO_MARU = is('丸ダクト', '丸ダクト保温付');
  var MASU = is('ＶＨＳ', 'ＶＨ', 'ＶＳ', 'Ｖ', 'ＨＳ', 'Ｈ', 'スリット', 'スリット（Ｆ付）', 'ＶＨＳ（Ｆ付）', 'ＨＳ（Ｆ付）', '給排気ガラリ', '排煙口（手動復帰）', '排煙口（自動復帰）');
  var KGHOKA = is('ＲＧ', '給気口（手動復帰）', '給気口（自動復帰）', '副吸込口', '制気口ボックス', 'ＨＥＰＡボックス', 'Ｔラインボックス', '床吹出口', '床吹出口（手動）', '床吹出口（自動）', '床吹出口（自動ファン付）', '床吹出口（ダンパー付）', '差圧ダンパー', 'ウエザーカバー', 'ウエザーカバー（ＦＤ付）');

  var HYO = [
    itaatsu('角ダクト', '角ダクト', KD, { kj: '角ダクト', kh: true }),
    ichiran('角ダクトに足す物', '角ダクト', KD, { kara: true, kj: inNashi }),
    itaatsu('ボックス', 'ボックス・チャンバー', ['ボックス単価', 'ボックス'], { kata: KATA }),
    itaatsu('チャンバー', 'ボックス・チャンバー', ['チャンバー単価', 'チャンバー'], { kata: CH, kh: true }),
    itaatsu('消音エルボ', 'ボックス・チャンバー', ['消音エルボ単価', '消音エルボ'], { kata: SH, kh: true }),
    itaatsu('角丸', 'ボックス・チャンバー', ['角丸単価', '角丸'], { kj: '角丸', kh: true }),
    chokkan('直管 低圧（材工別）', '材工別', '低圧'),
    chokkan('直管 高圧（材工別）', '材工別', '高圧'),
    chokkan('直管 低圧・高圧（材工共）', '材工共', '低圧', true),
    tsugite('継手 低圧（サイズ1つ）', '低圧', false),
    tsugite('継手 低圧（サイズ2つ）', '低圧', true),
    tsugite('継手 高圧（サイズ1つ）', '高圧', false),
    tsugite('継手 高圧（サイズ2つ）', '高圧', true),
    syurui('フレキ', 'フレキ', ['フレキ単価', 'フレキ'], 'm', 'φ', { kj: function () { return true; }, sz: s1, s: d1, hd: ['種類', '@'], both: true }),
    haba('ダンパーの取付', 'ダンパー', ['ダンパー類取付単価', 'ダンパー類取付工事']),
    syurui('丸ダンパー', 'ダンパー', DP, '台', 'φ', {
      kj: maruD, sz: s1, s: d1, matome: true, yoko: function (r) { return String(r[0]).replace('_丸', '') + '／' + zsYoko(r); },
      mod: function (b, k) { var p = k.split('／'); b.kj = p[0] + '_丸'; b.zs = from(ZS, p[1]); return b; }
    }),
    masu('角ダンパー', 'ダンパー', DP, { kj: not(maruD), h: 3, zs: true }),
    syurui('ベントキャップ', '器具', KG, '台', 'φ', { kj: is('ＶＣ', 'ＶＣ（ＦＤ付）'), sz: s1, s: d1, kara: true }),
    syurui('アネモ', '器具', KG, '台', '番手 #', { kj: function (r) { return ANEMO(r) && al(r); }, sz: s4, s: d4, mod: alumi }),
    syurui('ＢＬ', '器具', KG, '台', '長さ', { kj: function (r) { return BL(r) && al(r); }, sz: s2, yoko: function (r) { return String(S(r, 4)); }, s: function (v) { return ['', num(v)]; }, mod: function (b, k) { b.kj = 'ＢＬ'; b.s[3] = k; return alumi(b); } }),
    syurui('ＣＬ', '器具', KG, '台', '長さ', { kj: function (r) { return CL(r) && al(r); }, sz: s2, yoko: s4, s: function (v) { return ['', num(v)]; }, mod: function (b, k) { b.kj = 'ＣＬ'; b.s[3] = num(k); return alumi(b); } }),
    syurui('ノズル・ＰＫ', '器具', KG, '台', '型', { kj: function (r) { return NOPK(r) && al(r); }, sz: s4, s: d4, mod: alumi }),
    ichiran('そのほかの器具', '器具', KG, { kara: true, kj: function (r) { return KGHOKA(r) && (!has(S(r, 5)) || al(r)); }, sz: wh, s: dwh }),
    masu('制気口', '器具', KG, { kj: function (r) { return MASU(r) && (al(r) || !has(S(r, 5))); }, h: 2 }),
    haba('器具の取付', '器具の取付', KT),
    syurui('ベントキャップの取付', '器具の取付', KT, '台', 'φ', { kj: is('ベンドキャップ'), sz: s1, s: d1 }),
    syurui('アネモの取付', '器具の取付', KT, '台', '番手 #', { kj: is('アネモ'), sz: s4, s: d4 }),
    syurui('ノズル・ＰＫの取付', '器具の取付', KT, '台', '型', { kj: NOPK, sz: s4, s: d4 }),
    ichiran('そのほかの器具の取付', '器具の取付', KT, { kj: is('ブリーズカームライン', 'Ｔラインボックス', '副吸込口', '床吹出口', 'ＨＥＰＡボックス'), sz: m1, s: dm1 }),
    syurui('機器の取付（番手）', '機器の取付', KK, '台', '番手 #', { kj: function (r) { return has(S(r, 4)); }, sz: s4, s: d4, matome: true }),
    syurui('機器の取付（φ）', '機器の取付', KK, '台', 'φ', { kj: function (r) { return has(S(r, 1)); }, sz: s1, s: d1, matome: true }),
    ichiran('そのほかの機器の取付', '機器の取付', KK, { kj: function (r) { return !has(S(r, 1)) && !has(S(r, 4)); } }),
    haba('ダクト機器の取付', '機器の取付', ['機器類取付単価', 'ダクト機器類取付工事']),
    ichiran('フード', 'フード', FD, { kara: true, kj: function (r) { return !has(S(r, 1)) && has(r[5]); } }),
    syurui('防雪フード', 'フード', FD, '台', 'サイズ', { kj: function (r) { return !!wh(r); }, sz: wh, s: dwh, hd: ['種類', '@'], matome: true }),
    ichiran('グリスフィルター・ハイガード', 'フード', ['フード単価', 'ハイガード'], { sz: function (r) { return String(S(r, 4)); }, szn: '型番', s: d4 }),
    itaatsu('実管（角）', 'そのほか', ['実管ダクト単価', '実管'], { kj: '実管（角）', kh: true, ikNashi: true }),
    syurui('実管（丸）', 'そのほか', ['実管ダクト単価', '実管'], '台', 'φ', { kj: is('実管（丸）'), sz: s1, s: dL, yoko: zsYoko, mod: jikkan }),
    ichiran('キャンバス', 'そのほか', ['キャンバス単価', 'キャンバス']),
    syurui('ＳＵＳ金網（面積で引く）', 'そのほか', KA, '個', '幅×高さ（㎡以下）', { kj: is('ＳＵＳ金網'), sz: s2, s: function (v) { return ['W×H', num(v)]; } }),
    ichiran('ＳＵＳ金網（角・丸）', 'そのほか', KA, { kj: is('ＳＵＳ金網角', 'ＳＵＳ金網丸') }),
    ichiran('金物', 'そのほか', ['金物類単価', '金物類']),
    ichiran('点検口', 'そのほか', ['点検口類単価', '点検口類']),
    syurui('撤去（丸ダクト）', 'そのほか', TK, 'm', 'φ', { kj: TEKKYO_MARU, sz: s1, s: d1 }),
    ichiran('撤去', 'そのほか', TK, { kj: not(TEKKYO_MARU) }),
    ichiran('附帯工事', '附帯工事', ['ダクト附帯工事', 'ダクト附帯工事'], { sz: function (r) { return String(S(r, 4) || ''); }, s: function (v) { return ['', '', '', v]; } }),
    ichiran('附帯工事（そのほか）', '附帯工事', ['ダクト附帯工事', '工事項目'], { kara: true, tori: true }),
    itaatsu('角ダクト（製作用）', '製作用', KDS, { kj: '角ダクト', kh: true }),
    ichiran('角ダクトに足す物（製作用）', '製作用', KDS, { kara: true, kj: inNashi }),
    itaatsu('ボックス（製作用）', '製作用', ['ボックス製作単価', 'ボックス'], { kata: KATA }),
    itaatsu('チャンバー（製作用）', '製作用', ['チャンバー製作単価', 'チャンバー'], { kata: CH, kh: true }),
    itaatsu('消音エルボ（製作用）', '製作用', ['消音エルボ製作単価', '消音エルボ'], { kata: SH, kh: true }),
    itaatsu('角丸（製作用）', '製作用', ['角丸製作単価', '角丸'], { kj: '角丸', kh: true }),
    itaatsu('実管（角）（製作用）', '製作用', ['実管ダクト製作単価', '実管'], { kj: '実管（角）', kh: true, ikNashi: true }),
    syurui('実管（丸）（製作用）', '製作用', ['実管ダクト製作単価', '実管'], '台', 'φ', { kj: is('実管（丸）'), sz: s1, s: dL, yoko: zsYoko, mod: jikkan }),
    ichiran('キャンバス（製作用）', '製作用', ['キャンバス製作単価', 'キャンバス']),
    ichiran('ＳＵＳ金網（製作用）', '製作用', ['SUS金網製作単価', 'SUS金網']),
    ichiran('金物（製作用）', '製作用', ['金物類製作単価', '金物類'])
  ];
  HYO.forEach(function (h) { if (/^(直管 低圧（材工別）|継手 低圧（サイズ[12]つ）)$/.test(h.id)) h.maru = true; });
  var SEI = '製作（材料）', TORI = '取付';
  function kind(v) { var n = N(v); return /^(製作|材料)/.test(n) ? 0 : /^取付/.test(n) ? 1 : -1; }
  function J(v) { return JSON.stringify(v); }

  // ---------------- カテゴリ／種類／品目（2027-01-02 ユーザー「単価表もカテゴリ/種類/品目にして」） ----------------
  /* シートの名前＝「カテゴリ／種類」（かっこは中の分け方）。種類の呼び名は手拾い入力と同じ。左は前の名前。
     協力会社の金額の鍵（masuZen）とひな形には前の名前が入っているので、中では前の名前のまま使い、見せるときだけ bun() で替える */
  var TABNA = [['角ダクト', 'ダクト／角ダクト'], ['ボックス・チャンバー', 'ダクト／ボックス・チャンバー'], ['丸ダクト', 'ダクト／スパイラル'], ['丸ダクト（板厚）', 'ダクト／スパイラル（直管）'], ['丸継手（板厚）', 'ダクト／スパイラル（継手）'], ['丸継手 低圧', 'ダクト／スパイラル（継手 低圧）'], ['丸継手 高圧', 'ダクト／スパイラル（継手 高圧）'],
    ['フレキ', 'ダクト／フレキ'], ['ダンパー', 'ダクト／ダンパー'], ['フード', 'ダクト／フード'], ['器具', 'ダクト／制気口'], ['器具の取付', 'ダクト／制気口（取付）'], ['そのほか', 'ダクト／その他'], ['附帯工事', 'ダクト／その他（附帯工事）'], ['製作用', 'ダクト／製作用'], ['機器の取付', '機器']];
  var SHURUI = ['角ダクト', 'スパイラル', 'フレキ', 'ボックス・チャンバー', 'ダンパー', 'フード', '制気口', 'その他'].map(function (s) { return 'ダクト／' + s; }).concat('機器'), HYOBUN = { '角ダクト': 0, '丸ダクト': 1, 'フレキ類': 2, 'ボックス': 3, 'チャンバー': 3, '消音エルボ': 3, '角丸': 3, 'ダンパー類': 4, 'ダンパー取付': 4, 'フード類': 5, '器具類': 6, '器具類取付': 6, '機器類取付': 8 };
  function maeNa(tab) { var n = N(tab), h = TABNA.filter(function (t) { return N(t[1]) === n; })[0]; return h ? h[0] : tab; }
  // 前の名前 → { zen: 全部の名前, c: カテゴリ／種類, cat, shu }
  function bun(tab) { var n = N(tab), h = TABNA.filter(function (t) { return N(t[0]) === n; })[0], z = h ? h[1] : String(tab), c = z.replace(/（.*?）$/, ''), p = c.split('／'); return { zen: z, c: c, cat: p[0], shu: p[1] || p[0] }; }
  // 単価を引く表（tanka.js の TABLES）の名前 → カテゴリ／種類
  function bunT(t) { return t === JH ? TSUIKA : SHURUI[HYOBUN[t] == null ? 7 : HYOBUN[t]]; }
  // 手で書いた「ダクト/ダンパー」などを、決まった書き方にそろえる。決まりに無い物は、そのまま
  function bunSoroe(c) { var k = function (v) { return N(v).replace(/[\/>＞・\s]/g, ''); }, n = k(c), h = n && SHURUI.filter(function (s) { return k(s) === n || k(s.split('／')[1]) === n; })[0]; if (h) return h;
    var s = String(c == null ? '' : c).trim(), m = /^(ダクト|配管|保温|その他)\s*[\/／>＞]\s*(.+)$/.exec(s); return m ? m[1] + '／' + m[2].trim().replace(/[\/／]/g, '・') : s;   // 使う会社が足した種類
  }
  /* 使う会社が足した種類（配管／冷媒管 など。2027-01-02）かどうか。足した種類の品目は、ほかの種類に同じ名前があっても混ざらないように、
     単価を引く表の形状（kj）を「配管／冷媒管／エルボ」の形にする。決まった種類（SHURUI）と、／ の無い物は、前と同じ品名だけ */
  function jibunC(c) { var s = bunSoroe(c); return /^(ダクト|配管|保温|その他)／./.test(s) && SHURUI.indexOf(s) < 0 && s !== 'ダクト／製作用' ? s : ''; }
  function jkj(j) { var c = jibunC(j.c); return c ? c + '／' + String(j.n).trim() : String(j.n == null ? '' : j.n).trim(); }

  // 足した品目の種類 → 見積の工事の段
  var SEC = [[/^配管/, '配管工事'], [/^保温/, '保温工事'], [/撤去/, '撤去工事'], [/^その他\//, 'その他工事'], [/角ダクト|角丸/, '角ダクト工事'], [/丸ダクト|スパイラル|継手/, 'スパイラルダクト工事'], [/フレキ/, 'フレキ工事'], [/制気口|器具|ガラリ/, '制気口工事'], [/ボックス|チャンバー|消音/, 'ボックス・チャンバー工事'], [/ダンパー/, 'ダンパー工事'], [/実管/, '実管ダクト工事'], [/キャンバス/, 'キャンバス継手工事'], [/フード/, 'フード工事'], [/点検口|測定口/, '点検口工事'], [/機器|ファン|送風機|換気扇/, '機器類工事'], [/金物|アングル/, '金物類工事']];
  function secOf(c) { var s = String(c == null ? '' : c).trim().normalize('NFKC'), h = SEC.filter(function (x) { return x[0].test(s); })[0]; return h ? h[1] : ''; }
  function jsec(j) { T.JSEC = {}; (j || []).forEach(function (x) { if (!x.r) { var s = secOf(x.c); if (s) T.JSEC[N(jkj(x))] = s; } }); }
  T.secOf = secOf;   // 拾いの足した種類の段も、同じ決まりで（mitsu.js）

  /* 弊社の単価表に足した品目（「◇ 追加した品目」の表。単価表＝製作・取付、原価表＝製作・取付の原価）→ 協力会社の品物と同じ形
     見出し：カテゴリ｜種類｜品目｜材質｜仕様・工法｜サイズ・型番｜単位｜製作（材料）｜取付。空の行があっても、次の表まで読む */
  var TSUIKA = '追加した品目';
  function tsuika(tanka, genka, komatta) {
    var out = [], ix = {}, moji = function (v) { return String(v == null ? '' : v).trim(); };
    [[tanka, 0], [genka || {}, 2]].forEach(function (b) { Object.keys(b[0]).forEach(function (tab) {
      var g = b[0][tab] || [], i, y; for (i = 0; i < g.length; i++) {
        if (moji(g[i][0]).charAt(0) !== '◇') continue; var hd = (g[i + 1] || []).map(function (v) { return N(v); }), at = function (re) { for (var c = 0; c < hd.length; c++) if (re.test(hd[c])) return c; return -1; };
        var A = { cat: at(/^カテゴリ/), shu: at(/^種類/), n: at(/^(品目|品名)/), z: at(/^材質/), h: at(/^仕様/), s: at(/^サイズ/), u: at(/^単位/), v0: at(/^(製作|材料)/), v1: at(/^取付/) };
        if (A.n < 0 || A.u < 0 || A.v0 < 0 && A.v1 < 0) { komatta.push(tab + ' ' + (i + 2) + '行目：「' + TSUIKA + '」の見出しが変わっています'); continue; }
        for (y = i + 2; y < g.length && !/[■◆◇]/.test(moji(g[y][0]).charAt(0)); y++) {
          var r = g[y], t = function (k) { return A[k] < 0 ? '' : moji(r[A[k]]); }, doko = tab + ' ' + (y + 1) + '行目：', j = { n: t('n'), z: t('z'), h: t('h'), s: t('s'), u: t('u'), c: bunSoroe([t('cat'), t('shu')].filter(Boolean).join('／')), v: [null, null, null, null], r: null };
          var kn = ['v0', 'v1'].map(function (k) { var v = t(k), n = num(v); if (v && n == null) komatta.push(doko + '数字でない物「' + v + '」があります'); return v && n != null ? n : null; }); if (!j.n && kn[0] == null && kn[1] == null) continue;
          if (!j.n) { komatta.push(doko + '品目の名前が空です'); continue; } if (kn[0] == null && kn[1] == null) continue;   // 金額がまだの行は、単価なし
          if (!j.u) { komatta.push(doko + '「' + j.n + '」の単位が空です'); continue; }
          var k = [jkj(j), j.z, j.h, j.s, j.u].map(N).join('|'), o = ix[k]; if (!b[1] && o) { komatta.push(doko + '「' + j.n + '」が2か所にあります'); continue; }
          if (b[1] && !o) { komatta.push(doko + '「' + j.n + '」が、単価表の「' + TSUIKA + '」にありません'); continue; }
          if (!o) { o = ix[k] = j; out.push(j); } o.v[b[1]] = kn[0]; o.v[b[1] + 1] = kn[1];
        }
        i = y - 1;
      }
    }); });
    return out;
  }
  function uniq(a) { return a.filter(function (v, i) { return a.indexOf(v) === i; }); }

  // 幅×高さ の表を組む
  function kumuMasu(h, list, out) {
    var g = {}, by = {};
    list.forEach(function (x) { if (!x[1][0]) return; var k = x[0].k + '｜' + x[0].z; (g[k] = g[k] || { k: x[0].k, z: x[0].z, m: {} }).m[x[0].w + '×' + x[0].h] = x[1][0]; });
    Object.keys(g).forEach(function (k) { var j = g[k].z + J(g[k].m); if (by[j]) by[j].k += '、' + g[k].k; else by[j] = g[k]; });
    Object.keys(by).forEach(function (j) {
      var b = by[j], ks = Object.keys(b.m).map(function (x) { return x.split('×').map(Number); });
      function sj(i) { return uniq(ks.map(function (x) { return x[i]; })).sort(function (a, c) { return a - c; }); }
      var W = sj(0), H = sj(1);
      out.push({ tab: h.tab, title: h.id + '｜' + b.k + (b.z ? '｜' + b.z : ''), nk: 1, masu: true, head: [['高さ＼幅'].concat(W)], body: H.map(function (y) { return [y].concat(W.map(function (w) { return b.m[w + '×' + y] || ''; })); }) });
    });
  }
  // ふつうの表を組む
  function kumuHyo(h, list, out) {
    var R = {}, ro = [], Y = {}, yo = [];
    list.forEach(function (x) {
      var t = x[0][0], y = x[0][1], tk = J(t), yk = J(y), v = x[1];
      if (!v[0] && !v[1] && !h.kara) return;
      if (!R[tk]) { R[tk] = { t: t, v: {} }; ro.push(tk); }
      if (!Y[yk]) { Y[yk] = { y: y, n: [0, 0] }; yo.push(yk); }
      R[tk].v[yk] = v; if (v[0]) Y[yk].n[0]++; if (v[1]) Y[yk].n[1]++;
    });
    if (h.iru && h.atsu) ro = ro.filter(function (k) { return Object.keys(R[k].v).some(function (y) { return R[k].v[y][0]; }); });
    if (h.iru && !h.atsu) yo = yo.filter(function (k) { return Y[k].n[0]; });
    if (!ro.length || !yo.length) return;
    if (h.atsu) {
      yo.sort(function (a, b) { return parseFloat(Y[a].y[0]) - parseFloat(Y[b].y[0]); });
      var kesu = {};   // 低圧と高圧が同じなら「共通」の1行にする
      ro.forEach(function (k) {
        var t = R[k].t, l = t.length - 1;
        if (h.ikNashi) { t[l] = '－'; return; }
        if (N(t[l]) !== '低圧') return;
        var p = J(t.slice(0, l).concat(['高圧']));
        if (ro.indexOf(p) >= 0 && J(R[p].v) === J(R[k].v)) { kesu[p] = 1; R[k].t = t.slice(0, l).concat(['共通']); }
      });
      ro = ro.filter(function (k) { return !kesu[k]; });
      // 並び：形状・内貼は元の順、材質は 亜鉛・鋼板・ガルバ・ダイマ・ステンレス・塩ビ、工法は 共板・FG・亜鉛FG・SUSFG
      var zi = h.tate.indexOf('材質'), ks = Object.keys(OYA), ko = KH.map(function (x) { return x[0]; }), po = ['共通', '低圧', '高圧', '－'];
      var jun = function (k) { var t = R[k].t; return [zi ? KATA.concat(CH, SH).indexOf(t[0]) : 0, zi ? ['なし', '25t', '50t'].indexOf(t[1]) : 0, ks.indexOf(t[zi]), ko.indexOf(t[zi + 1]), po.indexOf(t[t.length - 1])]; };
      ro.sort(function (a, b) { var x = jun(a), y = jun(b); for (var i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; });
    } else if (ro.every(function (k) { return R[k].t.length === 1 && typeof R[k].t[0] === 'number'; })) ro.sort(function (a, b) { return R[a].t[0] - R[b].t[0]; });
    if (h.matome) {
      var sm = {};
      yo = yo.filter(function (k) { var j = J(ro.map(function (r) { return R[r].v[k] || 0; })); if (sm[j]) { Y[sm[j]].y = [Y[sm[j]].y[0] + '、' + Y[k].y[0]]; return false; } sm[j] = k; return true; });
    }
    var any = [0, 1].map(function (i) { return yo.some(function (k) { return Y[k].n[i]; }); });
    if (h.kara && !any[0] && !any[1]) any = [true, false];
    if (h.tori) any = [false, true];
    var cols = [], at = h.hd.indexOf('@');
    function push(k, i) { if (any[i] && (h.both || h.kara || h.atsu || Y[k].n[i])) cols.push([k, i]); }
    if (at === 0) [0, 1].forEach(function (i) { yo.forEach(function (k) { push(k, i); }); });
    else if (h.hd.length === 2) yo.forEach(function (k) { push(k, 0); push(k, 1); });
    else uniq(yo.map(function (k) { return Y[k].y[0]; })).forEach(function (z) { [0, 1].forEach(function (i) { yo.forEach(function (k) { if (Y[k].y[0] === z) push(k, i); }); }); });
    var head = h.hd.map(function (d, q) {
      return h.tate.map(function (x) { return q === 0 ? x : ''; }).concat(cols.map(function (c) { return q === at ? (c[1] ? TORI : SEI) : Y[c[0]].y[q > at ? q - 1 : q]; }));
    });
    out.push({ tab: h.tab, title: h.id, unit: h.unit, nk: h.tate.length, head: head, body: ro.map(function (k) { return R[k].t.concat(cols.map(function (c) { var v = R[k].v[c[0]]; return v && v[c[1]] ? v[c[1]] : ''; })); }) });
  }
  /* 1行ずつ → 縦横の表。ca・cb＝製作・取付の列の番号（見積 11・12、原価 14・15）。
     返り：[{ tab, title, head:[[…]], body:[[…]], nk:縦の見出しの数 }] */
  function kumu(book, ca, cb) {
    var out = [];
    HYO.forEach(function (h) {
      var rows = (book[h.src[0]] || {})[h.src[1]] || [], list = [];
      for (var i = 2; i < rows.length; i++) { var r = rows[i]; if (!r || !N(r[0])) continue; var e = h.enc(r); if (e) list.push([e, [num(r[ca]) || 0, num(r[cb]) || 0]]); }
      (h.masu ? kumuMasu : kumuHyo)(h, list, out);
    });
    return out;
  }

  // 縦横の表（{タブの名前:[[セル]]}）を読み、単価1つごとに fn(表の決まり, 中身, 0製作／1取付, 単価) を呼ぶ
  function yomu(tabs, fn, komatta) {
    var ids = {}; HYO.forEach(function (h) { ids[N(h.id)] = h; });
    Object.keys(tabs).forEach(function (tab) {
      var g = tabs[tab] || [], i = 0;
      function kazu(r, c, y) { var v = num(r[c]); if (has(r[c]) && v == null) komatta.push(tab + ' ' + (y + 1) + '行目：数字でない物「' + r[c] + '」があります'); return v || 0; }
      while (i < g.length) {
        var a = String(g[i][0] == null ? '' : g[i][0]).trim(); if (a.charAt(0) !== '■') { i++; continue; }
        var p = a.slice(1).trim().split('｜'), h = ids[N(p[0])], st = i + 1;
        if (!h) { komatta.push(tab + ' ' + (i + 1) + '行目：「' + p[0] + '」は知らない表です'); i++; continue; }
        var nh = h.masu ? 1 : h.hd.length, nk = h.masu ? 1 : h.tate.length, hd = [], q, c;
        // 見出し。上の段の空きは左の続き（結合したセル）
        for (q = 0; q < nh; q++) { var src = g[st + q] || [], l = [], prev = ''; for (c = nk; c < src.length; c++) { var v = src[c]; if (has(v)) prev = v; else if (q < nh - 1) v = prev; l[c] = v; } hd.push(l); }
        for (var y = st + nh; y < g.length; y++) {
          var r = g[y]; if (String(r[0] == null ? '' : r[0]).trim().charAt(0) === '■' || !r.some(has)) break;
          var t = r.slice(0, nk); if (!has(t[0])) { komatta.push(tab + ' ' + (y + 1) + '行目：左の見出しが空です'); continue; }
          if (h.masu) {
            for (c = 1; c < r.length; c++) { var w = num(hd[0][c]), x = kazu(r, c, y); if (!w || !x) continue; String(p[1] || '').split('、').forEach(function (k) { fn(h, h.dec(k, p[2] || '', w, num(t[0])), 0, x); }); }
            continue;
          }
          if (h.ikNashi) t[nk - 1] = '';
          for (c = nk; c < hd[nh - 1].length; c++) {
            if (!has(hd[nh - 1][c])) continue;
            var at = h.hd.indexOf('@'), kd = kind(hd[at][c]); if (kd < 0) continue;
            var val = kazu(r, c, y); if (!val && !h.kara) continue;
            h.dec(t, hd.filter(function (_, n) { return n !== at; }).map(function (m) { return m[c]; })).forEach(function (o) { fn(h, o, kd, val); });
          }
        }
        i = y;
      }
    });
  }
  /* 丸ダクトの板厚の表（◆）を読む。返り：[{ kj, zs, key, s, t, uri, tei, kake, shi, kaku, tori, choku }]
     uri＝売値、shi＝仕切値（数字のときだけ）、kaku＝仕切値が数字でない（「確認 …」「数字※」＝フカガワに確かめる所）、tori＝取付 */
  function yomuIta(tabs, komatta) {
    var out = [], TW = ['片落管'].map(N);
    Object.keys(tabs).forEach(function (tab) {
      var g = tabs[tab] || [], i = 0;
      while (i < g.length) {
        var a = String(g[i][0] == null ? '' : g[i][0]).trim(); if (a.charAt(0) !== '◆') { i++; continue; }
        var p = a.slice(1).trim().split('｜'), kj = String(p[0] || '').trim(), zs = from(ZS, String(p[1] || '').trim()), h1 = g[i + 1] || [], h2 = g[i + 2] || [], col = [], tc = -1, t = null, c;
        for (c = 1; c < Math.max(h1.length, h2.length); c++) {
          var l = String(h1[c] == null ? '' : h1[c]).trim(); if (l === '取付') { tc = c; continue; } if (l) t = num(l.replace(/t$/i, ''));
          var k = String(h2[c] == null ? '' : h2[c]).trim(); if (t != null && /^(売値|定価|掛率|仕切値)$/.test(k)) col.push([c, t, k]);
        }
        var choku = N(kj) === N('直管'), y;
        for (y = i + 3; y < g.length; y++) {
          var r = g[y] || []; if (String(r[0] == null ? '' : r[0]).trim().charAt(0) === '◆' || !r.some(has)) break;
          var key = String(r[0] == null ? '' : r[0]).trim(); if (!key) { komatta.push(tab + ' ' + (y + 1) + '行目：左の見出しが空です'); continue; }
          var d = key.normalize('NFKC').split(/[×x]/), D = num(d[0]), e = d.length > 1 ? d[1].replace(/~/g, '～') : null;
          if (!(D > 0) || (e != null && !/^\d+(～\d+)?$/.test(e))) { komatta.push(tab + ' ' + (y + 1) + '行目：太さ「' + key + '」が読めません'); continue; }
          var ev = e == null ? null : /～/.test(e) ? e : num(e), sz = e == null ? [D] : TW.indexOf(N(kj)) >= 0 ? [D, ev] : [D, '', ev];
          var by = {}, tori = num(r[tc]); if (tc >= 0 && has(r[tc]) && tori == null) komatta.push(tab + ' ' + (y + 1) + '行目：取付が数字でありません「' + r[tc] + '」');
          col.forEach(function (x) { var v = r[x[0]]; if (!has(v)) return; (by[x[1]] = by[x[1]] || {})[x[2]] = v; });
          if (!Object.keys(by).length && tori != null) by[T.MARU[choku ? 'choku' : 'tsugi'].ippan(D)] = {};   // 取付だけの太さは、一般の板厚の行（「製作の単価が入っていません」と出す）
          Object.keys(by).forEach(function (tk) {
            var b = by[tk], uri = num(b['売値']), shi = num(b['仕切値']);
            if (has(b['売値']) && uri == null) komatta.push(tab + ' ' + (y + 1) + '行目：売値が数字でありません「' + b['売値'] + '」');
            out.push({ kj: kj, zs: zs, key: key, s: sz, t: Number(tk), uri: uri, tei: num(b['定価']), kake: num(b['掛率']), shi: shi, kaku: has(b['仕切値']) && shi == null, tori: tori, choku: choku });
          });
        }
        i = y;
      }
    });
    return out;
  }
  // 板厚の表の行の、見積書に出す文字：前の表の文字のまま（「(\IK)」には引くときに仕様＝低圧・排煙・厨房排気が入る。2026-12-16 ユーザー「見積は低圧などの仕様を記入します」）
  function itaYobina(yobina, s, x) {
    // ＲＹ管（2026-12-19 ユーザー「B」＝フカガワのRY管の段）：表は 元×取出 で引くが、見積書には 元×先×取出 の3つを出す（前の R管＋Y管 と同じ書き方）
    var ry = s !== '直管' && N(x[0]) === N('ＲＹ管');
    var f = s === '直管' ? ['丸ダクト単価', '材工別'] : ['丸部材単価', '低圧_丸部材'], z = x.slice(); z[1] = '低圧'; if (ry) z[0] = 'Ｙ管';
    var y = yobina && yobina(f[0], f[1], z);
    if (ry) return [y && /[YＹ]管/.test(y[0]) ? String(y[0]).replace(/[YＹ]管/, 'RY管') : '\\ZS RY管(\\IK)', '\\S1φ×\\S2φ×\\S3φ', '', ''];   // 品名は Ｙ管 の書き方（亜鉛 Y管(低圧)）に合わせる
    return (y || ['\\ZS \\KJ(\\IK)', x[C2.s2] !== '' || x[C2.s3] !== '' ? '\\S1φ×' + (x[C2.s2] !== '' ? '\\S2' : '\\S3') + 'φ' : '\\S1φ', '', '']).map(String);
  }
  var C2 = T.COL;

  /* 縦横の表 → 1行ずつ（tanka.js に渡す形）。genka：原価表（同じ形。無くてもよい）。yobina：見積書に出す文字を返す関数（無くてもよい）
     複合の欄には 製作＋取付 を入れる。返り：{ book, komatta:[読めなかった所] }
     製作の原価は、工事用でも製作用でも同じ（2026-12-14 ユーザー決定）：原価表の工事用の表を、製作用の行にも入れる。
     原価表に「製作用」の表が残っていても読まない。板厚の表は、原価だけあって単価表に無い物も行を作る（単価は0＝単価なしのまま） */
  function hodoku(tabs, genka, yobina, jisha) {
    var komatta = [], book = {}, m = {};
    HYO.forEach(function (h) { (book[h.src[0]] = book[h.src[0]] || {})[h.src[1]] = [[], []]; });
    function ire(off) {
      return function (h, o, kd, v) {
        var r = row(o), k = h.src.join('|') + '|' + r.map(N).join('|'), x = m[k];
        if (!x) { if (off && !((h.atsu || h.maru) && v)) return; x = m[k] = r.concat([0, 0, 0, 0, 0, 0, '', '', '', '', '']); if (off) x.genDake = true; book[h.src[0]][h.src[1]].push(x); }
        if (!off && v && x[11 + kd] && x[11 + kd] !== v) komatta.push(bun(h.tab).zen + '「' + h.id + '」：' + r.filter(has).join(' ') + ' が2か所にあり、単価が違います');
        if (v) x[off + 11 + kd] = v;
      };
    }
    yomu(tabs, ire(0), komatta);
    var ita = yomuIta(tabs, komatta), IB = book['丸ダクト板厚'] = { '直管': [[], []], '継手': [[], []] }, im = {};
    ita.forEach(function (o) {
      var r = [o.kj, '', o.zs, '', o.t, o.choku ? 'm' : '個', o.s[0], o.s[1] == null ? '' : o.s[1], o.s[2] == null ? '' : o.s[2], '', '', o.uri || 0, o.tori || 0, 0, o.shi || 0, 0, 0, o.tei || '', '', '', '', ''];
      var k = o.choku ? '直管' : '継手', mk = [k, N(o.kj), N(o.zs), o.t, o.key.normalize('NFKC')].join('|');
      if (im[mk]) { komatta.push('丸ダクトの板厚の表：' + o.kj + ' ' + o.zs + ' ' + o.key + ' ' + o.t + 't が2か所にあります'); return; }
      r.ita = true; r.fk = { moto: o.shi > 0 ? 'fuka' : '', tei: o.tei, kake: o.kake, kaku: o.kaku }; im[mk] = r; IB[k].push(r);
    });
    var ig = ire(3);
    if (genka) yomu(genka, function (h, o, kd, v) {
      if (h.tab === '製作用') return;
      ig(h, o, kd, v); var f = h.src[0].replace(/単価$/, '製作単価');
      if (kd === 0 && f !== h.src[0] && book[f]) ig({ src: [f, h.src[1]], atsu: h.atsu }, o, 0, v);
    }, []);
    // 板厚の表の原価：前の原価表の「低圧」の行（材工別の直管・低圧の継手）。製作は一般の板厚の欄で仕切値が無い物だけ、取付はどの板厚にも
    var mae = {}, mk2 = function (r) { return [N(r[0]), N(r[2]), [6, 7, 8].map(function (c) { var n = num(r[c]); return n == null ? N(r[c]) : String(n); }).join('×')].join('|'); };
    [['丸ダクト単価', '材工別'], ['丸部材単価', '低圧_丸部材']].forEach(function (fs) { ((book[fs[0]] || {})[fs[1]] || []).forEach(function (r) { if (r.length && N(r[1]) === N('低圧')) mae[mk2(r)] = r; }); });
    ['直管', '継手'].forEach(function (k) { IB[k].forEach(function (r) {
      var m0 = mae[mk2(r)]; if (!m0) return;
      if (num(m0[15]) > 0) r[15] = num(m0[15]);
      if (!(r[14] > 0) && num(m0[14]) > 0 && T.MARU[k === '直管' ? 'choku' : 'tsugi'].ippan(num(r[6])) === r[4]) { r[14] = num(m0[14]); r.fk.moto = 'mae'; }
    }); });
    if (!jisha) {   // 弊社：シートに足した品目。ある時だけ、単価を引く表に加える
      jisha = tsuika(tabs, genka, komatta); if (jisha.length) { T.TABLES[JH] = { koji: [[JH, JH]] }; T.JHS = true; jsec(jisha); } else if (T.JHS) { delete T.TABLES[JH]; T.JHS = false; T.JSEC = {}; }
    }
    if (jisha.length) jishaIre(book, jisha);
    Object.keys(book).forEach(function (f) { Object.keys(book[f]).forEach(function (s) { book[f][s].forEach(function (x) {
      if (x.jisha) { x[13] = x[11] + x[12]; x[16] = x[14] + x[15]; return; }
      if (!x.length) return; x[13] = x[11] + x[12]; x[16] = x[14] + x[15];
      var y = f === '丸ダクト板厚' ? itaYobina(yobina, s, x) : yobina && yobina(f, s, x); if (y) for (var i = 0; i < 4; i++) x[18 + i] = y[i]; else x[18] = x[0];
    }); }); });
    return { book: book, komatta: komatta };
  }

  // ---------------- 協力会社の自社の単価表（2026-12-26 ユーザー決定） ----------------
  /* 表を1つずつ取り出す。形の分からない表・メモ・表の外の字は出さない（弊社の金額が混ざらないように、分かる物だけ通す）
     返り：[{ tab, mei（題の行）, nh（見出しの段）, nk（左の見出しの列）, hd（見出し。左の空きは続き）, cols（金額の列）, rows（左の見出し）}] */
  function toridasu(tabs) {
    var ids = {}, out = []; HYO.forEach(function (h) { ids[N(h.id)] = h; });
    Object.keys(tabs).forEach(function (tab) {
      var g = tabs[tab] || [], i, moji = function (v) { return String(v == null ? '' : v).trim(); };
      for (i = 0; i < g.length; i++) {
        var a = moji(g[i][0]), m = a.charAt(0), ita = m === '◆', h = m === '■' && ids[N(a.slice(1).trim().split('｜')[0])]; if (!ita && !h) continue;
        var nh = ita ? 2 : h.masu ? 1 : h.hd.length, nk = ita || h.masu ? 1 : h.tate.length, hd = [], cols = [], rows = [], c, q, w = 0;
        for (q = 1; q <= nh; q++) w = Math.max(w, (g[i + q] || []).length);
        for (q = 1; q <= nh; q++) { var sr = g[i + q] || [], l = [], pv = ''; for (c = 0; c < w; c++) { var v = moji(sr[c]); if (c >= nk) { if (v) pv = v; else if (q < nh) v = pv; } l[c] = v; } hd.push(l); }
        for (c = nk; c < w; c++) {
          var last = hd[nh - 1][c], at = ita || h.masu ? -1 : h.hd.indexOf('@');
          if (ita ? /^(売値|仕切値)$/.test(last) && num(String(hd[0][c]).replace(/t$/i, '')) != null || (hd[0][c] === '取付' && !last) : h.masu ? num(last) : has(last) && kind(hd[at][c]) >= 0) cols.push(c);
        }
        for (var y = i + nh + 1; y < g.length; y++) { var k0 = moji((g[y] || [])[0]).charAt(0); if (k0 === '■' || k0 === '◆' || !(g[y] || []).some(has)) break; if (moji(g[y][0])) rows.push(g[y].slice(0, nk)); }
        out.push({ tab: maeNa(tab), mei: a, ita: ita, nh: nh, nk: nk, hd: hd, cols: cols, rows: rows }); i = y - 1;
      }
    });
    return out;
  }
  // 金額を全部抜いた形。協力会社に渡すひな形（1回だけ弊社の画面で作る）
  function kara(tabs) {
    var o = {}; toridasu(tabs).forEach(function (t) {
      if (t.tab === 'フカガワ') return; var g = o[t.tab] = o[t.tab] || []; if (g.length) g.push(['']); g.push([t.mei]);
      t.hd.forEach(function (l) { g.push(l.slice(0, t.nk).concat(t.cols.map(function (c) { return l[c]; }))); });
      t.rows.forEach(function (r) { g.push(r.concat(t.cols.map(function () { return ''; }))); });
    });
    return o;
  }
  /* 金額を入れるマスの一覧（単価を入れる画面が使う）。b＝'t' 単価表・'g' 原価表
     鍵＝表・行・列の名前。表の行や列が増えても、入れた金額は同じ所に付いたままになる */
  function masuZen(tabs, b) {
    return toridasu(tabs).map(function (t) {
      var hd = t.hd.map(function (l) { return t.cols.map(function (c) { return l[c]; }); }), atta = {};
      return { b: b, tab: t.tab, na: t.mei.slice(1).trim(), hidari: t.hd[t.nh - 1].slice(0, t.nk), hd: hd, cols: t.cols, gyo: t.rows.map(function (r) {
        return { t: r, k: t.cols.map(function (c, x) { var k = [b, N(t.tab), N(t.mei), r.map(N).join('/'), hd.map(function (l) { return N(l[x]); }).join('/')].join('|'); if (atta[k]) return ''; atta[k] = 1; return k; }) };
      }) };
    });
  }
  /* Excel から取り込んだ物（2026-12-26 ユーザー「自由に足せるようにする」）。jisha＝[{ n 品名, z 材質, h 仕様, s サイズ, u 単位, c 種類, v:[製作, 取付, 原価, 取付の原価], r }]
     r がある物＝アプリの表の品物（[ファイル, シート, 左の11列]）。表に無い大きさや、表では ほかの物と同じマスになる物の金額。同じ行があればその行に重ね、無ければ行を足す
     r が無い物＝その会社だけの品物。「自社の品物」の表に入る。同じ品名の中で ちがう欄（材質・仕様・サイズ）だけを、選ぶ欄にする */
  var JH = '自社の品物', JC = [11, 12, 14, 15];
  function jishaIre(book, jisha) {
    var ix = {}, own = {}, moji = function (v) { return String(v == null ? '' : v).trim(); };
    jisha.forEach(function (j) {
      if (!j.r) { var k0 = N(jkj(j)); (own[k0] = own[k0] || []).push(j); return; }
      var f = j.r[0], s = j.r[1], l = (book[f] || {})[s], c = j.r.slice(2, 13), k = f + '|' + s, m = ix[k]; if (!l) return;
      if (!m) { m = ix[k] = {}; l.forEach(function (r) { if (r.length) m[r.slice(0, 11).map(N).join('|')] = r; }); }
      var r = m[c.map(N).join('|')]; if (!r) { r = m[c.map(N).join('|')] = c.concat([0, 0, 0, 0, 0, 0, '', '', '', '', '']); if (f === '丸ダクト板厚') { r.ita = true; r.fk = { moto: '', tei: null, kake: null, kaku: false }; } l.push(r); }
      j.v.forEach(function (v, i) { if (v != null) { r[JC[i]] = v; if (r.genDake && i < 2) delete r.genDake; if (i === 2 && r.fk) r.fk.moto = 'fuka'; } });
    });
    var o = [[], []];
    Object.keys(own).forEach(function (k) {
      var l = own[k], na = l[0].n, ran = ['z', 'h', 's'].filter(function (p) { return l.some(function (j) { return N(j[p]) !== N(l[0][p]); }); });
      l.forEach(function (j) {
        var s = ['', '', '', '', '']; ran.forEach(function (p, i) { s[i] = moji(j[p]) || '－'; });
        var v = j.v, r = [jkj(l[0]), '', '', '', '', moji(j.u)].concat(s, [v[0] || 0, v[1] || 0, 0, v[2] || 0, v[3] || 0, 0, '', na, [j.z, j.h, j.s].map(moji).filter(Boolean).join(' '), '', '']); r.jisha = true; o.push(r);
      });
    });
    if (o.length > 2) { book[JH] = {}; book[JH][JH] = o; }
  }
  // ひな形に、その会社の金額を重ねる
  function kasaneru(tabs, b, v) {
    var o = {}, l = toridasu(tabs), m = masuZen(tabs, b);
    l.forEach(function (t, i) {
      var g = o[t.tab] = o[t.tab] || []; if (g.length) g.push(['']); g.push([t.mei]);
      m[i].hd.forEach(function (h, q) { g.push(t.hd[q].slice(0, t.nk).concat(h)); });
      m[i].gyo.forEach(function (r) { g.push(r.t.concat(r.k.map(function (k) { return k && v[k] != null ? v[k] : ''; }))); });
    });
    return o;
  }

  var api = { HYO: HYO, kumu: kumu, hodoku: hodoku, yomuIta: yomuIta, toridasu: toridasu, kara: kara, masuZen: masuZen, kasaneru: kasaneru, oya: oya, JH: JH, bun: bun, bunT: bunT, bunSoroe: bunSoroe, SHURUI: SHURUI, jibunC: jibunC, jkj: jkj, TABNA: TABNA, TSUIKA: TSUIKA, secOf: secOf, jsec: jsec };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HajiiteHyo = api;
})(typeof window !== 'undefined' ? window : this);

;(window.HJ_HAN = window.HJ_HAN || {})['hyo.js'] = 'hk20270102-06t01021833';
