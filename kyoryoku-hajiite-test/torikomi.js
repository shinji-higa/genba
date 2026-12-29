/* ============================================================================
 * はじいて君（見積アプリ） — 単価の Excel を読み取る部品（協力会社用。2026-12-26 ユーザー「新規シート吐き出して、必要なセルだけコピペしてもらい、その新規シート読み込む形」「自由に足せるようにする」）
 * Copyright (c) 2026 エクスケアダクト. All rights reserved.
 * 社外秘。許可なく複製・改変・再配布・解析・他システムへの流用を禁じます。
 *
 * yomu(sheets)            … Excel のシート → 1行ずつの品物（「一覧」の形と「縦横」の形）
 * tsukuru(x)              … アプリの単価表の形 → 品名で引ける索引
 * ateru(ix, 品物, 答え, 今) … どの品物のどの金額かを決める。決められない物は、同じわけの物をまとめて「聞く」に出す。勝手に決めない
 * 決まり：空のマス・0・「－」は「変えない」。1つのマスが ほかの物と共通のとき（ＶＤとＭＤなど）は、書いてあった物だけの金額として別に持つ
 * ここに単価の数字を書かない。
 * ========================================================================== */
(function (root) {
  'use strict';
  var node = typeof module !== 'undefined' && module.exports, T = node ? require('./tanka.js') : root.HajiiteTanka, Hy = node ? require('./hyo.js') : root.HajiiteHyo, A = node ? require('./ate.js') : root.HajiiteAte;
  var N = T.norm, num = T.num, JH = Hy.JH, KIN = ['製作・材料 単価', '取付 単価', '原価（仕入れ）', '取付の原価'];
  var RAN = ['種類', '品名', '材質', '仕様・工法', 'サイズ・型番', '単位'].concat(KIN), TOBASU = /^(書き方|アプリの品名)/;
  function moji(v) { return String(v == null ? '' : v).trim(); }
  function kata(v) { return N(v).replace(/[()（）_・~〜\-]/g, ''); }
  function uniq(l) { return l.filter(function (v, i) { return l.indexOf(v) === i; }); }

  // 自社の品物の表を、単価を引く部品に知らせる（弊社用の画面では、この部品を読み込まない）
  T.TABLES[JH] = { koji: [[JH, JH]] }; T.JSEC = {};
  var SEC = [[/撤去/, '撤去工事'], [/角ダクト|角丸/, '角ダクト工事'], [/丸ダクト|スパイラル|継手/, 'スパイラルダクト工事'], [/フレキ/, 'フレキ工事'], [/制気口|器具|ガラリ/, '制気口工事'], [/ボックス|チャンバー|消音/, 'ボックス・チャンバー工事'], [/ダンパー/, 'ダンパー工事'], [/実管/, '実管ダクト工事'], [/キャンバス/, 'キャンバス継手工事'], [/フード/, 'フード工事'], [/点検口|測定口/, '点検口工事'], [/機器|ファン|送風機|換気扇/, '機器類工事'], [/金物|アングル/, '金物類工事']];
  function secOf(c) { var s = moji(c).normalize('NFKC'), h = SEC.filter(function (x) { return x[0].test(s); })[0]; return h ? h[1] : ''; }
  function jsec(j) { T.JSEC = {}; (j || []).forEach(function (x) { if (!x.r) { var s = secOf(x.c); if (s) T.JSEC[N(x.n)] = s; } }); }

  // ---------------- Excel を読む ----------------
  // 金額：{ v:数 } ／ {}＝変えない ／ { ng:わけ }
  function kingaku(v) {
    if (typeof v === 'number') return !isFinite(v) ? { ng: '数字ではない' } : v < 0 ? { ng: 'マイナスの金額' } : v === 0 ? {} : v < 1e9 ? { v: v } : { ng: '数字が大きすぎる' };
    var s = N(v); if (!s || /^[\-－ー―–—]+$/.test(s)) return {};
    if (/^#/.test(s)) return { ng: 'Excel の計算がまちがっている（' + s + '）' };
    s = s.replace(/^[@＠]/, '').replace(/^[¥\\￥]/, '').replace(/(円|\.-|-)$/, ''); if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
    if (/^\d+(\.\d+)?$/.test(s)) return kingaku(Number(s));
    return { ng: (/^-/.test(s) ? 'マイナスの金額（' : '数字ではない（') + moji(v).slice(0, 20) + '）' };
  }
  // 見出しの字 → 欄の番号。自分の表の見出しのままでも、分かる物は読む
  function ranOf(v) {
    v = moji(v).replace(/\s*\n\s*\\[A-Z]+\d?\s*$/, ''); var s = N(v).replace(/\(.*?\)/g, ''), k = N(v), m; if (!s || s.length > 14) return -1;   // 「形状（改行）\KJ」のような見出しは、初めの字だけ見る
    if (/取付.*原価|原価.*取付/.test(k)) return 9; if (/原価|仕入|仕切/.test(s)) return 8; if (/取付|施工|工賃/.test(s)) return 7;
    if (/^(製作|材料)(費|代)?・?(材料)?(費|代)?(単価|金額|売値)?$|^(単価|売値|売単価|見積単価|販売単価)$/.test(s)) return 6;
    if (/^(種類|分類|区分|カテゴリー?)$/.test(s)) return 0; if (/^(品名|名称|名前|品目|商品名|部材名?|形状)$/.test(s)) return 1; if (/^(材質|材料|素材)$/.test(s)) return 2;
    if (/^(W|幅|巾|横)(MM)?$/.test(s)) return 10; if (/^(H|高さ?|縦|丈)(MM)?$/.test(s)) return 11; if (/^(L|D|長さ|奥行き?)(MM)?$/.test(s)) return 12;
    if (/^(仕様|工法|仕様・工法|仕様工法)$/.test(s)) return 3; if (/^(サイズ|規格|寸法|口径|呼び?径|管径|直径|Φ|型番|型式|大きさ|サイズ・型番)$/.test(s)) return 4; if (/^単位$/.test(s)) return 5;
    if (/^(板厚|厚み|厚さ?)(MM|T)?$/.test(s)) return 13; if (/^(板厚基準|圧力?|使用圧力?)$/.test(s)) return 14; if ((m = s.match(/^(?:サイズ|寸法)[_\-]?([1-5])$/))) return 20 + Number(m[1]); return -1;
  }
  function kane(c) { return c.some(function (v) { return v >= 6 && v <= 9; }); }
  // 見出しが2段（上「見積単価｜原価」、下「製作｜取付」）なら、1つにまとめる。返り { c:欄の番号, hd:見出しの字, n:見出しの行の数 }
  function midashi(g, y) {
    var r = g[y] || [], q = g[y + 1] || [], c = r.map(ranOf), c1 = q.map(ranOf), hd = r.map(moji), ue = '', x; if (!kane(c) || q.some(kazuka) || c1.filter(function (k) { return k >= 6 && k <= 9; }).length < 2) return { c: c, hd: hd, n: 1 };
    for (x = 0; x < Math.max(r.length, q.length); x++) { var t = moji(q[x]), u = moji(r[x]); if (u) ue = u; if (!t || t === u) { if (c[x] == null) c[x] = -1; continue; } var k = c1[x], ge = ranOf(ue) === 8 || ranOf(ue) === 9; c[x] = k === 6 && ge ? 8 : k === 7 && ge ? 9 : k; hd[x] = (ge ? '原価の' : '') + t.split('\n')[0]; }
    return { c: c, hd: hd, n: 2 };
  }
  function aru(r) { return (r || []).some(function (v) { return moji(v); }); }
  function kazuka(v) { var k = kingaku(v); return k.v != null && k.v >= 1; }
  function yomu(sheets) {
    var out = [], ng = [];
    sheets.forEach(function (sh) {
      if (TOBASU.test(sh.na)) return; var g = sh.rows, y, y2, atta = false, tmp = sh.temp || function () { return false; }, nokotta = [], retsu = [];
      for (y = 0; y < g.length; y++) {
        var r = g[y] || [], md = midashi(g, y), c = md.c;
        if (moji(r[0]) && N(r[0]) === N('品名') && c.filter(function (v) { return v >= 0; }).length === 1 || N(r[0]) === N('品名') && c.indexOf(1) === 0 && !c.some(function (v) { return v >= 4; })) { y = tateyoko(sh, y, out, ng) - 1; atta = true; continue; }
        if (c.indexOf(1) >= 0 && kane(c)) {   // 一覧。左右に2つ以上並んでいれば、1つずつ読む
          var han = [], h0 = 0, na = 0; c.forEach(function (k, x) { if (k === 1 && na && kane(c.slice(h0, x))) { var e = x; while (e > h0 && !(c[e - 1] >= 6 && c[e - 1] <= 9)) e--; han.push([h0, e]); h0 = e; } if (k === 1) na = 1; }); han.push([h0, Infinity]);
          y2 = y; han.forEach(function (h) { y2 = Math.max(y2, ichiran(sh, y, md, out, tmp, h, retsu)); }); y = y2 - 1; atta = true; continue;
        }
        var m = masuka(g, y); if (m) { y = naka(sh, y, m.h, m.tate, m.yoko, m.ki, out, m) - 1; atta = true; continue; }
        if (r.filter(kazuka).length >= 2) nokotta.push(y + 1);
      }
      if (!atta && g.some(aru)) ng.push('シート「' + sh.na + '」は、見出しの行（品名・単価 など）が見つからないので読んでいません');
      else if (nokotta.length) ng.push('シート「' + sh.na + '」の ' + nokotta.slice(0, 5).join('・') + (nokotta.length > 5 ? ' など' : '') + ' 行目は、何の表か分からないので読んでいません（' + nokotta.length + ' 行）');
      if (retsu.length) ng.push('シート「' + sh.na + '」の列 ' + uniq(retsu).map(function (t) { return '「' + t + '」'; }).join('') + ' は、何の数字か分からないので読んでいません');
    });
    out.forEach(function (e, i) { e.i = i; }); return { l: out, ng: ng };
  }
  // 自分の表のままの縦横（上に題、角に「H＼W」「口径」「板厚」など、横に大きさか品名か工法）
  function masuka(g, y) {
    var r = g[y] || [], c0 = N(r[0]), yo = r.slice(1).map(moji).filter(Boolean), t = '', i, m; if (!c0 || c0.length > 12 || yo.length < 2 || r.slice(1).some(function (v) { return moji(v).length > 20; })) return null;
    var cor = c0.split(/[＼\\\/]/), OK = /^(W|H|幅|巾|高さ?|縦|横|口径|呼び?径|管径|直径|径|Φ|サイズ|寸法|板厚|厚み?|T)(\(.*\))?(MM)?$/; if (!cor.every(function (x) { return OK.test(x); })) return null;
    if (yo.some(function (v) { return /^(M|㎡|M2|個|台|本|枚|ヶ|ケ|組|式|KG)$/.test(N(v)); }) || /^(W|H|幅|巾|高さ?|縦|横)$/.test(c0) && !yo.every(function (v) { return /\d/.test(v); })) return null;   // 品名が「Ｈ」の制気口などの、ふつうの行（2026-12-26）
    var sj = yo.every(function (v) { return /^[ΦW H]?\d+(\.\d+)?(Φ|A|MM|T)?$/.test(N(v)); }); if (cor.length < 2 && sj && !/板厚|厚|径|Φ|サイズ/.test(c0)) return null;
    for (i = y + 1; i < g.length && i <= y + 3 && !(moji((g[i] || [])[0]) && g[i].slice(1).some(kazuka)); i++); if (!g[i] || i > y + 3) return null;
    for (i = y - 1; i >= 0 && i >= y - 3; i--) if (aru(g[i])) { var d = uniq(g[i].map(moji).filter(Boolean)); if (d.length <= 3 && !d.some(kazuka)) t = d.join(' '); break; }
    var tan = {}, k = (g[y + 1] || []); if (!moji(k[0])) k.forEach(function (v, x) { var u = moji(v).replace(/^[(（]|[)）]$/g, ''); if (/^(m|ｍ|M|㎡|m2|個|台|本|枚|ヶ|ケ|組|式)$/.test(u)) tan[x] = u; });
    m = t.match(/(㎡|m2|ｍ|m|個|台)\s*(当た?り|あたり)?\s*(の)?単価/i); var u = m ? m[1] : '', nt = N(t), ki = /取付|施工|工賃/.test(nt) ? (/原価|仕入/.test(nt) ? 3 : 1) : /原価|仕入|仕切/.test(nt) ? 2 : -1;
    var na = t.replace(/[(（][^()（）]*(単価|税)[^()（）]*[)）]/g, '').replace(/(単価|価格|料金)(一覧)?表?|一覧表?|取付|施工|仕入れ?|原価|の?部$/g, '').trim(), koho = yo.every(function (v) { return /共板|アングル|スライド|低圧|高圧|排煙|厨房/.test(v); }), zai = yo.every(function (v) { return zaiOf(v); });
    return { h: { na: na, zs: '', sh: sj || koho || zai ? '' : t, u: u }, tate: cor[0], yoko: sj ? cor[1] || 'サイズ' : koho ? '工法' : zai ? '材質' : '品名', ki: ki, tan: tan, dai: t || sj || koho || zai ? t : '（題の無い表）', nama: 1 };
  }
  function ichiran(sh, y0, md, out, temp, han, retsu) {   // han：読む列の範囲
    var g = sh.rows, col, y, ue = null, naka = function (x) { return x >= han[0] && x < han[1]; }, kimeru = function (c) { col = {}; c.forEach(function (k, x) { if (k >= 0 && naka(x) && col[k] == null) col[k] = x; }); }; var c = md.c, c0 = c, dame = {}, tk = 0, hd = md.hd, y1 = y0 + md.n, z; kimeru(c);
    for (z = Math.max(0, y0 - 3); z < y0; z++) if (/撤去/.test((g[z] || []).join('')) && !(g[z] || []).some(kazuka)) tk = 1; if (/撤去/.test(sh.na)) tk = 2;   // 撤去の表か：シートの名前・表の題・分類の行で分かる
    for (y = y1; y < g.length; y++) {
      var r = g[y] || [], t = function (k) { return col[k] == null ? '' : moji(r[col[k]]); }; if (N(r[0]) === N('品名') && ranOf(r[1]) < 0 || y > y1 && masuka(g, y)) break;
      r.forEach(function (v, x) { if (naka(x) && c0[x] < 0 && kazuka(v) && t(1)) dame[x] = (dame[x] || 0) + 1; });
      if (r.map(ranOf).filter(function (k) { return k >= 0; }).length > 3) { md = midashi(g, y); c0 = c = md.c; hd = md.hd; kimeru(c); ue = null; y0 = y; y += md.n - 1; y1 = y + 1; continue; }   // 途中にもう一度 見出しがある
      var at = t(13), s5 = [21, 22, 23, 24, 25].map(t).filter(Boolean), s5z = s5.filter(function (v) { return zaiOf(v); }); s5 = s5.filter(function (v) { return !zaiOf(v); }); if (at && /^\d(\.\d+)?$/.test(at)) at = Number(at) && Number(at) <= 3.2 ? at + 't' : '';
      if (s5.length) s5 = [s5.join(s5.some(function (v) { return /[^\d.]/.test(v); }) ? ' ' : '×')];
      var e = { b: sh.na, y: y + 1, c: t(0), na: t(1), zs: t(2) || s5z[0] || '', sh: [t(3), t(14), at].filter(Boolean).join(' '), sz: [t(4)].concat(t(10) || t(11) ? [[t(10), t(11), t(12)].filter(Boolean).join('×')] : []).concat(s5).filter(Boolean).join(' '), u: t(5), kin: [6, 7, 8, 9].map(function (k) { return col[k] == null ? {} : kingaku(r[col[k]]); }), moto: [6, 7, 8, 9].map(function (k) { return t(k); }) };
      if (!e.kin.some(function (k) { return k.v != null || k.ng; })) { if (e.na) ue = e; z = uniq(r.map(moji).filter(Boolean)); if (z.length === 1 && tk < 2) { if (/撤去/.test(z[0])) tk = 1; else if (/^[【［\[■●◆○◎〇＜<]/.test(z[0])) tk = 0; } continue; }   // 金額が無い行（見出しだけの行など）は「変えない」
      if (tk) e.tk = 1; if (col[4] != null && temp(y, col[4])) e.hi = 1;
      if (!e.na) { e.ue = ue; } else ue = e;
      out.push(e);
    }
    Object.keys(dame).forEach(function (x) { var t = moji(hd[x]).split('\n')[0]; if (dame[x] > 1 && !/^(NO\.?|番号|項番|数量|備考|摘要|合計|小計|計|行|列)$/.test(N(t))) retsu.push(t || String.fromCharCode(65 + Number(x) % 26) + '列（見出しが空）'); });
    return y;
  }
  // 「品名・材質・仕様・単位・入れる金額」の行 → 縦と横の見出し → 金額
  function tateyoko(sh, y0, out, ng) {
    var g = sh.rows, h = { na: '', zs: '', sh: '', u: '', k: '' }, y, KEY = [['品名', 'na'], ['材質', 'zs'], ['仕様・工法', 'sh'], ['仕様', 'sh'], ['工法', 'sh'], ['単位', 'u'], ['入れる金額', 'k']];
    for (y = y0; y < g.length; y++) {
      var r0 = g[y] || []; if (!r0.some(function (v) { return moji(v); })) continue; var k = KEY.filter(function (p) { return N(p[0]) === N(r0[0]); })[0]; if (!k) break;
      if (y > y0 && k[1] === 'na') return y; h[k[1]] = moji(r0[1]);
    }
    var hd = g[y] || [], cor = N(hd[0]).split(/[＼\\\/]/), tate = cor[0] || '', yoko = cor[1] || '', kn = N(h.k), ki = /取付/.test(kn) ? (/原価|仕入/.test(kn) ? 3 : 1) : /原価|仕入/.test(kn) ? 2 : /製作|材料|売値|単価/.test(kn) ? 0 : -1;
    return naka(sh, y, h, tate, yoko, ki, out, { tan: {} });
  }
  function naka(sh, y, h, tate, yoko, ki, out, q) {
    var g = sh.rows, hd = g[y] || [];
    for (y = y + 1; y < g.length; y++) {
      var r = g[y] || []; if (N(r[0]) === N('品名')) break; if (!aru(r)) { if (q.nama) break; continue; } if (q.nama && masuka(g, y)) break; var a = moji(r[0]); if (q.nama && !a) continue;
      for (var x = 1; x < Math.max(r.length, hd.length); x++) {
        var b = moji(hd[x]), v = kingaku(r[x]); if (v.v == null && !v.ng) continue;
        var e = { b: sh.na, y: y + 1, x: x, c: '', na: h.na, zs: h.zs, sh: h.sh, sz: '', u: q.tan[x] || h.u, kin: [{}, {}, {}, {}], moto: ['', '', '', ''] }, sz = [];
        [[a, tate, 0], [b, yoko, 1]].forEach(function (p) { if (/材質/.test(p[1])) e.zs = p[0]; else if (/品名|種類/.test(p[1])) e.na = p[0]; else if (/仕様|工法/.test(p[1])) e.sh = [e.sh, p[0]].filter(Boolean).join(' '); else if (/板厚/.test(p[1])) e.sh = [e.sh, p[0].replace(/t$/i, '') + 't'].filter(Boolean).join(' '); else sz.push(p[0]); });
        if (sz.length === 2 && /^(高さ|H|縦)/.test(tate)) sz.reverse(); e.sz = sz.filter(Boolean).join('×');
        if (!a || !b) e.dame = '縦か横の見出しが空'; if (ki < 0) { if (q.nama) e.nani = q.dai; else e.dame = '「入れる金額」が空か、読めない'; } if (q.nama && !e.na) e.dame = '何の表か（品名）が書いていない'; e.kin[Math.max(ki, 0)] = v; e.moto[Math.max(ki, 0)] = moji(r[x]); out.push(e);
      }
    }
    return y;
  }

  // ---------------- アプリの単価表の索引 ----------------
  var ZAI = [['亜鉛鉄板', /^(亜鉛(引|めっき|メッキ)?(鉄板|鋼板)?|溶融亜鉛(めっき|メッキ)鋼板|SGCC|トタン)$/], ['ガルバ', /^(ガルバ(リウム)?(鋼板)?)$/], ['ダイマ', /^(スーパー)?ダイマ$/], ['ステンレス', /^(ステン(レス)?(鋼板|製)?|SUS(304|316L?|430)?(製)?)$/], ['塩ビ被覆', /^塩ビ(被覆)?(鋼板|鉄板)?$/], ['鋼板', /^(SS(400)?|鋼板製?|鉄板?|鉄製|スチール製?|普通鋼板)$/], ['アルミ', /^アルミ(製|ニウム)?$/]];
  function zaiOf(v) { var s = N(v).replace(/[()]/g, '').replace(/\d+(\.\d+)?T/g, ''); if (!s) return ''; var h = ZAI.filter(function (z) { return z[1].test(s); })[0]; return h ? h[0] : null; }
  function tani(v) { var n = N(v); return /^(個|台|ケ|ヶ|コ|カ所|ヶ所|ケ所|箇所|か所|基)$/.test(n) ? '台' : /^(平米|M2|㎡)$/.test(n) ? 'M2' : /^(メートル|M)$/.test(n) ? 'M' : n; }
  function rk(r) { return r.slice(0, 11).map(N).join('|'); }
  function tsukuru(x) {
    var K = [''], ban = function (tabs, b) { var v = {}; Hy.masuZen(tabs, b).forEach(function (h) { h.gyo.forEach(function (g) { g.k.forEach(function (k) { if (k) { v[k] = K.length; K.push(k); } }); }); }); return Hy.kasaneru(tabs, b, v); };
    var book = Hy.hodoku(ban(x.tanka, 't'), ban(x.genka, 'g')).book, ix = { K: K, koji: {}, sei: {}, kata: {}, share: [{}, {}, {}, {}], na: [] };
    Object.keys(T.TABLES).forEach(function (t) { ['koji', 'sei'].forEach(function (u) { (T.TABLES[t][u] || []).forEach(function (fs) {
      ((book[fs[0]] || {})[fs[1]] || []).forEach(function (r) {
        if (!r.length) return; var kj = String(r[0]), m = N(kj).match(/^(.*?)(25T|50T)?$/), maru = /_丸$/.test(m[1]), s5 = N(r[10]), s = [];
        for (var i = 6; i < 11; i++) if (N(r[i]) && !/^[WLHΦ]$/.test(N(r[i])) && !(i === 10 && s5 === N('アルミ'))) s.push([i, N(r[i])]);
        var o = { t: t, use: u, f: fs[0], sh: fs[1], r: r, kj: m[1].replace(/_丸$/, ''), na: kj.replace(/_丸$/, '').replace(/(25|50)t$/i, ''), uchi: m[2] ? parseInt(m[2], 10) : 0, maru: maru, zs: s5 === N('アルミ') ? 'アルミ' : N(r[2]) ? Hy.oya(r[2])[0] : '', ik: String(r[1] || ''), kh: String(r[3] || ''), inn: num(r[4]), ita: !!r.ita, haba: /^W[×+]H$/.test(N(r[6])) ? N(r[6]) : '', s: s, u: tani(r[5]), u0: String(r[5]), ids: [r[11] || 0, r[12] || 0, r[14] || 0, r[15] || 0] };
        o.wj = s.map(function (q) { return q[1]; }).join('×'); o.key = fs.join('|') + '|' + rk(r); o.ids.forEach(function (id, k) { if (id && !(u === 'sei' && k > 1)) (ix.share[k][id] = ix.share[k][id] || []).push(o); });
        (ix[u][o.kj] = ix[u][o.kj] || []).push(o); if (!ix.kata[kata(o.kj)]) { ix.kata[kata(o.kj)] = o.kj; }
        if (u === 'koji' && !ix.na.some(function (n) { return n.kj === o.kj; })) ix.na.push({ kj: o.kj, na: o.na, t: t, u: o.u0 });
      });
    }); }); });
    return ix;
  }
  // 会社によってちがう呼び名（同じ物と分かっている物だけ）
  var YOBI = { '直管': ['スパイラル直管', 'スパイラルダクト', 'スパイラル', '丸ダクト', '丸ダクト直管', '丸直管', 'スパイラルダクト直管'], '90°エルボ': ['90エルボ', 'エルボ90', 'エルボ90°', '90度エルボ', 'エルボ90度'], '45°エルボ': ['45エルボ', 'エルボ45', 'エルボ45°', '45度エルボ', 'エルボ45度'], '片落管': ['R管', 'レジューサ', 'レジューサー', 'レデューサー', '片落ち管'], 'Tカラー': ['カラー'], '6面ボックス': ['六面ボックス'], '5面ボックス': ['五面ボックス'], 'VD': ['風量調整ダンパー', 'ボリュームダンパー'], 'FD': ['防火ダンパー'], 'SFD': ['防煙防火ダンパー', '防火防煙ダンパー'], 'CD': ['チャッキダンパー', '逆流防止ダンパー', 'チャッキーダンパー'], 'MD': ['モーターダンパー'], 'VC': ['ベントキャップ', 'ベンドキャップ'], '制気口ボックス': ['制気ボックス'], '保温フレキ': ['保温付フレキ', '保温フレキシブルダクト'], 'アルミフレキ': ['アルミフレキダクト', 'アルミフレキシブルダクト'], 'アルミ二重フレキ': ['アルミ2重フレキ', '二重フレキ'], '一般': ['キャンバス', 'キャンバス継手', 'キャンバス一般', 'たわみ継手'] }, YB = {};
  Object.keys(YOBI).forEach(function (k) { YOBI[k].forEach(function (n) { YB[kata(n)] = N(k); }); });
  var KEZURU = /亜鉛(引|めっき|メッキ)?(鉄板|鋼板)|亜鉛|ガルバ(リウム)?(鋼板)?|ステンレス(鋼板|製)?|SUS(304|430)?|塩ビ(被覆)?(鋼板|鉄板)?|スーパーダイマ|ダイマ|鋼板製?|低圧|高圧|排煙用?|厨房排気用?|共板(フランジ)?(工法)?|アングル(フランジ)?(工法)?|スライドオン|(内貼|内張)り?付?き?|(25|50)(T|MM)|\d(\.\d+)?T|(Φ|φ)\d+|\d+(Φ|φ)|\d+[×X]\d+([×X]\d+)?|[()]|^ダンパー(?=.)/g;
  function kjOf(ix, na) {
    var k = kata(na), h = ix.kata[k] || YB[k] && ix.kata[kata(YB[k])]; if (h) return h; var m = N(na).match(/^(.+?)\((.+?)\)(.*)$/); if (m) { var p1 = kjOf(ix, m[1] + m[3]), p2 = kjOf(ix, m[2]); if (p1 && p1 === p2) return p1; } var c = kata(N(na).replace(KEZURU, '')); h = c && c !== k ? ix.kata[c] || YB[c] && ix.kata[kata(YB[c])] : ''; if (h) return h;
    c = (c || k).replace(/^[丸角]|[丸角]$/, ''); h = c && (ix.kata[c] || YB[c] && ix.kata[kata(YB[c])]); return h && (ix.koji[h] || []).some(function (o) { return o.maru; }) ? h : '';   // 「ＶＤ_丸」「丸型VD」。丸と角の両方がある物（ダンパー）だけ
  }
  // 品名・材質・仕様・サイズの字から、分かる物を取り出す
  function kaibun(e, kj) {
    var o = {}, na = kata(e.na) === kata(kj) || YB[kata(e.na)] ? '' : N(e.na), sz = moji(e.sz).normalize('NFKC').toUpperCase().replace(/\s+/g, ' '), all = [na, N(e.sh), sz, N(e.zs)].join(' '), m;
    m = all.match(/(?:^|[^\d.])(\d(?:\.\d+)?)T(?![A-Z0-9])/); if (m && Number(m[1]) <= 3.2) o.inn = Number(m[1]);
    if (o.inn == null && /板厚/.test(all) && (m = all.match(/板厚(\d(?:\.\d+)?)/))) o.inn = Number(m[1]);
    m = all.match(/(25|50)(T|MM)/); o.uchi = m ? Number(m[1]) : /内貼|内張|グラスウール/.test(all) ? null : 0; if (/内貼(り)?(なし|無)/.test(all)) o.uchi = 0;
    o.ik = /高圧/.test(all) ? '高圧' : /低圧/.test(all) ? '低圧' : ''; o.siyo = T.maruSiyo(all); o.kh = /共板/.test(all) ? '共板' : /SUSFG/.test(all) ? 'SUSFG' : /亜鉛FG/.test(all) ? '亜鉛FG' : /アングル|スライドオン|FG|フランジ/.test(all) ? 'FG*' : '';
    o.zs = zaiOf(e.zs); if (!e.zs) { m = [na, N(e.sh)].join(' ').match(/亜鉛(鉄板|鋼板)?|ガルバ|ステンレス|SUS|塩ビ|ダイマ|アルミ|鋼板/); o.zs = m ? zaiOf(m[0]) : ''; }
    var st = sz || na.replace(/^.*?(?=(Φ|#)?\d+(Φ|[×X]|番|$))/, function (a) { return a === na ? '' : ''; }); if (!sz && !/\d+[×X]\d+|\d{2,}Φ|Φ\d{2,}|#\d/.test(na)) st = '';
    st = st.replace(/(板厚)?\d(\.\d+)?T(?![A-Z0-9])/, function (a) { return parseFloat(a.replace('板厚', '')) <= 3.2 ? '' : a; }).replace(/(25|50)T/, '').trim(); o.st = st;
    if (/^(45|90)°?エルボ$/.test(N(kj))) st = st.replace(/^(Φ?\d{2,}Φ?)\s*[×X*\s]\s*1$/, '$1'); o.st = st;   // 丸のエルボの「100×1」：1 は Ｒ の欄。径だけで見る（2026-12-27 ユーザー決定）。1 のほかの数字は聞く
    var s2 = st.replace(/(\d+)角/g, '$1×$1').replace(/^#|番手?$|^NO\.?/g, ''); o.whole = s2.replace(/\s/g, '').replace(/[*X]/g, '×').replace(/[ΦW]|MM/g, ''); o.tok = s2.split(/[\s　,、×X*\-=/ΦL]+/).filter(Boolean); o.nums = (s2.match(/\d+(?:\.\d+)?/g) || []).map(Number);
    return o;
  }
  // サイズが合うか。2＝同じ、1＝範囲の中
  function aruS(o, d, swap) {
    if (!o.s.length) return 0; var w = o.s.map(function (x) { return x[1]; }); if (w.join('×') === d.whole || w.length === 1 && w[0] === N(d.st)) return 2;
    var ns = d.nums.slice(), han = false; if (swap) ns.reverse();
    var ok = w.every(function (v) { if (/^\d+(\.\d+)?$/.test(v)) return ns.shift() === Number(v); var m = v.match(/^(\d+)[~～〜](\d+)$/); if (m) { han = true; var n = ns.shift(); return n >= Number(m[1]) && n <= Number(m[2]); } var h = d.tok.indexOf(v) >= 0; if (h && /\d/.test(v)) (v.match(/\d+(?:\.\d+)?/g) || []).forEach(function () { ns.shift(); }); return h; });
    return ok && !ns.length ? han ? 1 : 2 : 0;
  }
  var HYOJI = { zs: '材質', kh: '工法', ik: '圧（低圧・高圧）', inn: '板厚', siyo: '仕様（板厚が決まる）', t: 'どの表の物か', u: '単位', uchi: '内貼', sz: 'サイズ' }, KHN = { FG: 'アングル（FG）', '亜鉛FG': 'アングル（亜鉛FG）', SUSFG: 'アングル（SUSFG）' };
  function yobu(a, v) { return a === 'kh' ? KHN[v] || v : a === 'inn' ? v + 't' : a === 'uchi' ? (v ? v + 't' : 'なし') : String(v); }

  /* 1つの品物が、アプリの表のどの行かを決める。返り：{ kj, M:[行], shin:新しい大きさ, g } ／ { kiku:{ id, na, wake, opts, … } } ／ { own:true } */
  function kimeru(ix, e, ans) {
    var kj = ans['na|' + kata(e.na)]; if (kj === JH) return { own: true }; if (kj === 'x') return { iranai: true }; kj = kj || kjOf(ix, e.na); if (!kj) return { own: true, shiranai: true };
    var tek = !!e.tk || /撤去/.test(e.na + e.c), l = (ix.koji[kj] || ix.sei[kj] || []), l1 = l.filter(function (o) { return (o.t === '撤去工事') === tek; }); if (l1.length) l = l1; else if (tek) return { own: true, tek: true }; l1 = l.filter(function (o) { return o.t !== '器具類取付'; }); if (l1.length) l = l1; if (/取付/.test(e.b + e.c) && e.kin[0].v == null) { l1 = (ix.koji[kj] || []).filter(function (o) { return /取付/.test(o.t); }); if (l1.length) l = l1; }   // 取付の表（「器具類取付工事」のシートなど）
    var na = l[0].na, d = kaibun(e, kj), shr = moji(e.sh).replace(/\s*(板厚)?\d(\.\d+)?t(?![a-z0-9])/ig, ''), R = { kj: kj, na: na };
    function kiku(a, opts, wake, raw, o) { return { kiku: Object.assign({ id: [a, kj, raw || ''].join('|'), a: a, na: na, wake: wake, opts: opts.map(function (v) { return [v, yobu(a, v)]; }).concat(o && o.zen === false ? [] : opts.length > 1 ? [['*', 'どれも同じ金額にする']] : []), jisha: true }, o) }; }
    function kotae(a, raw) { var v = ans[[a, kj, raw || ''].join('|')]; return v === undefined ? null : v; }
    function hitotsu(m) { return [0, 1, 2, 3].every(function (k) { return e.kin[k].v == null || uniq(m.map(function (o) { return o.ids[k]; })).length === 1; }); }
    // 1つの欄で絞る。want が空なら聞く
    function shiboru(a, m, get, want, raw) {
      var v = uniq(m.map(get)).filter(function (x) { return x !== '' && x != null; }); if (!v.length || want === '' && (v.length < 2 || hitotsu(m))) return m;
      if (want !== '' && want != null) { var h = m.filter(function (o) { return want === 'FG*' ? /FG/.test(get(o)) : get(o) === want; }); if (h.length) { if (want !== 'FG*' || uniq(h.map(get)).length < 2 || hitotsu(h)) return h; m = h; v = uniq(h.map(get)); raw = 'アングル'; } }
      if (want === '') raw = ''; var k = kotae(a, raw); if (k === '*') return m; if (k === JH || k === 'x') return { yame: k };
      if (k != null) { h = m.filter(function (o) { return String(get(o)) === String(k); }); return h.length ? h : { tarinai: 1 }; }
      if (a === 'inn') v.sort(function (p, q) { return p - q; }); return kiku(a, v, raw && raw !== 'アングル' ? HYOJI[a] + '「' + raw + '」が、アプリの表に無い' : raw ? 'アングルのフランジの種類が書いていない' : HYOJI[a] + 'が書いていない', raw);
    }
    var ts = uniq(l.map(function (o) { return o.t; })), m = l, x;
    if (ts.length > 1) { m = shiboru('t', m, function (o) { return o.t; }, '', ''); if (!Array.isArray(m)) return m.kiku ? m : { own: m.yame === JH, iranai: m.yame === 'x' }; }
    // 単位
    var u = tani(e.u), us = uniq(m.map(function (o) { return o.u; }));
    if (!u) { if (kotae('u', '') !== us[0]) { if (kotae('u', '') === JH) return { own: true }; if (kotae('u', '') === 'x') return { iranai: true }; x = kiku('u', [us[0]], '単位が書いていない', '', { zen: false }); x.kiku.opts = [[us[0], m[0].u0 + ' の単価として入れる']]; return x; } }
    else if (us.indexOf(u) < 0) { var ku = kotae('u', u); if (ku === JH) return { own: true }; if (ku === 'x') return { iranai: true }; if (ku !== 'sono') { x = kiku('u', [], '単位が「' + moji(e.u) + '」。アプリの表は ' + m[0].u0 + ' の単価', u); x.kiku.opts = [['sono', m[0].u0 + ' の単価として、このまま入れる']]; return x; } } else m = m.filter(function (o) { return o.u === u; });
    // 内貼・丸ダンパー
    m = shiboru('uchi', m, function (o) { return o.uchi; }, d.uchi == null ? '' : d.uchi, d.uchi ? d.uchi + 't' : ''); if (!Array.isArray(m)) return owari(m);
    if (m.some(function (o) { return o.maru; }) && m.some(function (o) { return !o.maru; })) m = m.filter(function (o) { return o.maru === (d.nums.length === 1); });
    if (!m.length) return kiku('sz', [], 'サイズが読めない', moji(e.sz));
    // サイズ
    var haba = m.filter(function (o) { return o.haba; }), st = m.filter(function (o) { return o.s.length && !o.haba; }), moto = m, daku = m[0].t === 'ダンパー類';
    var hm = N(e.sz).match(/^(?:W([×X+])H)?[=:]?([\d.]+)(㎡|M2|M)?(以下)?$/), hb = hm && (hm[1] || hm[4]) ? haba.filter(function (o) { return o.haba === ((hm[1] ? hm[1] === '+' : hm[3] === 'M') ? 'W+H' : 'W×H') && num(o.r[7]) === Number(hm[2]); }) : [];   // 「0.3㎡以下」「W+H=1m以下」と書いてある表
    if (hb.length) { m = hb; R.haba = true; }
    else if (haba.length && haba.length === m.length || haba.length && d.nums.length > 1) {
      if (d.nums.length < 2 && !(d.nums.length === 1 && /Φ/.test(d.st))) return sz('幅と高さが書いていない'); var ar = d.nums.length > 1 ? d.nums[0] * d.nums[1] / 1e6 : Math.PI / 4 * d.nums[0] * d.nums[0] / 1e6;
      var b = haba.filter(function (o) { return o.haba === 'W×H' && num(o.r[7]) >= ar - 1e-9; }).sort(function (p, q) { return num(p.r[7]) - num(q.r[7]); }); if (!b.length) return sz('表の大きさの範囲より大きい'); m = [b[0]]; R.haba = true;
    } else if (st.length) {
      if (!d.st && !(m.length > st.length)) { return m.length === 1 || hitotsu(m) ? fin(m) : sz('サイズが書いていない'); }
      if (d.st) {
        var f = st.filter(function (o) { return o.wj === d.whole; }); if (!f.length) f = st.filter(function (o) { return aruS(o, d) === 2; }); if (!f.length && daku) f = st.filter(function (o) { return aruS(o, d, true) === 2; }); if (!f.length) { f = st.filter(function (o) { return aruS(o, d) === 1; }); if (f.length) R.shin = d.nums; }
        if (f.length) m = f; else {
          var n1 = st.filter(function (o) { return o.s.length === d.nums.length && o.s.every(function (v) { return /^\d+(\.\d+)?([~～〜]\d+)?$/.test(v[1]); }); }); if (!n1.length || !d.nums.length || d.whole.replace(/[\d.×\s]/g, '')) return sz('サイズ「' + moji(e.sz) + '」のような書き方が、アプリの表に無い');
          R.shin = d.nums; R.hajimete = true; m = n1;   // 表に無い大きさ
        }
      } else m = m.filter(function (o) { return !o.s.length; });
    } else if (d.nums.length) {
      var it = m.some(function (o) { return o.inn != null; }); if (it && d.inn == null && d.nums.length === 1 && d.nums[0] <= 3.2) d.inn = d.nums[0];
      else if (kotae('sz', '分けない') === JH) return { own: true }; else if (kotae('sz', '分けない') === 'x') return { iranai: true };
      else if (kotae('sz', '分けない') !== 'sono') { x = kiku('sz', [], 'アプリの表では、大きさで金額を分けない品名（' + m[0].u0 + 'の単価' + (it ? '。板厚で分ける' : '') + '）', '分けない'); x.kiku.opts = [['sono', '大きさは見ないで入れる']]; x.kiku.susume = JH; return x; }
    }
    // 材質・工法・圧・板厚
    var zv = uniq(m.map(function (o) { return o.zs; })), zw = d.zs; if (zw === '亜鉛鉄板' && zv.indexOf('鋼板') >= 0 && (d.inn === 1.6 || zv.indexOf('亜鉛鉄板') < 0)) zw = '鋼板'; if (zw === '鋼板' && zv.indexOf('鋼板') < 0 && zv.indexOf('亜鉛鉄板') >= 0) zw = null;
    m = shiboru('zs', m, function (o) { return o.zs; }, zw === null ? null : zw, moji(e.zs)); if (!Array.isArray(m)) return owari(m);
    m = shiboru('kh', m, function (o) { return o.kh; }, d.kh, shr); if (!Array.isArray(m)) return owari(m);
    m = shiboru('ik', m, function (o) { return o.ik; }, d.ik, shr); if (!Array.isArray(m)) return owari(m);
    if (m[0].ita && d.inn == null) {
      var koa = d.ik === '高圧' ? '高圧' : '', si = d.siyo || kotae('siyo', koa); if (si === JH) return { own: true }; if (si === 'x') return { iranai: true };
      if (!si) { x = kiku('siyo', [], koa ? '高圧の板厚が書いていない（アプリの表は板厚ごとの単価）' : '板厚も仕様（低圧・排煙・厨房排気）も書いていない', koa); x.kiku.opts = T.MARU_SIYO.map(function (s) { return [s, s + 'の板厚にする（太さごとに自動）']; }).concat([['*', 'どの板厚も同じ金額にする']]); return x; }
      if (si !== '*') d.inn = T.maruAtsu(R.na, si, Math.max.apply(null, d.nums));
    }
    m = shiboru('inn', m, function (o) { return o.inn; }, d.inn == null ? '' : d.inn, d.inn == null ? '' : d.inn + 't'); if (!Array.isArray(m)) return owari(m);
    return fin(m);
    function sz(w) { var k = kotae('sz', w.replace(/\d+(\.\d+)?/g, '#')); return k === JH ? { own: true } : k === 'x' ? { iranai: true } : kiku('sz', [], w, w.replace(/\d+(\.\d+)?/g, '#')); }
    function owari(z) { return z.kiku ? z : z.yame === 'x' ? { iranai: true } : z.yame ? { own: true } : kotae('sz', '組み合わせ') === 'x' ? { iranai: true } : kotae('sz', '組み合わせ') === JH ? { own: true } : kiku('sz', [], '選んだ組み合わせが、アプリの表に無い', '組み合わせ'); }
    function fin(m) {
      if (R.shin) {   // 新しい大きさ（か、太さの範囲の中の1つの大きさ）：いちばん近い行の写しに、その大きさを入れる
        var g = {}; m.forEach(function (o) { var k = [o.f, o.sh, o.zs, o.kh, o.ik, o.inn, o.maru].join('|'), p = o.s.reduce(function (a, v, i) { return a + Math.abs((parseFloat(v[1]) || 0) - R.shin[i]); }, 0); if (!g[k] || p < g[k].p) g[k] = { o: o, p: p }; });
        m = Object.keys(g).map(function (k) { var o = g[k].o, r = o.r.slice(0, 11); o.s.forEach(function (v, i) { r[v[0]] = R.shin[i]; }); return Object.assign({}, o, { r: r, ids: [0, 0, 0, 0], moto: o, key: o.f + '|' + o.sh + '|' + rk(r) }); });
      }
      R.M = m; return R;
    }
  }
  // ダンパー・器具の取付は、別の表（大きさの範囲）にある
  function toriHyo(ix, e, o) {
    var d = kaibun(e, o.kj), tn = o.t === 'ダンパー類' ? A.TORI_DAMPER[o.kj] || (/^(HFD|SED)$/.test(o.kj) ? 'FD･FVD･SFD' : '') : o.kj === 'CL' ? 'ブリーズカームライン' : A.toriKigu(o.na), l = tn ? (ix.koji[N(tn)] || []).filter(function (x) { return x.t === (o.t === 'ダンパー類' ? 'ダンパー取付' : '器具類取付'); }) : []; if (!l.length) return null;
    var h = l.filter(function (x) { return x.haba === 'W×H'; }), a; if (h.length) { a = d.nums.length > 1 ? d.nums[0] * d.nums[1] / 1e6 : Math.PI / 4 * d.nums[0] * d.nums[0] / 1e6; return h.filter(function (x) { return num(x.r[7]) >= a - 1e-9; }).sort(function (p, q) { return num(p.r[7]) - num(q.r[7]); })[0] || null; }
    var f = l.filter(function (x) { return aruS(x, d) === 2; }); return f[0] || (l.length === 1 && !l[0].s.length ? l[0] : null);
  }
  function jkey(j) { return j.r ? 'r|' + j.r[0] + '|' + j.r[1] + '|' + j.r.slice(2).map(N).join('|') : 'o|' + [j.n, j.z, j.h, j.s, tani(j.u)].map(N).join('|'); }

  /* 全部の品物を当てる。ima＝{ v, j }（今の単価）。
     返り：{ v, j（入れたあとの全部）, kazu:{ shin, kawaru, onaji }, kiku:[まとめた質問], shiranai:[知らない品名], nokori:[まだ入らない品物], iranai:数 } */
  function ateru(ix, l, ans, ima) {
    var kk = {}, kj = [], sr = {}, so = [], nokori = [], iranai = 0, kaku = {}, ju = [], v = Object.assign({}, ima.v), jm = {}, jo = [];
    (ima.j || []).forEach(function (j) { var c = JSON.parse(JSON.stringify(j)); jm[jkey(c)] = c; jo.push(jkey(c)); });
    function toi(k, e) { if (!kk[k.id]) { kk[k.id] = Object.assign({ l: [] }, k); kj.push(k.id); } kk[k.id].l.push(e); }
    function tomeru(k, e, st) { toi(k, e); nokori.push({ e: e, wake: k.wake }); st.tome = true; }
    var sm = [];
    l.forEach(function (e0) {
      var e = e0, st = { e: e0, w: [] };
      if (ans['e|' + e0.i] === 'x') { iranai++; return; }
      if (e.kin.some(function (k) { return k.ng; })) { var na = ans['e|' + e0.i]; if (na != null && na !== '') { var kv = kingaku(na); e = Object.assign({}, e, { kin: e.kin.map(function (k) { return k.ng ? kv : k; }) }); } if (e.kin.some(function (k) { return k.ng; })) { var ngk = e.kin.map(function (k, i) { return k.ng ? KIN[i] + '：' + k.ng : ''; }).filter(Boolean).join('、'); return tomeru({ id: 'e|' + e0.i, a: 'e', na: e.na || '（品名なし）', wake: ngk, opts: [], kin: true }, e0, st); } }
      if (e.dame) return ans['dame|' + e.b] === 'x' ? iranai++ : tomeru({ id: 'dame|' + e.b, a: 'dame', na: 'シート「' + e.b + '」', wake: e.dame, opts: [] }, e0, st);
      if (e.nani != null) { var kid = 'kin|' + e.b + '|' + e.nani, kq = ans[kid]; if (kq === 'x') return iranai++; if (kq == null) return tomeru({ id: kid, a: 'kin', na: e.nani, wake: '何の金額の表か書いていない', opts: KIN.map(function (k, i) { return [String(i), k + ' の表']; }) }, e0, st); e = Object.assign({}, e, { kin: [0, 1, 2, 3].map(function (i) { return i === Number(kq) ? e0.kin[0] : {}; }) }); }
      if (e.hi) return ans['hi'] === 'x' ? iranai++ : tomeru({ id: 'hi', a: 'hi', na: 'サイズ・型番', wake: 'Excel がサイズを日付に変えている（4-100 など）。Excel で字に直して、もう一度読み込む', opts: [] }, e0, st);
      if (!e.na) {
        if (!e.ue) return ans['ue0'] === 'x' ? iranai++ : tomeru({ id: 'ue0', a: 'ue0', na: '（品名なし）', wake: '品名が書いていない', opts: [] }, e0, st);
        if (ans['ue'] === 'x') return iranai++; if (ans['ue'] !== 'ue' && !e.ketsu) return tomeru({ id: 'ue', a: 'ue', na: '（品名なし）', wake: '品名が空の行。上の行と同じ品名か', opts: [['ue', '上の行と同じ品名にする']] }, e0, st);
        var p = e.ue; e = Object.assign({}, e, { na: p.na, c: e.c || p.c, zs: e.zs || p.zs, sh: e.sh || p.sh, u: e.u || p.u });
      }
      var x = kimeru(ix, e, ans); if (x.kiku) return tomeru(x.kiku, e0, st); if (x.iranai) { iranai++; return; }
      if (x.own) {
        if (!e.u) { var ku = ans['ju|']; if (ku === 'x') { iranai++; return; } if (!ku) return tomeru({ id: 'ju|', a: 'ju', na: '自社の品物', wake: '単位が書いていない', opts: [['台', '台'], ['個', '個'], ['m', 'm'], ['㎡', '㎡'], ['式', '式']] }, e0, st); e = Object.assign({}, e, { u: ku }); }
        if (x.shiranai) { var kn = kata(e.na); if (!sr[kn]) { sr[kn] = { na: e.na, id: 'na|' + kn, n: 0, koho: koho(ix, e.na) }; so.push(kn); } sr[kn].n++; }
        var j = { n: x.tek && !/撤去/.test(e.na) ? e.na + '（撤去）' : e.na, z: e.zs, h: e.sh, s: e.sz, u: e.u, c: x.tek && !/撤去/.test(e.c) ? '撤去' : e.c, v: [null, null, null, null], r: null }; e.kin.forEach(function (k, i) { if (k.v != null) st.w.push({ k: 'j|' + jkey(j) + '|' + i, j: j, i: i, v: k.v }); }); sm.push(st); return;
      }
      var M = x.M, S = [], sei1 = /製作用/.test(e.c), mk = {}; M.forEach(function (o) { mk[[o.zs, o.kh, o.ik, o.inn].join('|') + (x.shin ? '' : '|' + o.r.slice(6, 11).map(N).join('|'))] = 1; });
      if (e.kin[0].v != null) (ix.sei[x.kj] || []).forEach(function (o) { if (o.uchi === M[0].uchi && mk[[o.zs, o.kh, o.ik, o.inn].join('|') + (x.shin ? '' : '|' + o.r.slice(6, 11).map(N).join('|'))]) S.push(o); });
      var Q = {}; M.concat(S).forEach(function (o) { Q[(o.moto || o).key] = 1; });
      for (var i = 0; i < 4; i++) {
        var kv1 = e.kin[i].v; if (kv1 == null) continue; var ms = i === 0 ? (sei1 && S.length ? S : M.concat(x.shin ? [] : S)) : M;
        if ((i === 1 || i === 3) && /^(ダンパー類|器具類)$/.test(M[0].t)) {
          var to = toriHyo(ix, e, M[0]), tid = to && to.ids[i]; if (tid) { st.w.push({ k: 'c|' + tid, c: tid, v: kv1, haba: to.na + (to.haba ? '（' + to.r[7] + '㎡以下）' : ''), i: i }); continue; }
          var kt = ans['tori|' + x.kj]; if (kt === 'x') continue; tomeru({ id: 'tori|' + x.kj, a: 'tori', na: x.na, wake: '取付の金額を入れる所が、アプリの表に無い', opts: [['x', '取付は入れないで、ほかの金額だけ入れる']], nashiX: true }, e0, st); break;
        }
        ms.forEach(function (o) {
          var id = o.ids[i], cv = id && (x.haba || ix.share[i][id].every(function (q) { return Q[q.key] || q.use === 'sei' !== (o.use === 'sei') || o.ita && (i === 1 || i === 3) && q.zs === o.zs && N(q.r[0]) === N(o.r[0]) && q.r.slice(6, 9).join() === o.r.slice(6, 9).join(); }));
          if (x.haba && !id) return; st.w.push(cv ? { k: 'c|' + id, c: id, v: kv1, o: o, i: i, haba: x.haba ? o.na + '（' + o.r[7] + '㎡以下）' : '' } : { k: 'j|' + o.key + '|' + i, o: o, i: i, v: kv1 });
        });
      }
      if (!st.tome) sm.push(st);
    });
    // 同じ所に、ちがう金額が2つ以上
    sm.forEach(function (st) { st.w.forEach(function (w) { (kaku[w.k] = kaku[w.k] || []).push(w); w.st = st; }); });
    Object.keys(kaku).forEach(function (k) {
      var l = kaku[k], u = uniq(l.map(function (w) { return w.v; })); if (u.length < 2) return; var w0 = l[0], e = l[0].st.e, f = w0.haba ? { id: 'hb|' + k, na: '取付　' + w0.haba, wake: 'アプリでは大きさの範囲で1つの金額。Excel には ' + u.slice(0, 4).join('・') + (u.length > 4 ? ' など' : '') + ' がある', opts: u.slice(0, 30).map(function (v) { return [String(v), v.toLocaleString() + ' 円にする']; }) } : null;
      if (!f && w0.c && l.every(function (w) { return w.o; })) {   // マスは1つでも、書いてある物がちがう（丸の取付：板厚ちがい など）→ 物ごとの金額として持つ
        var by = {}, dup = false; l.forEach(function (w) { var q = w.o.key; if (by[q] != null && by[q] !== w.v) dup = true; by[q] = w.v; }); if (!dup) { l.forEach(function (w) { w.k = 'j|' + w.o.key + '|' + w.i; delete w.c; }); return; }
      }
      f = f || { id: 'dup', na: '同じ品物', wake: '同じ品物が2回以上あり、金額がちがう', opts: [['ato', '下の行の金額にする'], ['saki', '上の行の金額にする']] }; var a = ans[f.id]; f.a = 'dup'; f.nashiX = true;
      if (!a) { l.forEach(function (w) { if (!w.st.tome) { w.st.tome = true; toi(f, w.st.e); nokori.push({ e: w.st.e, wake: f.wake }); } }); return; }
      var vv = f.id === 'dup' ? l[a === 'ato' ? l.length - 1 : 0].v : Number(a); l.forEach(function (w) { w.v = vv; });
    });
    var kazu = { shin: 0, kawaru: 0, onaji: 0 }, kawari = [], moto = function (w) { if (w.c) return ima.v[ix.K[w.c]]; var j = jm0[w.jk]; return j ? j.v[w.i] : null; }, jm0 = {}; (ima.j || []).forEach(function (j) { jm0[jkey(j)] = j; });
    sm.forEach(function (st) {
      if (st.tome) return; var s = '';
      st.w.forEach(function (w) {
        var j0 = w.o ? { r: [w.o.f, w.o.sh].concat(w.o.r.slice(0, 11)) } : w.j; w.jk = j0 ? jkey(j0) : ''; var m = moto(w); if (m == null && !w.c && w.o && w.o.ids[w.i]) m = ima.v[ix.K[w.o.ids[w.i]]];
        var z = m == null ? 'shin' : m !== w.v ? 'kawaru' : 'onaji'; if (z === 'kawaru') { s = z; if (!st.k) { st.k = 1; kawari.push([st.e, m, w.v, w.i]); } } else if (z === 'shin' && s !== 'kawaru' || !s) s = z;
        if (w.c) { v[ix.K[w.c]] = w.v; if (jm[w.jk]) jm[w.jk].v[w.i] = null; }
        else { var j = jm[w.jk]; if (!j) { j = jm[w.jk] = w.o ? { n: w.o.na, z: w.o.zs, h: [KHN[w.o.kh] || w.o.kh, w.o.ik, w.o.inn != null ? w.o.inn + 't' : '', w.o.uchi ? '内貼' + w.o.uchi + 't' : '', w.o.use === 'sei' ? '製作用' : ''].filter(Boolean).join(' '), s: w.o.r.slice(6, 11).filter(function (q) { return N(q); }).join('×'), u: w.o.u0, c: '', v: [null, null, null, null], r: j0.r } : w.j; jo.push(w.jk); } j.v[w.i] = w.v; if (!j.r && w.j.c) j.c = w.j.c; }
      });
      if (s) kazu[s]++;
    });
    var jn = uniq(jo).map(function (k) { return jm[k]; }).filter(function (j) { return j.v.some(function (q) { return q != null; }); });
    return { v: v, j: jn, kazu: kazu, kawari: kawari, kiku: kj.map(function (k) { return kk[k]; }), shiranai: so.map(function (k) { return sr[k]; }), nokori: nokori.sort(function (a, b) { return a.e.i - b.e.i; }), iranai: iranai };
  }
  // 似た品名（2文字ずつの重なりが多い順）
  function koho(ix, na) {
    function f(s) { var o = [], k = kata(s); for (var i = 0; i < k.length - 1; i++) o.push(k.slice(i, i + 2)); return o; } var a = f(na);
    return ix.na.map(function (n) { var b = f(n.na), c = b.filter(function (x) { return a.indexOf(x) >= 0; }).length; return [c * 2 / (a.length + b.length || 1), n]; }).filter(function (x) { return x[0] > 0.25; }).sort(function (p, q) { return q[0] - p[0]; }).slice(0, 5).map(function (x) { return x[1]; });
  }
  // まだ入らなかった品物を、同じ「一覧」の形で出す（最後の列にわけ）
  function nokoriHyo(l) { return [RAN.concat(['入らなかったわけ', '元の場所'])].concat(l.map(function (x) { var e = x.e; return [e.c, e.na, e.zs, e.sh, e.sz, e.u].concat(e.kin.map(function (k, i) { return k.v != null ? k.v : e.moto[i]; })).concat([x.wake, e.b + ' ' + e.y + '行目']); })); }

  var api = { yomu: yomu, tsukuru: tsukuru, ateru: ateru, kingaku: kingaku, nokoriHyo: nokoriHyo, jsec: jsec, jkey: jkey, kata: kata, RAN: RAN, KIN: KIN };
  if (node) module.exports = api; else root.HajiiteTorikomi = api;
})(typeof window !== 'undefined' ? window : this);

;(window.HJ_HAN = window.HJ_HAN || {})['torikomi.js'] = 'hk20261229-09t12291707';
