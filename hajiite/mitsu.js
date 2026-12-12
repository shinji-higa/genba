/* ============================================================================
 * はじいて君（見積アプリ） — 見積の表をまとめる部品（2026-12-12）
 * Copyright (c) 2026 エクスケアダクト. All rights reserved.
 * 社外秘。許可なく複製・改変・再配布・解析・他システムへの流用を禁じます。
 *
 * ここには単価の数字を書かない（公開のリポジトリに入るため）。
 *
 * 拾い（なぞって君）と手で足した行に単価を当て（ate.js）、工事区分・区分・系統ごと、工事の種類ごとの表にする。
 * 画面（gamen.js）と見積書（sho.js）は、この結果をそのまま使う＝画面の金額と見積書の金額が必ず同じになる
 *  - 数量は見積に載せる数（㎡・m・kg は整数に切り上げ。なぞって君の集計の「切り上げ」と同じ）で金額を出す
 *  - 当てた単価は見積の中に控える（kotei）。単価表をあとで直しても、出した見積の金額は変わらない。「単価を読み直す」で新しくなる
 * ========================================================================== */
(function (root) {
  'use strict';
  var node = typeof module !== 'undefined' && module.exports;
  var T = node ? require('./tanka.js') : root.HajiiteTanka, A = node ? require('./ate.js') : root.HajiiteAte, norm = T.norm;

  var SEC = ['角ダクト工事', 'スパイラルダクト工事', 'フレキ工事', 'ボックス・チャンバー工事', 'ダンパー工事', '実管ダクト工事', 'キャンバス継手工事', '制気口工事', 'フード工事', '点検口工事', '機器類工事', '金物類工事', 'ダクト附帯工事', '撤去工事', '経費'];
  var TSEC = { '角ダクト': '角ダクト工事', '丸ダクト': 'スパイラルダクト工事', 'フレキ類': 'フレキ工事', 'ボックス': 'ボックス・チャンバー工事', 'チャンバー': 'ボックス・チャンバー工事', '消音エルボ': 'ボックス・チャンバー工事', '角丸': '角ダクト工事', 'ダンパー類': 'ダンパー工事', 'ダンパー取付': 'ダンパー工事', '実管ダクト': '実管ダクト工事', 'キャンバス': 'キャンバス継手工事', 'SUS金網': '制気口工事', '器具類': '制気口工事', '器具類取付': '制気口工事', 'フード類': 'フード工事', '点検口類': '点検口工事', '機器類取付': '機器類工事', '金物類': '金物類工事', 'ダクト附帯': 'ダクト附帯工事', '撤去工事': '撤去工事' };
  var TAB = { rect: 'ボックス・チャンバー工事', damper: 'ダンパー工事', kigu: '制気口工事', kiki: '機器類工事' };
  var KIRIAGE = { '㎡': 1, 'm': 1, 'kg': 1 };
  var KEIHI = ['消耗品雑材料費', '現場調査費', '場内小運搬費', '運搬交通費', '諸経費', '法定福利費'];   // PLANEST の間接費のうち、見本の内訳にある物

  function shin(key) { return { app: 'hajiite-mitsu', ver: 1, key: key || 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), opt: { use: 'koji', flex: 'アルミ二重フレキ', maru: 'ritsu', ritsu: null }, over: {}, all: {}, te: {}, tasu: [], kotei: {}, sho: {}, at: 0 }; }
  function r2(v) { return Math.round(v * 100 + 1e-9) / 100; }
  function ceil(v, unit) { return KIRIAGE[unit] ? Math.ceil(Number(v) - 1e-9) : r2(v); }
  function num(v) { if (v === '' || v == null) return null; var n = Number(String(v).normalize('NFKC').replace(/,/g, '')); return isFinite(n) ? n : null; }
  // 見積書に出す文字：半角カナを全角に、空白を1つに、かっこを全角に
  function moji(v) { return String(v == null ? '' : v).replace(/[｡-ﾟ]+/g, function (x) { return x.normalize('NFKC'); }).replace(/\(/g, '（').replace(/\)/g, '）').replace(/[\s　]+/g, ' ').trim(); }

  // 「この品名の全部に同じ答え」の、同じ物とみなす鍵
  function onaji(g) {
    if (g.kind === 'rect' || g.kind === 'round') return [g.kind, g.spec, g.material].join('|');
    if (g.kind === 'flex') return 'flex|' + (g.insul ? 1 : 0);
    if (g.kind === 'hyo') return 'hyo|' + JSON.stringify(g.q);
    return 'hin|' + norm(g.name);
  }
  function yobi(g) {   // 単価がまだ決まらない行の [品名, 規格]
    if (g.kind === 'rect') return ['角ダクト ' + g.material + '（' + String(g.spec).replace(/（要領書.*?）/, '') + '）', g.thick == null ? '板厚なし' : g.thick + 't'];
    if (g.kind === 'round') return ['丸ダクト ' + g.material + '（' + String(g.spec).replace(/（要領書.*?）/, '') + '）', g.D + 'φ'];
    if (g.kind === 'flex') return ['フレキ 保温' + (g.insul ? 'あり' : 'なし'), g.D + 'φ'];
    if (g.kind === 'hyo') return [String(g.q.kj), (g.q.s || []).filter(Boolean).join('×')];
    return [String(g.name).replace(/^ダンパー\s*/, ''), g.size || ''];
  }

  // 控えた単価（kotei）を先に見る単価表
  function qkey(q) { return JSON.stringify(['use', 'table', 'kj', 'ik', 'zs', 'kh', 'inn', 'uchi', 's', 'round', 'by'].map(function (k) { return k === 's' ? (q.s || []).map(function (v) { return v == null ? '' : String(v); }) : q[k] == null || q[k] === false ? '' : String(q[k]); })); }
  function Hikae(tk, kotei) { this.tk = tk; this.ix = tk.ix; this.kotei = kotei || {}; }
  Hikae.prototype.rows = function (a, b, c) { return this.tk.rows(a, b, c); };
  Hikae.prototype.find = function (q) { var k = this.kotei[qkey(q)]; return k ? JSON.parse(JSON.stringify(k)) : this.tk.find(q); };

  /* 見積の表を作る。C＝拾いの計算（calc.js）、tk＝単価表、ds＝縮尺の入った図面、items＝拾い、koujiList＝工事区分の並び
     返り：{ groups:[{ kubun, name, sub, secs:[{ name, rows, sei, tori, kei }], kei, nokori }], kei, nokori, kotei } */
  function tsukuru(C, tk, M, ds, items, koujiList) {
    var gs = C ? A.matomeru(C, ds, items) : [], free = [], opt = M.opt, sei = opt.use === 'sei', src = {};
    gs.forEach(function (g) { src[g.key] = { hiroi: true }; });
    M.tasu.forEach(function (t) {
      if (t.free) { free.push(t); return; }
      if (opt.maru === 'ritsu' && t.g.kind === 'hyo' && t.g.q.table === '丸ダクト') return;   // 継手一式のときは、個数で入れた継手は使わない
      var g = Object.assign({}, t.g, { key: 'te:' + t.id, kubun: t.kubun }); gs.push(g); src[g.key] = { te: t };
    });
    var over = {}, gm = {};
    gs.forEach(function (g) { gm[g.key] = g; over[g.key] = Object.assign({}, M.all[onaji(g)], M.over[g.key]); over['ダクトシール' + JSON.stringify(g.kubun)] = M.all.seal || {}; });
    var hk = new Hikae(tk, M.kotei), ate = new A.Ate(hk, { use: opt.use, flex: opt.flex, maru: 'kosu', over: over });
    var out = ate.zenbu(gs), by = {}, jun = [];
    out.forEach(function (o) { var k = o.sub === 'シール' ? o.key : o.key; if (!by[k]) { by[k] = []; jun.push(k); } by[k].push(o); });

    var rows = {}, order = [], kotei = {};
    function ire(x) {   // 同じ品名・規格・単価は1行にまとめる
      var base = JSON.stringify([x.kubun, x.sec, x.name, x.spec, x.unit]), id = base, i = 1;
      if (x.status !== 'ok') { while (rows[id]) id = base + '#' + (++i); }
      else while (rows[id] && !(rows[id].status === 'ok' && rows[id].sei === x.sei && rows[id].tori === x.tori)) id = base + '#' + (++i);
      if (rows[id]) { rows[id].raw = r2(rows[id].raw + x.raw); rows[id].uchi = rows[id].uchi.concat(x.uchi); rows[id].note = rows[id].note.concat(x.note.filter(function (n) { return rows[id].note.indexOf(n) < 0; })); return; }
      x.id = id; rows[id] = x; order.push(x);
    }
    jun.forEach(function (k) {
      var l = by[k], a = l[0], g = gm[k] || null, t = l.find(function (o) { return o.sub === '取付'; }), bad = l.filter(function (o) { return o.status !== 'ok'; });
      var q = a.q || (g && g.q), sec = q && TSEC[q.table] || (g ? (g.kind === 'rect' ? '角ダクト工事' : g.kind === 'round' ? 'スパイラルダクト工事' : g.kind === 'flex' ? 'フレキ工事' : TAB[g.tab] || 'ダクト附帯工事') : '角ダクト工事');
      var h = a.hyoji || [], yb = g ? yobi(g) : [a.name, ''], nm = moji(h[0]), sp = moji(h[1]);
      if (!nm) { nm = yb[0]; sp = yb[1]; }
      else if (!sp && q) sp = (q.s || []).filter(function (v) { return v != null && v !== ''; }).join('×') || (q.inn ? q.inn + 't' : '');   // 規格の文字が無い物は、サイズか板厚を出す（サイズちがいが1行にまとまらないように）
      var x = { kubun: a.kubun, sec: sec, name: nm, spec: sp, unit: a.unit, raw: a.qty, g: g, seal: a.sub === 'シール', q: q || null, q2: t && t.q || null, status: bad.length ? (bad.some(function (o) { return o.status === 'erabu'; }) ? 'erabu' : 'nashi') : 'ok', why: bad.map(function (o) { return o.why; }).filter(Boolean).join('／'), need: {}, slot: {}, note: [], from: l.map(function (o) { return o.from; }).filter(Boolean), sei: null, tori: null,
        uchi: [{ te: src[k] && src[k].te || null, qty: a.qty, unit: a.unit, spec: g ? (g.kind === 'rect' ? yb[0] + ' ' + yb[1] : yb.join(' ')) : '', kosu: a.kosu || 0 }] };
      l.forEach(function (o) { Object.assign(x.need, o.need || {}); Object.assign(x.slot, o.slot || {}); x.note = x.note.concat(o.note || []); });
      var pa = a.mitsumori || {}, pt = t ? t.mitsumori || {} : pa;
      x.sei = pa.seisaku || null; x.tori = sei ? null : pt.toritsuke || null;
      if (x.status !== 'ok') { x.sei = a.status === 'ok' ? x.sei : null; x.tori = (t || a).status === 'ok' ? x.tori : null; }
      l.forEach(function (o) { if (o.status === 'ok' && o.q) { var kk = qkey(Object.assign({ use: opt.use }, o.q)); if (!kotei[kk]) kotei[kk] = kompakt(hk.find(Object.assign({ use: opt.use }, o.q))); } });
      x.chokkan = !!(g && g.kind === 'round'); ire(x);
    });
    free.forEach(function (t) {
      var f = t.free; ire({ kubun: t.kubun, sec: SEC.indexOf(f.sec) >= 0 ? f.sec : 'ダクト附帯工事', name: f.name, spec: f.spec || '', unit: f.unit || '式', raw: num(f.qty) || 0, g: null, free: t, q: null, status: num(f.sei) == null && num(f.tori) == null && !f.moji ? 'nashi' : 'ok', why: '金額が入っていません', need: {}, note: [], from: [], sei: num(f.sei), tori: sei ? null : num(f.tori), moji: f.moji || '', uchi: [{ te: t, qty: num(f.qty) || 0, unit: f.unit || '式', spec: '', kosu: 0 }] });
    });
    // 手で直した単価・金額の代わりの文字（御社支給など）
    order.forEach(function (x) {
      var t = M.te[x.id]; x.moto = { sei: x.sei, tori: x.tori, status: x.status };
      if (t) { if (num(t.sei) != null) x.sei = num(t.sei); if (num(t.tori) != null) x.tori = num(t.tori); if (t.moji) x.moji = t.moji; if (num(t.sei) != null || num(t.tori) != null || t.moji) { x.status = 'ok'; x.naoshi = true; } }
      x.qty = ceil(x.raw, x.unit);
      var ok = x.status === 'ok' && !x.moji; x.kSei = ok ? Math.round((x.sei || 0) * x.qty + 1e-6) : 0; x.kTori = ok ? Math.round((x.tori || 0) * x.qty + 1e-6) : 0; x.kin = x.kSei + x.kTori;
    });
    // 丸ダクトの継手一式（直管の金額の何％）。画面に出ている直管の金額から出す
    if (opt.maru === 'ritsu') {
      var kan = {}; order.forEach(function (x) { if (x.chokkan) { var k = JSON.stringify(x.kubun); (kan[k] = kan[k] || []).push(x); } });
      Object.keys(kan).forEach(function (k) {
        var r = num(opt.ritsu), l = kan[k], bad = l.filter(function (x) { return x.status !== 'ok'; }).length, a = 0, b = 0; l.forEach(function (x) { a += x.kSei; b += x.kTori; });
        var ari = r != null && r >= 0, s = ari ? Math.round(a * r / 100) : 0, t = ari ? Math.round(b * r / 100) : 0;
        order.push({ id: 'tsugite' + k, kubun: JSON.parse(k), sec: 'スパイラルダクト工事', name: '継手一式', spec: '', hint: ari ? '直管の ' + r + '％' : '', unit: '式', raw: 1, qty: 1, g: null, q: null, tsugite: true, status: !ari ? 'erabu' : bad ? 'nashi' : 'ok', why: !ari ? '直管の金額の何％にするかを入れてください' : bad ? '単価の決まっていない直管が ' + bad + '行あります' : '', need: ari ? {} : { '直管の金額の何％': [] }, note: [], from: [], uchi: [], sei: ari ? s : null, tori: sei || !ari ? null : t, kSei: bad ? 0 : s, kTori: bad || sei ? 0 : t, kin: bad ? 0 : s + (sei ? 0 : t) });
      });
    }
    // 工事区分・区分・系統ごとに分ける
    var G = {}, gl = [], kl = koujiList || [];
    order.forEach(function (x) { var k = JSON.stringify(x.kubun); if (!G[k]) { G[k] = { key: k, kubun: x.kubun, name: x.kubun[0] || '（工事区分なし）', sub: [x.kubun[1], x.kubun[2]].filter(Boolean).join('　'), rows: [] }; gl.push(G[k]); } G[k].rows.push(x); });
    function kn(n) { var i = kl.indexOf(n); return n ? (i < 0 ? 998 : i) : 999; }
    gl.sort(function (a, b) { return kn(a.kubun[0]) - kn(b.kubun[0]) || a.kubun[0].localeCompare(b.kubun[0], 'ja') || a.sub.localeCompare(b.sub, 'ja', { numeric: true }); });
    var R = { groups: gl, kei: 0, nokori: 0, kotei: kotei };
    gl.forEach(function (gr) {
      gr.kei = 0; gr.nokori = 0; gr.secs = SEC.map(function (s) {
        var l = gr.rows.filter(function (x) { return x.sec === s; }); l.sort(narabi);
        var o = { name: s, rows: l, sei: 0, tori: 0, kei: 0 }; l.forEach(function (x) { o.sei += x.kSei; o.tori += x.kTori; if (x.status !== 'ok') gr.nokori++; }); o.kei = o.sei + o.tori; gr.kei += o.kei; return o;
      }).filter(function (s) { return s.rows.length; });
      R.kei += gr.kei; R.nokori += gr.nokori;
    });
    return R;
  }
  // 並び：直管→継手→継手一式、シールは最後。同じ品名はサイズ順。手で入れた一式・経費は入れた順
  function narabi(a, b) {
    function w(x) { return x.tsugite ? 3 : x.seal ? 2 : x.free ? 1 : 0; }
    if (w(a) !== w(b)) return w(a) - w(b);
    if (a.free) return 0;
    if (!!b.chokkan !== !!a.chokkan) return a.chokkan ? -1 : 1;
    return a.name.localeCompare(b.name, 'ja') || a.spec.localeCompare(b.spec, 'ja', { numeric: true });
  }
  function kompakt(f) { return { found: true, how: f.how, file: f.file, sheet: f.sheet, line: f.line, name: f.name, mitsumori: f.mitsumori, genka: f.genka, teika: f.teika, unit: f.unit, hyoji: f.hyoji, zero: f.zero }; }

  var api = { shin: shin, tsukuru: tsukuru, onaji: onaji, yobi: yobi, moji: moji, num: num, ceil: ceil, SEC: SEC, KEIHI: KEIHI, qkey: qkey };
  if (node) module.exports = api; else root.HajiiteMitsu = api;
})(typeof window !== 'undefined' ? window : this);
