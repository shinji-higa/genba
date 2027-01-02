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
 *  - 取付の割増（M.wari）は、単価表から当てた取付の単価に掛ける。''＝全部、段の名前＝その段だけ。手で入れた取付の単価・一式・経費には掛けない
 *  - 当てた単価は見積の中に控える（kotei）。単価表をあとで直しても、出した見積の金額は変わらない。「単価を読み直す」で新しくなる
 *  - 単価の出し方は2つ（M.opt.tanka）。'hyo'＝単価表の見積の単価、'genka'＝原価×客先の掛率（2026-12-12 ユーザー決定）
 *    掛率（M.kake）は「物」と「取付」を分ける。種類（段）に入れた掛率が先、空なら全体の掛率。見積の中に控える
 *    行の金額・掛率・数量を直した物（M.te）は、その見積だけに効く。金額を直した行の掛率は「手入力」と出す。原価が空の行は「原価なし」で止める
 * ========================================================================== */
(function (root) {
  'use strict';
  var node = typeof module !== 'undefined' && module.exports;
  var T = node ? require('./tanka.js') : root.HajiiteTanka, A = node ? require('./ate.js') : root.HajiiteAte, norm = T.norm;

  // 配管・保温・その他工事は、使う会社が足した種類の品目だけ（2027-01-02）
  var SEC = ['角ダクト工事', 'スパイラルダクト工事', 'フレキ工事', 'ボックス・チャンバー工事', 'ダンパー工事', '実管ダクト工事', 'キャンバス継手工事', '制気口工事', 'フード工事', '点検口工事', '機器類工事', '金物類工事', 'ダクト附帯工事', '配管工事', '保温工事', 'その他工事', '撤去工事', '経費'];
  var TSEC = { '角ダクト': '角ダクト工事', '丸ダクト': 'スパイラルダクト工事', 'フレキ類': 'フレキ工事', 'ボックス': 'ボックス・チャンバー工事', 'チャンバー': 'ボックス・チャンバー工事', '消音エルボ': 'ボックス・チャンバー工事', '角丸': '角ダクト工事', 'ダンパー類': 'ダンパー工事', 'ダンパー取付': 'ダンパー工事', '実管ダクト': '実管ダクト工事', 'キャンバス': 'キャンバス継手工事', 'SUS金網': '制気口工事', '器具類': '制気口工事', '器具類取付': '制気口工事', 'フード類': 'フード工事', '点検口類': '点検口工事', '機器類取付': '機器類工事', '金物類': '金物類工事', 'ダクト附帯': 'ダクト附帯工事', '撤去工事': '撤去工事' };
  function secShu(tab) { var p = tab.split(':'), c = { dother: 'ダクト', haikan: '配管', hoon: '保温', other: 'その他' }[p[0]] + '／' + p[1]; return T.secOf && T.secOf(c) || { haikan: '配管工事', hoon: '保温工事', other: 'その他工事' }[p[0]] || 'ダクト附帯工事'; }   // 使う会社が足した種類 → 段
  var TAB = { rect: 'ボックス・チャンバー工事', damper: 'ダンパー工事', kigu: '制気口工事', kiki: '機器類工事' };
  var KIRIAGE = { '㎡': 1, 'm': 1, 'kg': 1 };
  var KEIHI = ['消耗品雑材料費', '現場調査費', '場内小運搬費', '交通費', '運搬交通費', '諸経費', '法定福利費'];   // PLANEST の間接費のうち、見本の内訳にある物。交通費は 2026-12-22 ユーザー「交通費もアプリの経費に足して」（らくらくの並び。率3%・原価0%・前の見積にも出す）

  /* 経費の自動（M.keihi。無い・on:false なら自動で出さない＝2026-12-14 より前の見積はそのまま）。2026-12-14 ユーザー決定
     工事用：工事ごとに、工事の合計×率を1万円単位で切り上げ（らくらくと同じ）。諸経費には、工事の合計を1万円ちょうどにする端数も足す。法定福利費だけは 取付費の合計×率（1円単位）
     製作用：運賃だけ。台数×1台いくら（how:'dai'）か、製作の合計×率（how:'ritsu'）
     r＝率（見積に控える。見積の全部の工事で同じ）、kin＝手で入れた金額（工事のキー＋'|'＋名前）、dai＝工事ごとの台数 */
  var KRITSU = { '消耗品雑材料費': 3, '現場調査費': 2, '場内小運搬費': 3, '交通費': 3, '運搬交通費': 5, '諸経費': 10, '法定福利費': 16.5 }, KUN = { how: 'dai', tan: 20000, r: 5 }, UNCHIN = '運賃';
  function kara() { return KRITSU['諸経費'] == null; }   // 協力会社用は、初めの率が全部空（公開.js が上の数を null にする。2026-12-26 ユーザー「経費の率は空から始める」）。空の率の行は「率なし」＝未定で残す
  function ritsuOf(d) {   // 保存してある初めの率（無ければ上の数）
    var r = {}, u = (d && d.un) || {}; KEIHI.forEach(function (n) { var v = num(d && d.r && d.r[n]); r[n] = v != null && v >= 0 && v <= 100 ? v : KRITSU[n]; });
    if (kara()) return { r: r, un: { how: u.how === 'ritsu' ? 'ritsu' : 'dai', tan: num(u.tan) > 0 ? num(u.tan) : null, r: num(u.r) > 0 && num(u.r) <= 100 ? num(u.r) : null } };
    return { r: r, un: { how: u.how === 'ritsu' ? 'ritsu' : 'dai', tan: num(u.tan) >= 0 && num(u.tan) != null ? num(u.tan) : KUN.tan, r: num(u.r) >= 0 && num(u.r) != null && num(u.r) <= 100 ? num(u.r) : KUN.r } };
  }
  function up4(v) { return Math.ceil(v / 10000 - 1e-7) * 10000; }
  // 1つの工事の経費の行。saisho＝最初の工事か（運賃の台数は、最初の工事だけ入れてもらう。ほかの工事は 0 から）
  // 段（工事区分・区分・系統）ごとの「販売のみ」（2026-12-20 ユーザー「段ごとに販売のみにできるようにして」）：取付を全部なくし、取付だけの行は出さず、経費は自動で出さない。
  // メーカーごとに配送費などが定価に入ったり入らなかったりするので、経費は要るときに手で足す（ユーザー）。製作用の見積では元から取付が無いので関係ない
  function hanbaiOf(M, kubun) { return M.opt.use !== 'sei' && !!(M.hanbai || {})[JSON.stringify(kubun)]; }
  function keihiRan(M, g, saisho) {
    var K = M.keihi, koji = g.rows.filter(function (x) { return x.sec !== '経費'; }); if (!K || !K.on || !koji.length || hanbaiOf(M, g.kubun)) return [];   // 販売のみの段は経費を自動で出さない（要るときは手で足す）
    var d = ritsuOf(K), te = {}, base = 0, tori = 0; g.rows.forEach(function (x) { if (x.sec === '経費') te[x.name] = 1; }); koji.forEach(function (x) { base += x.kin; tori += x.kTori; });
    function gyo(n, jun, jido, kin, unit, qty, tan) {
      var k = (K.kin || {})[g.key + '|' + n], t = jido.how === 'dai' ? null : num(k); jido.moto = kin; if (t != null) kin = t;
      return { id: 'K' + JSON.stringify([g.kubun, n]), kubun: g.kubun, sec: '経費', name: n, spec: '', unit: unit || '式', raw: qty == null ? 1 : qty, qty: qty == null ? 1 : qty, status: kin == null ? 'nashi' : 'ok', nai: kin == null ? 'dai' : '', why: kin != null ? '' : jido.how !== 'dai' ? '率を入れてください。使わないときは ' + (jido.how === 'ritsu' ? '金額に 0' : '0') : jido.dai == null ? '運賃の台数を入れてください。取りに来てもらうときは 0' : '運賃の1台の金額を入れてください',
        sei: tan == null ? kin : tan, tori: null, kSei: kin || 0, kTori: 0, kin: kin || 0, g: null, free: null, q: null, need: {}, slot: {}, note: [], from: [], uchi: [], jun: jun, jido: jido, teK: t != null, off: kin === 0 };
    }
    if (M.opt.use === 'sei') {
      if (te[UNCHIN] || te['運送費']) return [];
      if (d.un.how === 'ritsu') return [gyo(UNCHIN, 0, { how: 'ritsu', r: d.un.r, base: base }, d.un.r == null ? null : up4(base * d.un.r / 100))];
      var n = num((K.dai || {})[g.key]); if (n == null && !saisho) n = 0;
      return [gyo(UNCHIN, 0, { how: 'dai', tan: d.un.tan, dai: n }, n == null || n > 0 && d.un.tan == null ? null : Math.round(n * d.un.tan), '台', n == null ? 0 : n, d.un.tan)];
    }
    return KEIHI.map(function (n, i) {
      if (te[n]) return null; var r = d.r[n], hou = n === '法定福利費', j = { how: 'koji', r: r, base: hou ? tori : base, hou: hou };   // 同じ名前の行を手で入れてあれば、手の方を使う（2回出さない）
      var v = r == null ? null : hou ? Math.round(tori * r / 100 + 1e-6) : up4(base * r / 100); if (n === '諸経費' && r > 0) { j.hasu = up4(base) - base; v += j.hasu; }
      return gyo(n, i, j, v);
    }).filter(Boolean);
  }
  /* 附帯工事の自動（2026-12-22 ユーザー「工事ごとに自動で出して、振止とホールインアンカーにチェック」「他にもあったでしょ」）
     らくらくと同じ：段（工事区分・区分・系統）ごとに、ダクトの㎡ｍ数を切り上げた数量で、単価表「附帯工事」の㎡の行を出す（田中小学校の見積書で 29.33→30㎡、283.66→284㎡）
     2026-12-22 ユーザー「附帯工事は「販売のみ」のところに移動」「同じ段だけど分けてね」「販売のみにした時は表示しないようにして」→ 段ごとに別々のチェック
     M.futai＝{ h: 初めのチェック, d: { 段のキー: { 下の id: 1 } } }。d に無い段は h。前の形（{ id: 1 } だけ。Ver.20261222-03）は全部の段に同じ。無い＝前からの見積は自動にしない。工事用だけ（製作用・販売のみの段は出さない）。同じ物を拾い・手拾いで入れてある段は、そちらを使う */
  var FUTAI = [{ id: '振止金物', kj: '振止金物' }, { id: 'ホールインアンカー', kj: 'アンカー打設費ホールインアンカー' }, { id: 'ボルトアンカー', kj: 'アンカー打設費ボルトアンカー' }, { id: '耐震金物', kj: '耐震金物' },
    { id: '防振吊', kj: '防振吊' }, { id: '高所作業 5m', kj: '高所作業', sz: '5m' }, { id: '高所作業 7m', kj: '高所作業', sz: '7m' }, { id: 'インサート・箱入れ工事', kj: 'インサート・箱入れ工事' }];
  var FUTAI_HAJIME = { '振止金物': 1, 'ホールインアンカー': 1 };
  function futaiOf(M, key) { var f = M.futai; if (!f) return {}; if (!f.d && !f.h) return f; return (f.d || {})[key] || f.h || {}; }   // その段でチェックしてある物
  // ㎡ｍ数（らくらくと同じ物だけ）：角ダクト・ボックス・チャンバー・実管の㎡、丸の直管・フレキは 長さ×まわり（小数2けたに切り上げ）、箱・フードは 1台の面積（1㎡に満たなくてもそのまま）×台数
  function menseki(x) {
    if (x.seal || x.free || x.sec === '経費') return 0; if (x.men) return (x.men.jitsu != null ? x.men.jitsu : x.men.m2) * x.qty;
    if (x.unit === '㎡') return /^(角ダクト|ボックス・チャンバー|実管ダクト)工事$/.test(x.sec) ? x.qty : 0;
    var d = /^(スパイラルダクト|フレキ)工事$/.test(x.sec) && x.unit === 'm' ? num(x.g && x.g.D || x.q && x.q.s && x.q.s[0]) : 0; return d > 0 ? Math.ceil(Math.PI * d / 10 - 1e-9) / 100 * x.qty : 0;
  }
  var TSUGI_R = 1.2;   // 同上継手類の率の初め（らくらくの見積でいちばん多かった率）
  // 機器の定価から型番で選べる段（2026-12-19 ユーザー「制気口・ダンパーの行でも型番で選べる」。kiki.js）
  var KIKI_SEC = ['機器類工事', '制気口工事', 'ダンパー工事'];
  function kikaku(k, fz) { return [fz ? '' : k.mk, k.kt || k.nm, k.kt ? '' : k.sz].filter(Boolean).join(' '); }   // 見積書の規格：メーカーと型番（型番の無い制気口は 名前と大きさ）。付帯品はメーカーを出さない（2026-12-21 ユーザー「付帯品にメーカー名は不要」）
  function kikiOk(x) { return !x.free && !x.jido && KIKI_SEC.indexOf(x.sec) >= 0; }
  var SHI = '御社支給';   // 工事だけ：物の金額の所に「御社支給」と出し、取付費は残す（2026-12-12 ユーザー決定）。製作用と経費では効かない（印は残り、工事用に戻すと出る）
  function shin(key) { return { app: 'hajiite-mitsu', ver: 1, han: A.HAN, key: key || 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), opt: { use: 'koji', flex: 'アルミ二重フレキ', tanka: 'hyo', tsugi: 'ritsu' }, wari: {}, kake: { mono: {}, tori: {} }, keihi: { on: true, r: null, un: null, kin: {}, dai: {} }, futai: { h: Object.assign({}, FUTAI_HAJIME), d: {} }, zou: {}, kyaku: null, jikko: { r: null, tan: null, te: {}, kin: {} }, over: {}, all: {}, te: {}, tasu: [], betsu: [], omosa: {}, kotei: {}, sho: {}, jun: {}, hanbai: {}, sakusei: null, at: 0 }; }   // sakusei＝作った人 { name, uid }（見積書の担当。2026-12-23 ユーザー「担当者は作成者で」）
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
    if (g.kind === 'jikan') return 'jikan|' + (g.maru ? 1 : 0);
    if (g.kind === 'menseki') return ['menseki', g.name, g.spec, g.material].join('|');
    if (g.kind === 'sunpo') return 'sunpo|' + JSON.stringify([g.kj, g.ik, g.zs, g.kh, g.inn, g.uchi, g.s]);
    return 'hin|' + norm(g.name);
  }
  function yobi(g) {   // 単価がまだ決まらない行の [品名, 規格]
    if (g.kind === 'rect') return [(g.tan ? '短管 ' : '角ダクト ') + g.material + '（' + String(g.spec).replace(/（要領書.*?）/, '') + '）', g.thick == null ? '板厚なし' : g.thick + 't'];
    if (g.kind === 'round') return ['丸ダクト ' + g.material + '（' + String(g.spec).replace(/（要領書.*?）/, '') + '）', g.D + 'φ'];
    if (g.kind === 'flex') return [g.fk || (g.insul ? '保温フレキ' : 'アルミ二重フレキ'), g.D + 'φ'];   // 保温フレキとアルミ二重フレキは別の物（2026-12-23 ユーザー）
    if (g.kind === 'sunpo') return [String(g.kj), g.s.join('×')];
    if (g.kind === 'hyo') return [String(g.q.kj), (g.q.s || []).filter(Boolean).join('×')];
    return [String(g.name).replace(/^ダンパー\s*/, ''), g.size || ''];
  }

  // 掛率を掛けたあとの端数：らくらくの単価表と同じ（種類ごとに 10円・50円・100円で切り上げ。元の30本の「左数値」の欄で確かめた 2026-12-12）
  var HASU = { '角ダクト': 100, 'キャンバス': 100, 'チャンバー': 100, '消音エルボ': 100, 'ダンパー取付': 100, '器具類取付': 100, '機器類取付': 100, 'ボックス': 50, '実管ダクト': 50, '角丸': 50, 'SUS金網': 50, '点検口類': 50, '撤去工事': 50 };
  // 工事用も製作用も同じ端数（2026-12-14 ユーザー決定。元の製作用の表は一部ちがっていた）
  function hasu(table, from) { return /ダクト機器類取付工事/.test(from || '') ? 50 : HASU[table] || 10; }
  function kakeru(g, r, step, men, gm) {   // 原価 g × 掛率 r。寸法×台数の物は、㎡の単価を出してから1台に直す（単価表と同じ順）
    var f = function (v) { return Math.ceil(v * r / step - 1e-6) * step; };
    return men ? Math.round(f(gm) * men.m2 / 10 + 1e-9) * 10 : f(g);
  }
  // 客先の掛率：種類（段）に入っていればそれ、空なら全体。どちらも無ければ null
  function kakeOf(M, k, sec) { var w = (M.kake || {})[k] || {}, a = num(w[sec]), b = num(w['']); return a > 0 ? a : b > 0 ? b : null; }

  // 控えた単価（kotei）を先に見る単価表
  function qkey(q) { return JSON.stringify(['use', 'table', 'kj', 'ik', 'zs', 'kh', 'inn', 'uchi', 's', 'round', 'by'].map(function (k) { return k === 's' ? (q.s || []).map(function (v) { return v == null ? '' : String(v); }) : q[k] == null || q[k] === false ? '' : String(q[k]); })); }
  function Hikae(tk, kotei) { this.tk = tk; this.ix = tk.ix; this.kotei = kotei || {}; }
  Hikae.prototype.rows = function (a, b, c) { return this.tk.rows(a, b, c); };
  // 単価表に無い物へ手で単価を入れた行は「無かった」ことも控える（nkey。段ごと）。控えないと、あとで単価表に同じ物が増えたとき、品名が変わって手で入れた単価が消え、承認した見積の金額まで変わる（2026-12-30 運営の通しで見つけた）
  function nkey(kb, q) { return 'N' + JSON.stringify(kb || []) + qkey(q); }
  Hikae.prototype.find = function (q, kb) { var n = kb && this.kotei[nkey(kb, q)]; if (n) return { found: false, why: n.why }; var k = this.kotei[qkey(q)], f; if (!k) return this.tk.find(q); k = JSON.parse(JSON.stringify(k)); if (k.gy) { delete k.gy; f = this.tk.find(q); if (f.found) k.genka = f.genka; } return k; };   // gy＝「原価を読み直す」の印（単価は控えのまま、原価だけ今の原価表にする）

  /* 見積の表を作る。C＝拾いの計算（calc.js）、tk＝単価表、ds＝縮尺の入った図面、items＝拾い、koujiList＝工事区分の並び
     返り：{ groups:[{ kubun, name, sub, secs:[{ name, rows, sei, tori, kei }], kei, nokori }], kei, nokori, kotei } */
  function tsukuru(C, tk, M, ds, items, koujiList) {
    var R = tsukuru1(C, tk, M, ds, items, koujiList), k2 = {}, n = 0;   // 手で入れた単価を消した行は、「無かった」の控えを外して、今の単価表で出し直す
    Object.keys(M.kotei || {}).forEach(function (k) { if (R.nTukau[k] && !R.kotei[k]) n++; else k2[k] = M.kotei[k]; });
    if (n) R = tsukuru1(C, tk, Object.assign({}, M, { kotei: k2 }), ds, items, koujiList);
    var hoka = M.opt.use === 'sei' ? 'koji' : 'sei';   // 工事用⇔製作用を切り替えて戻しても、控えた単価のまま（前は切り替えると控えが消え、今の単価表の金額になった。2026-12-30）
    Object.keys(k2).forEach(function (k) { if (!R.kotei[k] && k.replace(/^N\[(?:"(?:[^"\\]|\\.)*",?)*\]/, '').indexOf('["' + hoka + '"') === 0) R.kotei[k] = k2[k]; });
    return R;
  }
  function tsukuru1(C, tk, M, ds, items, koujiList) {
    var gs = C ? A.matomeru(C, ds, items, { han: M.han, sei: M.opt.use === 'sei' }) : [], free = [], opt = M.opt, sei = opt.use === 'sei', gm2 = opt.tanka === 'genka', src = {};
    gs = gs.filter(function (g) { return g.qty > 0; });   // 拾いで線を全部消した部材（数が0）は、見積に出さない（2026-12-22 ユーザー「拾いった部材を消しても見積では０で残ってる」）
    gs.forEach(function (g) { src[g.key] = { hiroi: true }; });
    M.tasu.forEach(function (t) {
      if (t.free) { free.push(t); return; }
      var g = Object.assign({}, t.g, { key: 'te:' + t.id, kubun: t.kubun }); gs.push(g); src[g.key] = { te: t };
    });
    var over = {}, gm = {};
    gs.forEach(function (g) { gm[g.key] = g; over[g.key] = Object.assign({}, M.all[onaji(g)], M.over[g.key]); over['ダクトシール' + JSON.stringify(g.kubun)] = M.all.seal || {}; });
    var hk = new Hikae(tk, M.kotei), ate = new A.Ate(hk, { use: opt.use, flex: opt.flex, over: over, genka: gm2, han: M.han || 1 });
    var out = ate.zenbu(gs), by = {}, jun = [];
    out.forEach(function (o) { var k = o.key; if (!by[k]) { by[k] = []; jun.push(k); } by[k].push(o); });

    var rows = {}, order = [], kotei = {}, nTukau = {};
    function ire(x) {   // 同じ品名・規格・単価は1行にまとめる
      var base = JSON.stringify([x.kubun, x.sec, x.kName || x.name, x.spec, x.unit].concat(x.shiH ? ['支給'] : [])), id = base, i = 1;   // 拾いで支給品にした物は、ほかの物と1行にしない
      if (x.status !== 'ok') { while (rows[id]) id = base + '#' + (++i); }
      else while (rows[id] && !(rows[id].status === 'ok' && rows[id].sei === x.sei && rows[id].tori === x.tori && rows[id].gSei === x.gSei && rows[id].gTori === x.gTori)) id = base + '#' + (++i);
      if (rows[id]) { rows[id].raw = r2(rows[id].raw + x.raw); if (x.cl) rows[id].cl = rows[id].cl.concat(x.cl); if (x.ima) { rows[id].ima.sei += x.ima.sei; rows[id].ima.tori += x.ima.tori; } rows[id].uchi = rows[id].uchi.concat(x.uchi); rows[id].ref = (rows[id].ref || []).concat(x.ref || []); rows[id].note = rows[id].note.concat(x.note.filter(function (n) { return rows[id].note.indexOf(n) < 0; })); return; }
      x.id = id; rows[id] = x; order.push(x);
    }
    function ikko(k) {   // 単価を当てた1つの物を、見積の行にする
      var l = by[k], a = l[0], g = gm[k] || null, hb = hanbaiOf(M, a.kubun), t = l.find(function (o) { return o.sub === '取付'; }), bad = l.filter(function (o) { return o.status !== 'ok' && !(hb && o !== a && o.sub === '取付'); });
      var q = a.q || (g && g.q), sec = q && (TSEC[q.table] || T.JSEC && q.table === '自社の品物' && T.JSEC[norm(q.kj)]) || (g ? (g.table && TSEC[g.table] ? TSEC[g.table] : g.kind === 'rect' ? '角ダクト工事' : g.kind === 'round' ? 'スパイラルダクト工事' : g.kind === 'flex' ? 'フレキ工事' : TAB[g.tab] || 'ダクト附帯工事') : '角ダクト工事');
      if (g && /^(dother|haikan|hoon|other):/.test(g.tab)) sec = secShu(g.tab);
      var h = a.hyoji || [], yb = g ? yobi(g) : [a.name, ''], nm = moji(h[0]), sp = moji(h[1]);
      if (!nm) { nm = yb[0]; sp = yb[1]; }
      else if (!sp && q) sp = (q.s || []).filter(function (v) { return v != null && v !== ''; }).join('×') || (q.inn ? q.inn + 't' : '');   // 規格の文字が無い物は、サイズか板厚を出す（サイズちがいが1行にまとまらないように）
      var x = { kubun: a.kubun, sec: sec, name: nm, spec: sp, unit: a.unit, raw: a.qty, g: g, seal: a.sub === 'シール', q: q || null, q2: t && t.q || null, status: bad.length ? (bad.some(function (o) { return o.status === 'erabu'; }) ? 'erabu' : 'nashi') : 'ok', why: bad.map(function (o) { return o.why && o !== a && o.sub === '取付' ? '取付：' + o.why : o.why; }).filter(Boolean).join('／'), need: {}, slot: {}, note: [], from: l.map(function (o) { return o.from; }).filter(Boolean), sei: null, tori: null,
        namae: a.namae || null, shiH: !!(g && g.tk && String(g.tk).split('・').indexOf('支給') >= 0), ref: g && g.ref ? g.ref.slice() : [], uchi: [{ te: src[k] && src[k].te || null, g: src[k] && src[k].hiroi ? g : null, qty: a.qty, unit: a.unit, spec: g ? (g.kind === 'rect' ? yb[0] + ' ' + yb[1] : yb.join(' ')) : '', kosu: a.kosu || 0 }] };
      l.forEach(function (o) { Object.assign(x.need, o.need || {}); Object.assign(x.slot, o.slot || {}); x.note = x.note.concat(o.note || []); });
      var pa = a.mitsumori || {}, pt = t ? t.mitsumori || {} : pa;
      x.men = a.men || null; x.sei = pa.seisaku || null; x.tori = sei || hb || a.noTori ? null : pt.toritsuke || null; x.hb = hb;
      if (x.status !== 'ok') { x.sei = a.status === 'ok' ? x.sei : null; x.tori = (t || a).status === 'ok' ? x.tori : null; }
      x.mono = !!a.mono;   // 版5：メーカー品。物の単価が空白でも決まり、取付は見積書の「同上取付費」に入る
      var cg = a.genka || {}, ct = (t || a).genka || {}; x.iruS = !!a.iruS; x.iruT = !hb && !!(t || a).iruT; x.cl = [[a.qty, cg.seisaku > 0 ? cg.seisaku : null, !sei && !hb && !a.noTori && ct.toritsuke > 0 ? ct.toritsuke : null]];
      x.maruT = !!(q && q.table === '丸ダクト' && norm(q.kj) !== norm('直管')); x.maruC = !!(q && q.table === '丸ダクト' && norm(q.kj) === norm('直管'));   // 丸ダクトの継手・直管（同上継手類で使う）   // 実行予算の原価（見積の出し方に関係なく控える）
      if (gm2) {   // 原価と、どちらが要るか。単価は行をまとめたあとで出す（下）。ima＝今の単価表での金額（掛率の目安に使う）
        var ot = t || a, gs1 = a.status === 'ok' && a.genka && a.genka.seisaku > 0 ? a.genka.seisaku : null, gt1 = ot.status === 'ok' && ot.genka && ot.genka.toritsuke > 0 ? ot.genka.toritsuke : null;
        x.gSei = x.iruS ? gs1 : null; x.gTori = x.iruT ? gt1 : null;
        x.hS = hasu(a.q && a.q.table, a.from); x.hT = hasu(ot.q && ot.q.table, ot.from);
        x.hyo = { sei: x.sei, tori: x.tori }; x.ima = { sei: (x.sei || 0) * a.qty, tori: (x.tori || 0) * a.qty }; x.sei = x.tori = null;
      }
      l.forEach(function (o) { if (o.nai && o.q) { var nk = nkey(o.kubun, Object.assign({ use: opt.use }, o.q)); nTukau[nk] = 1; (x.nq = x.nq || []).push([nk, o.why]); } });
      l.forEach(function (o) { if (o.status === 'ok' && o.q) { var kk = qkey(Object.assign({ use: opt.use }, o.q)); if (!kotei[kk]) kotei[kk] = kompakt(hk.find(Object.assign({ use: opt.use }, o.q))); } });
      // 手拾い入力で選んだ型番（2026-12-20 ユーザー「手拾い入力で型番と掛率まで入れる形で」）。規格に型番を入れてから まとめるので、型番がちがう物は別の行になる
      var tt = src[k] && src[k].te; if (tt && tt.kiki && KIKI_SEC.indexOf(sec) >= 0) { x.teKi = { kiki: tt.kiki, kgr: tt.kgr, kur: tt.kur }; x.spec = kikaku(tt.kiki); }
      // 機番と付帯品（2026-12-20 ユーザー「住友の明細を参考に。図面の機番と型式名と機能を表示し、その下に付帯品」。手拾い入力の機器だけ）
      if (tt && KIKI_SEC.indexOf(sec) >= 0 && String(tt.kiban || '').trim()) { x.kiban = String(tt.kiban).trim(); x.kName = x.kiban + ' ' + x.name; x.name = x.kiban + '　' + x.name; x.nara = [x.kiban, 0, 0]; }
      x.chokkan = !!(g && g.kind === 'round'); ire(x);
      if (tt && KIKI_SEC.indexOf(sec) >= 0 && tt.fuzoku && tt.fuzoku.length) tt.fuzoku.forEach(function (f, i) { var y = fzGyo(tt, f, i, sec, a.qty, x); if (y) ire(y); });
      if (gm[k] && gm[k].futai) { x.futai = gm[k].futai; x.note.push('自動：この工事の㎡ｍ数 ' + gm[k].futai.m2 + '㎡ を切り上げた数量'); }
    }
    jun.forEach(ikko);
    free.forEach(function (t) {
      var f = t.free; ire({ kubun: t.kubun, sec: SEC.indexOf(f.sec) >= 0 ? f.sec : 'ダクト附帯工事', name: f.name, spec: f.spec || '', unit: f.unit || '式', raw: num(f.qty) || 0, g: null, free: t, q: null, status: num(f.sei) == null && num(f.tori) == null && !f.moji ? 'nashi' : 'ok', why: '金額が入っていません', need: {}, note: [], from: [], sei: num(f.sei), tori: sei || hanbaiOf(M, t.kubun) ? null : num(f.tori), hb: hanbaiOf(M, t.kubun), moji: f.moji || '', uchi: [{ te: t, qty: num(f.qty) || 0, unit: f.unit || '式', spec: '', kosu: 0 }] });
    });
    // 手で直した単価・金額の代わりの文字（御社支給など）
    function kime(x) {
      var t = M.te[x.id], w = wariOf(M, x.sec), mo = (x.free ? x.moji : t && t.moji) || '', kT = x.teKi ? Object.assign({}, x.teKi, t || {}) : t;   // kT＝手拾い入力の型番・掛率に、見積で直した所を重ねた物
      // 機器の定価から選んだ型番（M.te[id].kiki）。原価＝仕入れの金額（kg）か 定価×掛率（kgr、1円に丸める）。売値の掛率（kur）は 定価×掛率 を10円に切り上げ。売値の金額は今までの te.sei
      if (kT && kT.kiki && kikiOk(x)) {
        var kt0 = num(kT.kiki.te), kg = num(kT.kg) != null ? num(kT.kg) : kt0 != null && num(kT.kgr) > 0 ? Math.round(kt0 * num(kT.kgr) + 1e-6) : null;
        x.kiki = kT.kiki; x.spec = kikaku(kT.kiki, x.fz); if (!x.fz) x.kino = moji(kT.kiki.sei || ''); x.kiGen = kg; x.kiUri = kt0 != null && num(kT.kur) > 0 ? Math.ceil(kt0 * num(kT.kur) / 10 - 1e-6) * 10 : null;   // kino＝機能（定価表の性能。2026-12-20 ユーザー「定価表の性能だけ」）
        if (kg != null) { x.cl = (x.cl || [[x.raw, null, null]]).map(function (c) { return [c[0], kg, c[2]]; }); if (gm2) { x.gSei = kg; x.iruS = true; x.hS = 10; } }   // 物の端数は10円（機器類取付の100円は取付の決まり）
      }
      // 拾いで「支給品」にした物も御社支給（2026-12-17 ユーザー「拾い・見積どちらで選んでも御社支給にして」）。見積でほかの文字を選んだらそちら
      x.shi = (mo === SHI || !!x.shiH && !mo) && !sei && !x.hb && x.sec !== '経費'; if (mo === SHI) mo = ''; x.moji = mo;
      x.refOk = !x.free && !!(x.ref && x.ref.length) && x.ref.every(function (r) { return !!r[1]; });   // 見積で御社支給を選ぶと、拾いの支給品にも付けられる行
      var kk = gm2 && !x.free && (x.status === 'ok' || x.shi && x.gTori != null);
      var zs = zouShu(x), zb = zs ? zouOf(M, JSON.stringify(x.kubun), zs) : 1; x.zou = zb !== 1 ? { bai: zb, raw: x.raw } : null;
      x.qty = ceil(zb !== 1 ? Math.round(x.raw * zb * 1e6) / 1e6 : x.raw, x.unit); if (x.zou) x.note.push('数の割増 ×' + zb + '（拾い ' + x.raw + x.unit + ' × ' + zb + ' を切り上げ）'); if (x.cl) { x.cS = heikin(x, 1); x.cT = heikin(x, 2); }
      if (kk) {
        x.kyaku = { rs: kakeOf(M, 'mono', x.sec), rt: kakeOf(M, 'tori', x.sec) };   // 客先の掛率。この行だけ変えた掛率（te.rs・te.rt）があればそちら
        var jido = function (rs, rt) { return { sei: x.gSei != null && rs ? kakeru(x.gSei, rs, x.hS, x.men, x.men && x.men.gSei) : null, tori: x.gTori != null && rt ? kakeru(x.gTori, rt, x.hT, x.men, x.men && x.men.gTori) : null }; }, m0 = jido(x.kyaku.rs, x.kyaku.rt);
        x.rS = t && num(t.rs) > 0 ? num(t.rs) : x.kyaku.rs; x.rT = t && num(t.rt) > 0 ? num(t.rt) : x.kyaku.rt; var m1 = jido(x.rS, x.rT); x.sei = m1.sei; x.tori = m1.tori;
      }
      if (w !== 1 && x.tori && !x.free) { x.wari = { bai: w, moto: x.tori }; x.tori = Math.round(x.tori * w + 1e-6); }
      x.moto = { sei: kk ? m0.sei : x.sei, tori: kk ? (m0.tori && w !== 1 ? Math.round(m0.tori * w + 1e-6) : m0.tori) : x.tori, status: x.status, qty: x.qty };
      if (t && !x.free && num(t.qty) > 0) { x.qty = r2(num(t.qty)); x.naoshi = x.teQ = true; }
      if (t) { if (num(t.sei) != null) x.sei = num(t.sei); if (num(t.tori) != null && !sei && !x.hb) { x.tori = num(t.tori); x.wari = null; } if (num(t.sei) != null || num(t.tori) != null && !x.hb || mo) { x.status = 'ok'; x.naoshi = true; }
        x.teS = num(t.sei) != null; x.teT = num(t.tori) != null && !sei && !x.hb; x.teRs = !x.teS && num(t.rs) > 0; x.teRt = !x.teT && num(t.rt) > 0; if (kk && (x.teRs || x.teRt)) x.naoshi = true;
      }
      if (x.kiki) { x.naoshi = true; if (x.kiUri != null && !(t && num(t.sei) != null)) { x.sei = x.kiUri; x.status = 'ok'; x.teS = true; x.teRs = false; } }
      if (x.fz && !x.kiki && x.fzSei != null && !(t && num(t.sei) != null)) { x.sei = x.fzSei; x.status = 'ok'; x.teS = true; x.teRs = false; }   // 手で打った付帯品の単価
      if (kk && !x.moji) {   // 要るのに出せない所があれば止める：原価が空・掛率が空
        var ns = !x.shi && x.iruS && x.sei == null, nt = x.iruT && x.tori == null, gn = [ns && x.gSei == null ? '製作（材料）' : '', nt && x.gTori == null ? '取付' : ''].filter(Boolean), kn2 = [ns && x.gSei != null ? '物' : '', nt && x.gTori != null ? '取付' : ''].filter(Boolean);
        x.naiS = ns; x.naiT = nt;
        if (ns || nt) { x.status = 'nashi'; x.nai = gn.length ? 'genka' : 'kake'; x.why = [gn.length ? '原価表の' + gn.join('と') + 'の原価が空です。この見積の単価を入れてください' : '', kn2.length ? '客先の掛率（' + kn2.join('・') + '）が入っていません' : ''].filter(Boolean).join('／'); }
      }
      if (x.shi) {   // 支給の物：物の単価は無し。取付の単価が分からないまま0円にしない（取付も無いなら 0 を入れてもらう）
        x.sei = null; x.teS = x.teRs = false; x.naoshi = x.naoshi || !x.free;
        if (x.tori != null) x.status = 'ok';
        else if (!x.nai) { x.status = x.moto.status === 'erabu' ? 'erabu' : 'nashi'; x.naiT = true; if (x.status === 'nashi') { x.nai = 'tori'; x.why = '取付の単価が分かりません。取付の単価を入れてください（取付もしないときは 0）'; } }
      } else if (x.free && !mo && x.sei == null && x.tori == null) x.status = 'nashi';
      var ok = x.status === 'ok' && !x.moji; x.kSei = ok ? Math.round((x.sei || 0) * x.qty + 1e-6) : 0; x.kTori = ok ? Math.round((x.tori || 0) * x.qty + 1e-6) : 0; x.kin = x.kSei + x.kTori;
    }
    order.forEach(kime);
    // 附帯工事の自動（上の FUTAI）。㎡ｍ数は、拾い・手拾いの行の数量が決まってから段ごとに数える
    var dm = {}, dl = [], aru = {}, n0 = jun.length, o0 = order.length;   // dm＝段ごとの㎡ｍ数（段の見出しにも出す）
    if (!sei) {
      order.forEach(function (x) {
        var k = JSON.stringify(x.kubun); if (!dm[k]) { dm[k] = { kubun: x.kubun, m2: 0 }; dl.push(k); } dm[k].m2 += menseki(x);
        var q1 = x.q || x.namae; if (q1 && q1.table === 'ダクト附帯') aru[k + '|' + norm(q1.kj) + '|' + ((q1.s || [])[3] || '')] = 1;   // 同じ物を拾い・手拾いで入れてある
      });
      var fg = [];
      dl.forEach(function (k) {
        var d = dm[k], m2 = r2(d.m2), fz = futaiOf(M, k); if (!(m2 > 0) || hanbaiOf(M, d.kubun)) return;
        FUTAI.forEach(function (f) { if (!fz[f.id]) return;
          if (aru[k + '|' + norm(f.kj) + '|' + (f.sz || '')]) return;
          var g = { key: 'fu:' + JSON.stringify([d.kubun, f.id]), kind: 'hyo', kubun: d.kubun, q: { table: 'ダクト附帯', kj: f.kj, s: ['', '', '', f.sz || ''] }, unit: '㎡', qty: m2, ref: [], futai: { id: f.id, m2: m2 } };
          gm[g.key] = g; over[g.key] = Object.assign({}, M.over[g.key]); src[g.key] = {}; fg.push(g);
        });
      });
      if (fg.length) ate.zenbu(fg).forEach(function (o) { var k = o.key; if (!by[k]) { by[k] = []; jun.push(k); } by[k].push(o); });
      jun.slice(n0).forEach(ikko); order.slice(o0).forEach(kime);
    }
    // 同上継手類（工事用で「直管×率」を選んだとき。2026-12-17 ユーザー「継手を直管の資材金額×率で同上継手類」。取付費は入れない）
    // 継手の行は出さず、工事区分・区分・系統ごとに 直管の製作の金額 × 率 を10円単位で切り上げた1式を、スパイラルダクト工事に足す（らくらくと同じ）。原価も直管の原価 × 率
    // 販売のみの段：取付だけの行（附帯工事・撤去など、物の無い行）は出さない（2026-12-20 ユーザー）
    var nuki = {}; order = order.filter(function (x) { if (x.hb && x.sec !== '経費' && !x.moji && x.sei == null && (x.free || !x.iruS && !x.mono)) { nuki[JSON.stringify(x.kubun)] = x.kubun; return false; } return true; });
    if (!sei && opt.tsugi === 'ritsu') {
      var tr = num(opt.tsugiR) > 0 ? num(opt.tsugiR) : TSUGI_R, tb = {}, tl = [];
      order = order.filter(function (x) { return !x.maruT; });
      order.forEach(function (x) { if (!x.maruC || x.status !== 'ok' || x.moji) return; var k = JSON.stringify(x.kubun); if (!tb[k]) { tb[k] = { kubun: x.kubun, sei: 0, gen: 0, genOk: true }; tl.push(k); } tb[k].sei += x.kSei; if (x.cS != null) tb[k].gen += x.cS * x.qty; else if (!x.shi) tb[k].genOk = false; });
      tl.forEach(function (k) {
        var b = tb[k], nr = tr == null, kin = nr ? null : Math.ceil(b.sei * tr / 10 - 1e-7) * 10, gen = !nr && b.genOk && b.gen > 0 ? Math.round(b.gen * tr) : null;
        order.push({ id: 'T' + k, kubun: b.kubun, sec: 'スパイラルダクト工事', name: '同上継手類', spec: '', unit: '式', raw: 1, qty: 1, status: nr ? 'nashi' : 'ok', nai: nr ? 'ritsu' : '', why: nr ? '直管に掛ける率を入れてください' : '', sei: kin, tori: null, kSei: kin || 0, kTori: 0, kin: kin || 0, g: null, free: null, q: null, need: {}, slot: {}, note: [], from: [], uchi: [], ref: [],
          jido: { how: 'tsugi', r: tr, base: b.sei, moto: kin }, iruS: true, iruT: false, cl: [[1, gen, null]], cS: gen, cT: null, off: kin === 0 });
      });
    }
    order.forEach(function (x) { var t = x.nq && M.te[x.id]; if (t && (num(t.sei) != null || num(t.tori) != null || t.moji || t.kiki)) x.nq.forEach(function (n) { kotei[n[0]] = { found: false, why: n[1] }; }); });
    // 工事区分・区分・系統ごとに分ける
    var G = {}, gl = [], kl = koujiList || [];
    function dan(kb) { var k = JSON.stringify(kb); if (!G[k]) { G[k] = { key: k, kubun: kb, name: kb[0] || '（工事区分なし）', sub: [kb[1], kb[2]].filter(Boolean).join('　'), rows: [], hb: hanbaiOf(M, kb) }; gl.push(G[k]); } return G[k]; }
    order.forEach(function (x) { dan(x.kubun).rows.push(x); });
    gl.forEach(function (gr) { gr.fuM2 = dm[gr.key] ? r2(dm[gr.key].m2) : 0; gr.fu = futaiOf(M, gr.key); });   // 段の見出しの附帯工事のチェック
    Object.keys(nuki).forEach(function (k) { dan(nuki[k]); });   // 取付だけの行しか無い販売のみの段も、段は残す（販売のみを外せるように）
    function kn(n) { var i = kl.indexOf(n); return n ? (i < 0 ? 998 : i) : 999; }
    var J = M.jun || {}, jk = J.kb || [], ji = function (k) { var i = jk.indexOf(k); return i < 0 ? 1e6 : i; };   // 手で並べた区分の順（工事区分の中で。2026-12-17 ユーザー「見積ごとに手で並べ替え」）
    gl.sort(function (a, b) { return kn(a.kubun[0]) - kn(b.kubun[0]) || a.kubun[0].localeCompare(b.kubun[0], 'ja') || ji(a.key) - ji(b.key) || a.sub.localeCompare(b.sub, 'ja', { numeric: true }); });
    var R = { groups: gl, kei: 0, nokori: 0, kotei: kotei, nTukau: nTukau };
    if (gm2) {   // 掛率の目安（今の単価表の金額 ÷ 原価。段ごと・全体は ''）
      R.meyasu = {}; var ms = {};
      order.forEach(function (x) {
        if (x.ima) ['', x.sec].forEach(function (s) { var o = ms[s] = ms[s] || [0, 0, 0, 0]; if (x.gSei && x.ima.sei) { o[0] += x.ima.sei; o[1] += x.gSei * x.raw; } if (x.gTori && x.ima.tori) { o[2] += x.ima.tori; o[3] += x.gTori * x.raw; } });
      });
      Object.keys(ms).forEach(function (s) { var o = ms[s]; R.meyasu[s] = { mono: o[1] ? r2(o[0] / o[1]) : null, tori: o[3] ? r2(o[2] / o[3]) : null }; });
    }
    var sai = true, kj = M.keihi && M.keihi.on; gl.forEach(function (gr) { var l = keihiRan(M, gr, sai); if (l.length) sai = false; gr.rows = gr.rows.concat(l); });
    gl.forEach(function (gr) {
      gr.kei = 0; gr.nokori = 0; gr.secs = secJun(J).map(function (s) {
        var l = gr.rows.filter(function (x) { return x.sec === s; }); if (kj && s === '経費') { l.forEach(function (x) { if (!x.jido) { var i = KEIHI.indexOf(x.name); x.jun = i >= 0 ? i : 5.5; } }); l.sort(function (a, b) { return a.jun - b.jun; }); } else { l.sort(narabi); rowJun(l, (J.row || {})[gr.key + '\u0001' + s]); }   // 手で足した経費は、諸経費と法定福利費の間
        var o = { name: s, rows: l, sei: 0, tori: 0, kei: 0 }; l.forEach(function (x) { o.sei += x.kSei; o.tori += x.kTori; if (x.status !== 'ok') gr.nokori++; }); o.kei = o.sei + o.tori; gr.kei += o.kei; return o;
      }).filter(function (s) { return s.rows.length; });
      R.kei += gr.kei; R.nokori += gr.nokori;
    });
    R.kara = gl.filter(function (g) { return !g.secs.length; }); R.groups = gl.filter(function (g) { return g.secs.length; });   // 行の無い段（販売のみで取付だけの行が消えた段）は、見積の画面にだけ出す（見積書・実行予算には出さない）
    return R;
  }
  // 1行にまとめた物の原価。単価が同じでも原価のちがう物が入ることがある（そのときは数量で割った平均）。1つでも空なら空
  function heikin(x, i) {
    var l = x.cl, a = l[0][i], q = 0, v = 0; if (l.every(function (c) { return c[i] === a; })) return a; if (l.some(function (c) { return c[i] == null; })) return null;
    l.forEach(function (c) { q += c[0]; v += c[0] * c[i]; }); x.cMaze = true; return q ? Math.round(v / q) : a;
  }
  // 取付の割増：段の数が入っていればそれ、無ければ全部の数、どちらも無ければ1倍
  /* 数の割増（2026-12-22 ユーザー「数字の割り増しの欄も作って」「角ダクト・丸ダクト・フレキのみで m と ㎡ の掛率」。らくらくは丸ダクト・フレキの長さ×1.3）
     M.zou＝{ kaku, maru, flex, d: { 段のキー: { kaku, maru, flex } } }。段に数があればそれ、無ければ上の数、どちらも無ければ1倍（初めは全部1倍）
     拾い・手拾いの数（raw）に掛けてから、段ごとに切り上げる。製作用にも掛ける。附帯工事の㎡ｍ数も割増したあとの数。一式・打ち込み・シール・見積で数を手で直した行には掛けない */
  var ZOU = [{ id: 'kaku', na: '角ダクト', sec: '角ダクト工事', unit: '㎡' }, { id: 'maru', na: '丸ダクト', sec: 'スパイラルダクト工事', unit: 'm' }, { id: 'flex', na: 'フレキ', sec: 'フレキ工事', unit: 'm' }];
  function zouShu(x) { if (x.free || x.seal || x.futai || x.jido) return null; var z = ZOU.find(function (o) { return o.sec === x.sec && o.unit === x.unit; }); return z ? z.id : null; }
  function zouOf(M, key, id) { var z = M.zou || {}, a = num(((z.d || {})[key] || {})[id]), b = num(z[id]); return a > 0 ? a : b > 0 ? b : 1; }
  function wariOf(M, sec) { var w = M.wari || {}, a = num(w[sec]), b = num(w['']); return a > 0 ? a : b > 0 ? b : 1; }
  // 並び：直管→継手、シールは最後。同じ品名はサイズ順。手で入れた一式・経費は入れた順
  // 手で並べた順（見積ごと。M.jun）：段＝sec の名前の並び（経費はいつも最後）、品目＝区分と段ごとの行の id の並び。並べていない物は、決まりの並びのまま後ろ
  /* 見積書だけ、区分・系統をまとめる（2026-12-17 ユーザー「区分ごとに分ける」「系統ごとに分ける」ボタン。両方分けたり片方だけまとめたり。経費なども合算）
     wkb・wsys が false の物をまとめる。工事区分はいつも分ける。同じ品名・規格・単位・単価の行は足して1行（単価がちがえば別の行）。
     経費は同じ名前で足して1行（台数×単価の運賃は単価が同じなら台数も足す。1式はそのまま1式）。決まっていない行・出さない行は足さずにそのまま */
  function matome(R, wkb, wsys, J) {
    if (wkb !== false && wsys !== false) return R;
    var jun = secJun(J || {}), mp = {}, gl = [];
    var tasu = function (a, b) { return a == null && b == null ? a : (a || 0) + (b || 0); }, r3 = function (v) { return Math.round(v * 1000) / 1000; };
    R.groups.forEach(function (g) {
      var kb = [g.kubun[0], wkb !== false ? g.kubun[1] : '', wsys !== false ? g.kubun[2] : ''], k = JSON.stringify(kb), n = mp[k];
      if (!n) { n = mp[k] = { key: k, kubun: kb, name: g.name, sub: [kb[1], kb[2]].filter(Boolean).join('　'), secs: [], kei: 0, nokori: 0, moto: [] }; gl.push(n); }
      n.moto.push(g.key); n.kei += g.kei; n.nokori += g.nokori;
      g.secs.forEach(function (s) {
        var t = n.secs.find(function (o) { return o.name === s.name; }), kei = s.name === '経費';
        if (!t) { t = { name: s.name, rows: [], sei: 0, tori: 0, kei: 0 }; n.secs.push(t); }
        t.sei += s.sei; t.tori += s.tori; t.kei += s.kei;
        s.rows.forEach(function (x) {
          var dai = x.jido && x.jido.how === 'dai', ts = x.jido && x.jido.how === 'tsugi';   // 同上継手類は足して1式
          if (x.status !== 'ok' || x.off) { t.rows.push(x); return; }
          var mk = JSON.stringify(kei || ts ? [x.name, x.unit, dai ? x.sei : '', x.moji || ''] : [x.name, x.spec, x.unit, x.sei, x.tori, x.moji || '', x.shi ? 1 : 0]);
          var y = t.rows.find(function (o) { return o._mk === mk; });
          if (y) { if ((!kei && !ts) || dai) y.qty = r3(y.qty + x.qty); if (ts) y.sei = (y.sei || 0) + (x.sei || 0); y.kSei = tasu(y.kSei, x.kSei); y.kTori = tasu(y.kTori, x.kTori); y.kin = tasu(y.kin, x.kin); return; }
          var c = Object.assign({}, x, { _mk: mk }), at = -1;
          if (!kei) t.rows.forEach(function (o, i) { if (o.name === x.name) at = i; });   // 同じ品名の後ろに入れる（品名が並ぶように）
          if (at >= 0) t.rows.splice(at + 1, 0, c); else t.rows.push(c);
        });
      });
    });
    var ix = function (nm) { var i = jun.indexOf(nm); return nm === '経費' ? 1e6 : i < 0 ? 1e5 : i; };
    gl.forEach(function (n) { n.secs.sort(function (a, b) { return ix(a.name) - ix(b.name); }); });
    return { groups: gl, kei: R.kei, nokori: R.nokori, kotei: R.kotei };
  }
  function secJun(J) { var l = (J.sec || []).filter(function (s) { return s !== '経費' && SEC.indexOf(s) >= 0; }); return l.concat(SEC.filter(function (s) { return l.indexOf(s) < 0; })); }
  function rowJun(l, o) { if (!o || !o.length) return; var m = l.map(function (x, i) { var j = o.indexOf(x.id); return { x: x, k: j < 0 ? 1e6 + i : j }; }); m.sort(function (a, b) { return a.k - b.k; }); m.forEach(function (y, i) { l[i] = y.x; }); }
  // 付帯品の行は品名に機番を付けない（2026-12-21 ユーザー「付帯品に機番もいらないかな」）。本体は機番と名前の間を全角1つあける（「もうちょっと離して」）。kName＝行を見分ける名前（今までと同じ。別の機器の同じ付帯品が1行にまとまらないように）
  // 付帯品の行（販売品。取付は無い。2026-12-20 ユーザー「販売品なので無しです。最終NETで機器は支給が多いので、見積段階では完全に分けたい」）
  // 数＝機器1台あたり × 台数。定価表から選んだ物は 機器と同じ掛率（仕入れ・売値）、手で打った物は 単価（売値）と 仕入れ
  function fzGyo(t, f, i, sec, dai, ki) {
    var nm = moji(f.kiki ? f.kiki.nm || f.kiki.kt : f.name), n = num(f.n); if (!nm || !(n > 0)) return null;
    var kb = ki.kiban || '', q = r2(n * (dai || 0)), sei = num(f.sei), gen = num(f.gen);
    var y = { kubun: t.kubun, sec: sec, name: nm, kName: (kb ? kb + ' ' : '') + nm, spec: f.kiki ? kikaku(f.kiki, true) : moji(f.spec), unit: f.unit || '個', raw: q, g: null, free: null, q: null, status: 'ok', why: '', need: {}, slot: {}, note: [], from: [], sei: null, tori: null,
      mono: true, iruS: true, iruT: false, cl: [[q, gen, null]], uchi: [{ te: t, fz: true, qty: q, unit: f.unit || '個', spec: '付帯品', kosu: 0 }], ref: [], fz: true, fzSei: sei, nara: [kb || ki.name, 1, i], hb: ki.hb };
    if (f.kiki) y.teKi = { kiki: f.kiki, kgr: f.kgr != null ? f.kgr : t.kgr, kur: f.kur != null ? f.kur : t.kur };
    else if (gen != null) { y.gSei = gen; y.hS = 10; }
    return y;
  }
  function narabi(a, b) {
    if (a.nara || b.nara) {   // 機番の付いた機器と付帯品：機番の順、機器の下に付帯品
      var ka = a.nara ? a.nara[0] : a.name, kc = b.nara ? b.nara[0] : b.name, c = String(ka).localeCompare(String(kc), 'ja', { numeric: true });
      if (c) return c; var o = function (x) { return x.nara ? x.nara[1] * 1000 + x.nara[2] : -1; }; if (o(a) !== o(b)) return o(a) - o(b);
    }
    function w(x) { return x.seal ? 2 : x.free ? 1 : x.jido && x.jido.how === 'tsugi' ? 0.5 : 0; }   // 同上継手類は拾った物の後ろ
    if (!!a.futai !== !!b.futai) return a.futai ? -1 : 1;   // 附帯工事の自動は段の頭に、決まった順（らくらくの見積書と同じ）
    if (a.futai) return FUTAI.findIndex(function (f) { return f.id === a.futai.id; }) - FUTAI.findIndex(function (f) { return f.id === b.futai.id; });
    if (w(a) !== w(b)) return w(a) - w(b);
    if (a.free) return 0;
    if (!!b.chokkan !== !!a.chokkan) return a.chokkan ? -1 : 1;
    return a.name.localeCompare(b.name, 'ja') || a.spec.localeCompare(b.spec, 'ja', { numeric: true });
  }
  function kompakt(f) { return { found: true, how: f.how, file: f.file, sheet: f.sheet, line: f.line, name: f.name, mitsumori: f.mitsumori, genka: f.genka, teika: f.teika, unit: f.unit, hyoji: f.hyoji, zero: f.zero, memo: f.memo || '' }; }

  var api = { ZOU: ZOU, zouOf: zouOf, zouShu: zouShu, futaiOf: futaiOf, FUTAI: FUTAI, FUTAI_HAJIME: FUTAI_HAJIME, menseki: menseki, hanbaiOf: hanbaiOf, KIKI_SEC: KIKI_SEC, kikaku: kikaku, kikiOk: kikiOk, TSUGI_R: TSUGI_R, SHI: SHI, UNCHIN: UNCHIN, kara: kara, ritsuOf: ritsuOf, shin: shin, tsukuru: tsukuru, onaji: onaji, yobi: yobi, moji: moji, num: num, ceil: ceil, SEC: SEC, KEIHI: KEIHI, qkey: qkey, wariOf: wariOf, kakeOf: kakeOf, matome: matome, secJun: secJun };
  if (node) module.exports = api; else root.HajiiteMitsu = api;
})(typeof window !== 'undefined' ? window : this);

;(window.HJ_HAN = window.HJ_HAN || {})['mitsu.js'] = 'h20270102-07t01021833';
