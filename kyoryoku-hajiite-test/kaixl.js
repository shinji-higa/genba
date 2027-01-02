/* ============================================================================
 * はじいて君（見積アプリ） — 単価と客先の Excel（協力会社用。書いて、直した物を読み戻す。2026-12-27 ユーザー決定）
 * Copyright (c) 2026 エクスケアダクト. All rights reserved.
 * 社外秘。許可なく複製・改変・再配布・解析・他システムへの流用を禁じます。
 *
 * アプリと同じ形の表を書く。A列の「印」と、隠したシート「印」で、どのマスかが分かる（行を並べ替えても読める）。
 * 読むときは、アプリの今の単価とのちがいを返すだけ。入れるのは画面（shitei.js）。作った人の名前・会社名は入れない。
 * ========================================================================== */
(function (root) {
  'use strict';
  var node = typeof module !== 'undefined' && module.exports, Hy = node ? require('./hyo.js') : root.HajiiteHyo, Ka = node ? require('./karaxl.js') : root.HajiiteKara, To = node ? require('./torikomi.js') : root.HajiiteTorikomi;
  var MARK = '印', ITSU = 'いつ', JS = '追加した品目', JS0 = '取り込んだ品物', TS = '使い方', JR = [['c', 'カテゴリ／種類'], ['n', '品目'], ['z', '材質'], ['h', '仕様・工法'], ['s', 'サイズ・型番'], ['u', '単位']], KIN = ['製作・材料 単価', '取付 単価', '原価（仕入れ）', '取付の原価'];
  var KY = [['code', 'コード'], ['name', '会社名'], ['kana', 'フリガナ'], ['dept', '部署'], ['person', '担当者'], ['honor', '敬称'], ['zip', '郵便番号'], ['addr1', '住所1'], ['addr2', '住所2'], ['tel', 'TEL'], ['fax', 'FAX'], ['email', 'メール']];
  function moji(v) { return String(v == null ? '' : v).trim(); }
  // マスの値 → 数。空は null、数でなければ undefined
  function kazu(v) { if (typeof v === 'number') return v >= 0 && v < 1e9 ? v : undefined; var s = moji(v).normalize('NFKC').replace(/[,¥円\s]/g, ''); if (!s) return null; return /^\d+(\.\d+)?$/.test(s) && Number(s) < 1e9 ? Number(s) : undefined; }
  function setsumei(l) { return Ka.sheet([[['使い方', 5]], []].concat(l.map(function (t) { return [[t, 6]]; })), { haba: [110], sen: false }); }
  // 字の長さ（半角1・全角2）
  function nagasa(s) { s = moji(s); var n = 0; for (var i = 0; i < s.length; i++) n += /[\u0020-\u007e\uff61-\uff9f]/.test(s.charAt(i)) ? 1 : 2; return n; }
  function shiito(na, atta) { var s = na.replace(/[\\\/?*\[\]:]/g, '_').slice(0, 28), n = 2, t = s; while (atta[t]) t = s + '_' + n++; atta[t] = 1; return t; }

  // x＝サーバーの tanka の返事（tanka・genka の形、v、j）
  function tankaKaku(x) {
    var S = [], M = [], atta = {}, no = 0; atta[MARK] = atta[JS] = atta[TS] = 1;
    [['tanka', 't', '見積'], ['genka', 'g', '原価']].forEach(function (b) {
      var tabs = {}, jun = []; Hy.masuZen(x[b[0]], b[1]).forEach(function (h) { if (!tabs[h.tab]) { tabs[h.tab] = []; jun.push(h.tab); } tabs[h.tab].push(h); });
      jun.forEach(function (tab) {
        var rows = [[[MARK, 2], ['A列は消さないでください。金額のマスだけ直せます', 7]]], haba = [7], taka = {};
        tabs[tab].forEach(function (h) {
          var id = 'h' + no++, nk = h.hidari.length, sue = h.hd.length - 1, retsu = h.hidari.concat(h.hd[sue]).map(moji); rows.push([['-', 2]]); rows.push([['-', 2], [h.na, 7]]);
          h.hd.forEach(function (l, y) { var dan = Math.max.apply(null, [1].concat(l.map(function (t) { return Math.ceil(nagasa(t) / 12); }))); if (dan > 1) taka[rows.length] = dan * 19; rows.push([[y === sue ? id : '-', 2]].concat(h.hidari.map(function (t) { return [y === sue ? t : '', 1]; }), l.map(function (t) { return [t === '仕切値' ? '原価' : t, 8]; }))); });
          M.push([id, nk, JSON.stringify(retsu.map(function (t) { return t === '仕切値' ? '原価' : t; }))]);
          h.gyo.forEach(function (g, y) { if (!g.k.some(Boolean)) return; var r = id + '-' + y; rows.push([[r, 2]].concat(g.t.map(function (t) { return [t, 3]; }), g.k.map(function (k) { return k ? [x.v[k] == null ? '' : x.v[k], 4] : null; }))); M.push([r].concat(g.k)); });
          for (var i = 1; i <= nk + h.cols.length; i++) haba[i] = Math.max(haba[i] || 0, i <= nk ? Math.min(60, Math.max.apply(null, [12, nagasa(h.hidari[i - 1])].concat(h.gyo.map(function (g) { return nagasa(g.t[i - 1]); }))) + 3) : 13);
        });
        S.push([shiito(b[2] + '_' + Hy.bun(tab).zen.replace('／', '・'), atta), Ka.sheet(rows, { haba: haba, taka: taka, tomeru: true })]);
      });
    });
    var js = [[MARK].concat(JR.map(function (r) { return r[1]; }), KIN).map(function (t, i) { return [t, i ? 1 : 2]; })];
    (x.j || []).forEach(function (j, i) { js.push([['j' + i, 2]].concat(JR.map(function (r) { return [j[r[0]] || '', 3]; }), j.v.map(function (v) { return [v == null ? '' : v, 4]; }))); M.push(['j' + i, To.jkey(j)]); });
    S.unshift([TS, setsumei(['はじいて君の「自社の単価表」と同じ中身です。アプリで保存すると、ここも書きかわります。', '直すとき：金額のマスを直して保存し、はじいて君の「設定」→「指定フォルダ」→「フォルダから読み込む」を押します。変わる所を見て、確かめてから入ります。', '直しただけでは、アプリの単価は変わりません。', 'A列の「印」は消さないでください。行の並べ替えはできます。列の追加・入れ替えはできません。', '新しい品物は「' + JS + '」のシートの下に足します（A列は空のまま。品名・単位・金額は必ず入れる）。', '行を消しても、アプリの単価は消えません。'])]);
    S.push([JS, Ka.sheet(js, { haba: [7, 26, 26, 14, 20, 18, 9, 16, 12, 15, 12], tomeru: true })]);
    M.unshift([ITSU, String(x.at || 0)]);   // いつの単価か（古い Excel を読み込むときに知らせる）
    S.push([MARK, Ka.sheet(M.map(function (r) { return r.map(function (v) { return [v, 0]; }); }), { haba: [10] }), true]);
    return Ka.honChijimu(S, 1);
  }
  function hiraku(X, buf) { var wb; try { wb = X.read(new Uint8Array(buf), { type: 'array' }); } catch (e) { throw new Error('Excel のファイルとして開けませんでした'); } return wb; }
  function naka(X, sh) { return X.utils.sheet_to_json(sh, { header: 1, raw: true, defval: '', blankrows: true }); }
  function jibun(wb) { if (wb.Sheets[JS0] && !wb.Sheets[JS]) { wb.Sheets[JS] = wb.Sheets[JS0]; wb.SheetNames = wb.SheetNames.map(function (n) { return n === JS0 ? JS : n; }); } return !!(wb.Sheets[MARK] && wb.Sheets[JS]); }
  /* 返り { kawari:[{ k, na, mae, ato }]（k＝マスの鍵）, kara:[同じ形。空にした所], jk:[{ j, na, mae:[4], ato:[4] }], jn:[新しい品物], ng:[読めない所の説明], x } */
  function tankaYomu(X, buf, x) {
    var wb = hiraku(X, buf); if (!jibun(wb)) throw new Error('アプリが書いた単価表の Excel ではありません。ほかの Excel は「自社の単価表」の「Excel を読み込む」で入れてください');
    var M = {}, ng = [], r = { kawari: [], kara: [], jk: [], jn: [], ng: ng }, ari = {}, mita = {}, aru = {};
    naka(X, wb.Sheets[MARK]).forEach(function (l) { if (moji(l[0])) M[moji(l[0])] = l; });
    r.furui = !!M[ITSU] && moji(M[ITSU][1]) !== String(x.at || 0);
    ['tanka', 'genka'].forEach(function (b, i) { Hy.masuZen(x[b], i ? 'g' : 't').forEach(function (h) { h.gyo.forEach(function (g) { g.k.forEach(function (k) { if (k) ari[k] = 1; }); }); }); });
    wb.SheetNames.forEach(function (sn) {
      if (sn === MARK || sn === JS || sn === TS) return; var rows = naka(X, wb.Sheets[sn]), dame = {}, tn = '';
      rows.forEach(function (l) { var id = moji(l[0]), m = M[id]; if (!m || !/^h\d+$/.test(id)) return; var c = JSON.parse(m[2]); aru[id] = c; if (c.some(function (t, i) { return moji(l[i + 1]) !== t; })) { dame[id] = 1; ng.push(sn + '：見出しの列が変わっている表があります（' + c.slice(0, 3).join('・') + '…）。この表は読みません'); } });
      rows.forEach(function (l, y) {
        var id = moji(l[0]), m = M[id], tb = id.split('-')[0]; if (id === '-' || /^h\d+$/.test(id) && m || id === MARK && !y) return;
        if (!m || !M[tb]) { if (l.slice(1).some(function (v) { return typeof v === 'number'; })) ng.push(sn + ' ' + (y + 1) + '行目：A列の印が無いので読めません。新しい品物は「' + JS + '」のシートに足してください'); return; }
        if (dame[tb]) return; if (mita[id]) { ng.push(sn + ' ' + (y + 1) + '行目：同じ印の行が2つあります。上の行だけ読みました'); return; } mita[id] = 1;
        var nk = Number(M[tb][1]), hd = JSON.parse(M[tb][2]);
        for (var i = 1; i < m.length; i++) {
          var k = moji(m[i]); if (!k) continue; var c = l[nk + i], v = kazu(c), na = [k.charAt(0) === 'g' ? '原価' : '見積', Hy.bun(k.split('|')[1]).zen].concat(l.slice(1, nk + 1).map(moji).filter(Boolean), hd[nk + i - 1]).join('　');
          if (v === undefined) { ng.push(sn + ' ' + (y + 1) + '行目：数字でない物「' + moji(c).slice(0, 20) + '」があります'); continue; }
          var mae = x.v[k] == null ? null : x.v[k]; if (v === mae) continue; if (!ari[k]) { if (v != null) ng.push(sn + ' ' + (y + 1) + '行目：今のアプリの表に無い所です'); continue; }
          (v == null ? r.kara : r.kawari).push({ k: k, na: na, mae: mae, ato: v });
        }
      });
    });
    var ix = {}, tsukatta = {}; (x.j || []).forEach(function (j, i) { ix[To.jkey(j)] = i; });
    naka(X, wb.Sheets[JS]).forEach(function (l, y) {
      if (!y || !l.some(function (v) { return moji(v); })) return; var id = moji(l[0]), m = M[id], doko = JS + ' ' + (y + 1) + '行目：', v = [7, 8, 9, 10].map(function (i) { return kazu(l[i]); }), t = {}; JR.forEach(function (c, i) { t[c[0]] = moji(l[i + 1]); });
      if (v.some(function (n) { return n === undefined; })) { ng.push(doko + '数字でない金額があります'); return; }
      if (id && !m) { ng.push(doko + '印が分かりません。新しい品物なら、A列を空にしてください'); return; }
      if (m) {
        var i = ix[moji(m[1])], j = (x.j || [])[i]; if (!j) { ng.push(doko + '「' + t.n + '」は、今のアプリにありません'); return; } if (tsukatta[i]) { ng.push(doko + '同じ印の行が2つあります。上の行だけ読みました'); return; } tsukatta[i] = 1;
        if (JR.some(function (c) { return t[c[0]] !== moji(j[c[0]]); })) ng.push(doko + '品名・サイズなどの字は、ここでは変えられません（金額だけ読みました）。字はアプリの「' + JS + '」で直してください');
        if (JSON.stringify(v) !== JSON.stringify(j.v)) r.jk.push({ i: i, na: [j.n, j.z, j.h, j.s].filter(Boolean).join('　'), mae: j.v.slice(), ato: v }); return;
      }
      if (!t.n || !t.u) { ng.push(doko + (t.n ? '「' + t.n + '」の単位' : '品名') + 'が空です'); return; }
      if (v.every(function (n) { return n == null; })) { ng.push(doko + '「' + t.n + '」の金額が空です'); return; }
      var o = Object.assign(t, { v: v, r: null }), k = To.jkey(o); if (ix[k] !== undefined) { ng.push(doko + '「' + t.n + '」は、同じ品物がもうあります'); return; } ix[k] = -1; r.jn.push(o);
    });
    return r;
  }
  // ちがいを今の単価に重ねる。kara＝true のとき、空にした所の単価を消す（消さないときは、前の金額のまま）
  function tankaIre(x, r, kara) {
    var v = Object.assign({}, x.v), j = JSON.parse(JSON.stringify(x.j || [])); r.kawari.forEach(function (e) { v[e.k] = e.ato; }); if (kara) r.kara.forEach(function (e) { delete v[e.k]; });
    r.jk.forEach(function (e) { j[e.i].v = e.ato.map(function (n, i) { return n == null && !kara ? e.mae[i] : n; }); }); return { v: v, j: r.jn.concat(j) };
  }

  function kyakuItsu(l) { return l.length + '|' + l.reduce(function (m, c) { var t = moji(c.updatedAt); return t > m ? t : m; }, ''); }
  function kyakuKaku(l) {
    var rows = [[MARK].concat(KY.map(function (r) { return r[1]; })).map(function (t, i) { return [t, i ? 1 : 2]; })]; l.forEach(function (c) { rows.push([[c.id, 2]].concat(KY.map(function (r) { return [moji(c[r[0]]), 3]; }))); });
    return Ka.honChijimu([[TS, setsumei(['はじいて君の「客先情報」と同じ中身です。アプリで保存すると、ここも書きかわります。', '直すとき：直して保存し、はじいて君の「設定」→「指定フォルダ」→「フォルダから読み込む」を押します。変わる所を見て、確かめてから入ります。', '新しい客先は、下の行に足します（A列とコードは空のまま。会社名は必ず入れる）。', 'A列の「印」は消さないでください。行を消しても、アプリの客先は消えません。'])], ['客先', Ka.sheet(rows, { haba: [8, 8, 30, 24, 18, 14, 7, 11, 34, 26, 15, 15, 28], tomeru: true })], [MARK, Ka.sheet([[[ITSU, 0], [kyakuItsu(l), 0]]], { haba: [10] }), true]], 1);
  }
  // 返り { l:[{ c（今の客先。新しい物は null）, na, nao:{ 欄: 値 }, mae:{ 欄: 値 } }], ng }
  function kyakuYomu(X, buf, l) {
    var wb = hiraku(X, buf), sh = wb.Sheets['客先'], ng = [], out = [], ix = {}, mita = {}; if (!sh) throw new Error('アプリが書いた客先の Excel ではありません');
    var rows = naka(X, sh), hd = (rows[0] || []).map(moji), at = KY.map(function (r) { return hd.indexOf(r[1]); }); if (hd[0] !== MARK || at[1] < 0) throw new Error('見出しの行が変わっています。元の見出しに戻してください');
    l.forEach(function (c) { ix[c.id] = c; });
    rows.slice(1).forEach(function (r, y) {
      if (!r.some(function (v) { return moji(v); })) return; var id = moji(r[0]), c = ix[id], doko = '客先 ' + (y + 2) + '行目：', nao = {}, mae = {}; if (id && !c) { ng.push(doko + '印が分かりません。新しい客先なら、A列を空にしてください'); return; } if (id && mita[id]) { ng.push(doko + '同じ印の行が2つあります。上の行だけ読みました'); return; } mita[id] = 1;
      KY.forEach(function (k, i) { if (k[0] === 'code' || at[i] < 0) return; var v = moji(r[at[i]]).slice(0, 120), m = c ? moji(c[k[0]]) : ''; if (v !== m) { nao[k[0]] = v; mae[k[0]] = m; } });
      if (c ? nao.name === '' : !nao.name) { ng.push(doko + '会社名が空です'); return; } if (Object.keys(nao).length) out.push({ c: c || null, na: c ? c.name : nao.name, nao: nao, mae: mae });
    });
    var it = wb.Sheets[MARK] ? naka(X, wb.Sheets[MARK])[0] || [] : []; return { l: out, ng: ng, furui: moji(it[0]) === ITSU && moji(it[1]) !== kyakuItsu(l) };
  }
  var api = { tankaKaku: tankaKaku, tankaYomu: tankaYomu, tankaIre: tankaIre, kyakuKaku: kyakuKaku, kyakuYomu: kyakuYomu, jibun: jibun, hiraku: hiraku, KY: KY };
  if (node) module.exports = api; else root.HajiiteKaiXl = api;
})(typeof window !== 'undefined' ? window : this);

;(window.HJ_HAN = window.HJ_HAN || {})['kaixl.js'] = 'hk20270102-03t01021716';
