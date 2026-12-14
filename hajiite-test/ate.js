/* ============================================================================
 * はじいて君（見積アプリ） — 拾いを単価につなぐ部品
 * Copyright (c) 2026 エクスケアダクト. All rights reserved.
 * 社外秘。許可なく複製・改変・再配布・解析・他システムへの流用を禁じます。
 *
 * ここには単価の数字を書かない（公開のリポジトリに入るため）。
 *
 * 決まり（2026-12-12 ユーザー決定）
 *  - スライドオンの角ダクト＝アングル（FG）の単価
 *  - フレキ「保温なし」＝アルミ二重フレキを最初に当て、見積の画面で替えられる
 *  - 「亜鉛鉄板(シール付)」の角ダクト・丸ダクト＝亜鉛鉄板の単価で出し、シール代は「ダクトシール」の別の行にする（区分ごとに面積を合計。丸は 円周×長さ）
 *  - 丸ダクトの継手＝1個いくらで出す（一式・直管の何％ では出さない）
 *  - ボックス・チャンバー・フード＝1台いくらで出す。1台の単価＝面積（小数2位）×㎡単価を10円に丸めた金額。どれも1㎡未満は1㎡にする
 * 決められない物は勝手に当てず、「選ぶ」（erabu）にして、選べる物の一覧を返す
 * ========================================================================== */
(function (root) {
  'use strict';
  var T = (typeof module !== 'undefined' && module.exports) ? require('./tanka.js') : root.HajiiteTanka;
  var norm = T.norm;

  // 拾いの材質と板厚 → 単価表の材質。1.6t・1.5t は別の材質名で入っている
  var ZAI = { '亜鉛鉄板': '亜鉛引鉄板', '亜鉛鉄板(シール付)': '亜鉛引鉄板', 'ガルバリウム鋼板': 'ガルバリウム', 'ステンレス鋼板': 'SUS', '普通鋼板': null };
  function zaishitsu(m, t) {
    t = Number(t) || 0;
    if (/普通鋼板/.test(m)) return t === 1.6 ? '1.6t鋼板' : '';
    if (/ガルバ/.test(m) && t === 1.6) return '1.6tガルバ';
    if (/ステンレス|SUS/i.test(norm(m)) && t === 1.5) return '1.5tSUS';
    return Object.prototype.hasOwnProperty.call(ZAI, m) ? ZAI[m] : m;
  }

  // 仕様の名前 → 板厚基準（低圧／高圧）と工法（共板／アングル）。名前に無い物は空
  function yomu(name) {
    var n = norm(name);
    return { ik: /高圧/.test(n) ? '高圧' : (/低圧|共板Zリブ/.test(n) ? '低圧' : ''), koho: /共板/.test(n) ? '共板' : (/アングル|スライドオン|FG/.test(n) ? 'FG' : '') };
  }

  var TORI_DAMPER = { VD: 'VD･CD･MD', CD: 'VD･CD･MD', MD: 'VD･CD･MD', FD: 'FD･FVD･SFD', FVD: 'FD･FVD･SFD', SFD: 'FD･FVD･SFD' };
  function toriKigu(kj) {   // 器具の取付の表での呼び名
    var n = norm(kj).replace(/\(.*?\)/g, '');
    if (/^(VHS|VH|VS|V|HS|H)$/.test(n)) return 'ユニバーサル型';
    if (/^(C2|E2|PC|PE|AC|AE|APC)$/.test(n)) return 'アネモ';
    if (n === 'BL') return 'ブリーズカームライン';
    if (n === 'VC') return 'ベンドキャップ';
    return n;
  }
  // 「300×200×150」「250φ」→ 数字の並び
  function sizes(v) { return (String(v == null ? '' : v).normalize('NFKC').match(/\d+(?:\.\d+)?/g) || []).map(Number); }
  function r2(v) { return Math.round(v * 100 + 1e-9) / 100; }

  /* 拾いを、単価が同じ物どうしでまとめる。C は拾いの計算の部品（calc.js の HiroiCalc） */
  function matomeru(C, drawings, items) {
    var dm = {}, m = {}; drawings.forEach(function (d) { dm[d.id] = d; });
    // 付属品（ダンパー・ボックス・短管・フレキ・キャンバス・点検口）は、別の拾いとして単価を当てる（2026-12-12 なぞって君Web の部材）
    if (C.bunkai) items = items.reduce(function (a, it) { return a.concat(C.bunkai(it)); }, []);
    items.forEach(function (it) {
      var d = dm[it.drawingId]; if (!d) return;
      var q = C.itemQty(it, Number(d.scale) || 0), kb = C.kubunOf(it, d), b;
      // 付属品の短管：角ダクトの㎡に足す（2026-12-14 ユーザー決定）。仕様・材質・板厚は下で、同じ区分の角ダクトに合わせる
      if (it.oya && it.name === '短管' && it.sizeType === 'WHL') b = { kind: 'rect', tan: 1, nagate: Math.max(Number(it.W) || 0, Number(it.H) || 0), unit: '㎡', v: r2(2 * ((Number(it.W) || 0) + (Number(it.H) || 0)) * (Number(it.L) || 0) / 1e6) * (q.count || 0) };
      else if (it.kind === 'rect') b = { kind: 'rect', spec: C.specName(it), material: it.material || '', thick: C.itemThickness(it), unit: '㎡', v: q.area };
      else if (it.kind === 'round') b = { kind: 'round', spec: C.specName(it), material: it.material || '', thick: C.itemThickness(it), D: Number(it.D) || 0, unit: 'm', v: q.len };
      else if (it.kind === 'flex') b = { kind: 'flex', insul: !!it.insul, D: Number(it.D) || 0, unit: 'm', v: q.len };
      else b = { kind: 'hin', tab: C.itemTab(it), name: it.name || '', sizeType: it.sizeType || 'text', calc: it.calc || 'count', size: C.sizeText(it), W: Number(it.W) || 0, H: Number(it.H) || 0, D: Number(it.D) || 0, unit: it.unit || '個', v: it.kind === 'count' ? q.count : C.hinValue(it, q) };
      // 前からの拾いの鍵が変わらないように、有るときだけ足す
      if (it.kind === 'flex' && it.fk) b.fk = it.fk;
      if (it.kind === 'hin' && it.material) b.material = it.material;
      if (it.ik) { b.ik = it.ik; b.koho = it.koho || ''; b.thick = C.itemThickness(it); if (it.uchi) b.uchi = parseInt(it.uchi, 10) || 0; }   // 箱・丸の継手：拾いで選んだ 圧力・工法・板厚・内貼
      var tk = C.tukuText ? C.tukuText(it) : ''; if (tk) b.tk = tk;
      var v = b.v || 0; delete b.v; b.kubun = kb;
      var key = JSON.stringify(b); if (!m[key]) { m[key] = Object.assign({ key: key, qty: 0 }, b); } m[key].qty += v;
    });
    var l = Object.keys(m).map(function (k) { m[k].qty = r2(m[k].qty); return m[k]; }), omo = {};
    items.forEach(function (it) {   // 区分ごとに、いちばん面積の多い角ダクトの仕様と材質
      var d = dm[it.drawingId]; if (!d || it.kind !== 'rect') return; var k = JSON.stringify(C.kubunOf(it, d)), a = omo[k] = omo[k] || {}, n = it.spec + '|' + (it.material || ''); a[n] = a[n] || { it: it, v: 0 }; a[n].v += C.itemQty(it, Number(d.scale) || 0).area || 0;
    });
    l.forEach(function (g) {
      if (!g.tan) return; var a = omo[JSON.stringify(g.kubun)] || {}, t = Object.keys(a).map(function (n) { return a[n]; }).sort(function (p, q) { return q.v - p.v; })[0];
      var x = { kind: 'rect', spec: t ? t.it.spec : 'kyoita_low', specRows: t && t.it.specRows, specName: t ? t.it.specName : '共板 低圧', material: t ? t.it.material || '' : '亜鉛鉄板', W: g.nagate, H: g.nagate };
      g.spec = C.specName(x); g.material = x.material; g.thick = C.itemThickness(x); g.memo = t ? '短管は、同じ区分の角ダクトと同じ仕様で、㎡に足しました' : '短管は、共板・低圧・亜鉛鉄板で、㎡に足しました（同じ区分に角ダクトが無いため）';
    });
    return l;
  }

  function Ate(tanka, opt) { this.tk = tanka; this.opt = Object.assign({ use: 'koji', flex: 'アルミ二重フレキ', over: {} }, opt || {}); }

  // 単価を1つ引いて、使えるかどうかを決める。iru＝要る単価（both：製作と取付、sei：製作だけ、tori：取付だけ）
  Ate.prototype.hiku = function (g, sub, q, iru, name) {
    var sei = this.opt.use === 'sei'; if (sei && iru === 'both') iru = 'sei';
    var f = this.tk.find(Object.assign({ use: this.opt.use }, q)), o = { key: g.key, sub: sub, kubun: g.kubun, qty: g.qty, unit: g.unit, name: name, q: q, status: 'ok', why: '', note: [] };
    if (!f.found) { o.status = 'nashi'; o.why = f.why; return o; }
    var p = f.mitsumori; o.mitsumori = p; o.genka = f.genka; o.teika = f.teika; o.hyoji = f.hyoji; o.from = f.file + '／' + f.sheet + '／' + f.line + '行'; if (f.memo) o.note.push(f.memo);
    var ks = p.seisaku > 0, kt = p.toritsuke > 0, lack = [];
    if ((iru === 'both' || iru === 'sei') && !ks) lack.push('製作（材料）');
    if ((iru === 'both' || iru === 'tori') && !kt) lack.push('取付');
    if (iru === 'any' && !ks && !kt) lack.push('製作・取付');   // 機器の取付・附帯など、片方だけの単価が普通の物
    // 原価×掛率で出すとき：製作・取付のどちらが要る行か。原価が空でも、ここでは止めない（mitsu.js が「原価なし」にする）
    var c = f.genka || {}; o.iruS = iru === 'both' || iru === 'sei' || (iru === 'any' && (ks || c.seisaku > 0)); o.iruT = !sei && (iru === 'both' || iru === 'tori' || (iru === 'any' && (kt || c.toritsuke > 0))); if (this.opt.genka && (o.iruS || o.iruT)) return o;
    if (lack.length) { o.status = 'nashi'; o.why = '単価表の' + lack.join('と') + 'の単価が入っていません'; }
    return o;
  };
  function erabu(g, sub, name, need) {   // need：{ 欄: [選べる物] }（空の並び＝自分で入れる）
    return { key: g.key, sub: sub, kubun: g.kubun, qty: g.qty, unit: g.unit, name: name, status: 'erabu', why: Object.keys(need).join('・') + ' を選んでください', need: need, note: [] };
  }

  // アングルの工法。フランジの材質ごとに FG／亜鉛FG／SUSFG の行がある。単価のある行が1つならそれ、2つ以上なら選ぶ。
  // 原価×掛率で出すときは、原価のある行を先に見る（どの行にも原価が無ければ、単価のある行）
  Ate.prototype.fg = function (table, q) {
    var self = this, sei = this.opt.use === 'sei';
    function aru(ran) { return ['FG', '亜鉛FG', 'SUSFG'].filter(function (k) {
      var f = self.tk.find(Object.assign({ use: self.opt.use }, q, { table: table, kh: k })), p = f.found && f[ran]; return p && p.seisaku > 0 && (sei || p.toritsuke > 0);
    }); }
    var l = this.opt.genka ? aru('genka') : []; return l.length ? l : aru('mitsumori');
  };

  Ate.prototype.rect = function (g, ov) {
    var y = yomu(g.spec), name = (g.tan ? '短管 ' : '角ダクト ') + g.material + ' ' + (g.thick == null ? '板厚なし' : g.thick + 't'), need = {};
    var ik = ov.ik || y.ik, kh = ov.kh || y.koho, t = ov.inn || g.thick, zs = ov.zs || zaishitsu(g.material, t);
    if (t == null) need['板厚'] = [0.5, 0.6, 0.8, 1, 1.2, 1.6];
    if (!ik) need['板厚基準'] = ['低圧', '高圧'];
    if (!kh) need['工法'] = ['共板', 'FG', '亜鉛FG', 'SUSFG'];
    if (Object.keys(need).length) return erabu(g, '', name, need);
    if (!zs) return Object.assign(erabu(g, '', name, {}), { status: 'nashi', why: '単価表の普通鋼板は 1.6t だけです（拾いは ' + t + 't）' });
    var q = { table: '角ダクト', kj: '角ダクト', ik: ik, zs: zs, inn: t, kh: kh }, memo = '';
    if (kh === 'FG' && !ov.kh) {
      var c = this.fg('角ダクト', q);
      if (c.length > 1) return erabu(g, '', name, { '工法': c });
      if (c.length === 1 && c[0] !== 'FG') { q.kh = c[0]; memo = 'アングルの単価は「' + c[0] + '」の行だけにあるので、それを当てました'; }
    }
    var o = this.hiku(g, '', q, 'both', name); if (memo) o.note.push(memo); if (g.memo) o.note.push(g.memo);
    return o;
  };
  Ate.prototype.round = function (g, ov) {
    var y = yomu(g.spec), name = '丸ダクト 直管 ' + g.material + ' ' + g.D + 'φ', ik = ov.ik || y.ik, zs = ov.zs || zaishitsu(g.material, g.thick);
    // 丸ダクトの表は板厚で分かれていない。普通鋼板は 1.6t の行だけ
    if (!ik) return erabu(g, '', name, { '板厚基準': ['低圧', '高圧'] });
    if (!zs) return Object.assign(erabu(g, '', name, {}), { status: 'nashi', why: '単価表の普通鋼板は 1.6t だけです（拾いは ' + g.thick + 't）' });
    return this.hiku(g, '', { table: '丸ダクト', kj: '直管', ik: ik, zs: zs, s: [g.D] }, 'both', name);
  };
  Ate.prototype.flex = function (g, ov) {
    var kj = ov.kj || g.fk || (g.insul ? '保温フレキ' : this.opt.flex);
    return this.hiku(g, '', { table: 'フレキ類', kj: kj, s: [g.D] }, 'both', kj + ' ' + g.D + 'φ');
  };

  // 単価表に同じ名前の品名が1つだけある物は、自動で当てる（2026-12-14 ユーザー決定）。かっこ・空白・全角半角のちがいは見ない。「撤去 ○○」は撤去工事の表の「○○」。単位が違う物（m と ㎡ など）は、金額がずれるので当てない
  function tani(v) { var n = norm(v); return n === '個' ? '台' : n; }
  function kata(v) { return norm(v).replace(/[()_・~〜\-]/g, ''); }
  Ate.prototype.namae = function (name, unit) {
    var ix = this.tk.ix, m = this.namaeIx, te = /^撤去[\s　]/.test(name);
    if (!m) { m = this.namaeIx = {}; Object.keys(ix).forEach(function (t) { var p = t.split('|'); if (p[1] === 'koji') Object.keys(ix[t]).forEach(function (k) { [kata(k)].concat(p[0] === '撤去工事' ? ['撤去 ' + kata(k)] : []).forEach(function (n) { (m[n] = m[n] || []).push({ table: p[0], kj: String(ix[t][k][0].r[0]), unit: tani(ix[t][k][0].r[T.COL.unit]) }); }); }); }); }
    var l = m[te ? '撤去 ' + kata(String(name).replace(/^撤去[\s　]+/, '')) : kata(name)] || []; return l.length === 1 && l[0].unit === tani(unit) ? { table: l[0].table, kj: l[0].kj } : null;
  };
  // 登録した品目（ダンパー・器具など）
  Ate.prototype.hin = function (g, ov) {
    var l = this.hin1(g, ov), n = !ov.table && l.length === 1 && l[0].status === 'erabu' && (l[0].need['単価表'] || l[0].need['形状']) ? this.namae(g.name, g.unit) : null;
    if (!n) return l;
    n = Object.assign({}, n, ov); l = this.hin1(g, n); l.forEach(function (o) { o.namae = { table: n.table, kj: n.kj }; }); return l;
  };
  Ate.prototype.hin1 = function (g, ov) {
    if (g.name === 'R管') g = Object.assign({}, g, { name: '片落管' });   // 単価表での呼び名（2026-12-12 ユーザー：同じ物）
    if (g.ik) { var moto = { ik: g.ik, zs: zaishitsu(g.material, g.thick), inn: g.thick, uchi: g.uchi || 0 }; if (g.koho) moto.kh = g.koho; Object.keys(ov).forEach(function (k) { if (ov[k] != null && ov[k] !== '') moto[k] = ov[k]; }); ov = moto; }
    var n = norm(g.name), name = (g.name + ' ' + g.size).trim(), z = sizes(g.size), maru = g.sizeType === 'D' || /Φ/.test(norm(g.size)), koji = this.opt.use !== 'sei', self = this, out = [];
    var s = ov.s || (g.sizeType === 'WH' ? [g.W, g.H] : g.sizeType === 'D' ? [g.D] : z);
    if (g.calc !== 'count' && !ov.table) return [erabu(g, '', name, { '単価表': Object.keys(T.TABLES) })];
    if (ov.table === 'フード類' && hoodM2(ov.kj, [1, 1, 1])) return [this.hood(g, ov, ov.kj, s, name)];
    if (ov.table && ov.kj) return [this.hyo(Object.assign({}, g, { q: { table: ov.table, kj: ov.kj, s: this.oku(ov.table, ov.kj, g.size, s), round: maru } }), ov, name)];   // 表と形状を選んだ物
    var d = n.replace(/^ダンパー/, '').replace(/\(丸\)|_丸$/g, '');
    if (ov.damper) d = norm(ov.damper);
    if (this.tk.rows('ダンパー類', 'koji', d).length || this.tk.rows('ダンパー類', 'koji', d + '_丸').length) {
      if (!s[0]) return [erabu(g, '', name, { 'サイズ': [] })];
      var zs = ov.zs || '1.6t鋼板', one = maru || s.length < 2, b = this.hiku(g, '本体', { table: 'ダンパー類', kj: d, zs: zs, s: one ? [s[0]] : [s[0], '', s[1]], round: one }, 'sei', name);
      if (!ov.zs) b.note.push('材質は鋼板製（1.6t）で当てました'); out.push(b);
      if (koji) { var tk = ov.tori || TORI_DAMPER[d]; out.push(tk ? this.hiku(g, '取付', { table: 'ダンパー取付', kj: tk, zs: '', s: one ? [s[0]] : s, round: one, by: 'W×H' }, 'tori', name + ' 取付') : erabu(g, '取付', name + ' 取付', { '取付の種類': ['VD･CD･MD', 'FD･FVD･SFD'] })); }
      return out;
    }
    var kj = ov.kj || (n === 'ベントキャップ' || n === 'ベンドキャップ' ? 'ＶＣ' : g.name);
    if (/^制気口ボックス$/.test(n) || /^チャンバー$/.test(n) || /^[56]面ボックス/.test(norm(kj)) || /^消音(エルボ|器)/.test(norm(kj)) || g.ik && /^(ガラリ|パネル)$/.test(norm(kj))) return [this.hako(g, ov, kj, s, name)];
    if (this.tk.rows('丸ダクト', 'koji', kj).length && kj !== '直管') {   // 継手を数えて拾った物
      if (g.sizeType === 'DDT' && s.length === 3) s = norm(kj) === 'RY管' ? s : [s[0], s[2]];   // RT管：表は「元」と「取出」の太さで引く（先の太さは使わない。らくらくと同じ）。RY管は3つとも使う
      var tg = this.hyo(Object.assign({}, g, { q: { table: '丸ダクト', kj: kj, s: this.oku('丸ダクト', kj, g.size, s) } }), ov, name);
      if (g.sizeType === 'DS' && tg.hyoji) tg.hyoji = [tg.hyoji[0], g.size];   // S管：フレ・長さも規格に出す
      return [tg];
    }
    if (norm(kj) === '角丸') return [this.hako(g, ov, '角丸', s, name)];
    if (this.tk.rows('器具類', 'koji', kj).length) {
      var s5 = this.oku('器具類', kj, g.size, s), b2 = this.hyo(Object.assign({}, g, { q: { table: '器具類', kj: kj, s: s5 } }), { zs: ov.zs, sl: ov.sl }, name, 'sei'); b2.sub = '本体'; out.push(b2);
      if (b2.q && b2.q.s.indexOf('アルミ') >= 0) b2.note.push('材質はアルミ製で当てました');
      if (koji) {
        var ta = ov.tori || toriKigu(kj), rt = this.ran('器具類取付', ta), st = rt.haba ? s : rt.s.some(function (v) { return v.length; }) ? this.oku('器具類取付', ta, g.size, s) : (b2.q ? b2.q.s : s5);
        var b3 = this.hyo(Object.assign({}, g, { q: { table: '器具類取付', kj: ta, s: st, round: maru } }), { sl: ov.sl }, name + ' 取付', 'tori'); b3.sub = '取付'; out.push(b3);
      }
      return out;
    }
    // 品名から表の見当がつく物は、形状を選ぶだけにする。分からない物は表から選ぶ
    var tb = ov.table || (/キャンバス/.test(n) ? 'キャンバス' : /フード/.test(n) ? 'フード類' : /点検口|測定口/.test(n) ? '点検口類' : /換気扇|ファン|有圧扇|ロスナイ/.test(n) ? '機器類取付' : g.tab === 'kigu' ? '器具類' : '');
    if (ov.kj && tb === 'フード類' && hoodM2(ov.kj, [1, 1, 1])) return [this.hood(g, ov, ov.kj, s, name)];
    if (ov.kj && tb && this.tk.rows(tb, this.opt.use, ov.kj).length) return [this.hyo(Object.assign({}, g, { q: { table: tb, kj: ov.kj, s: this.oku(tb, ov.kj, g.size, s), round: maru } }), ov, name)];
    return [erabu(g, '', name, tb ? { '形状': this.kjs(tb) } : { '単価表': Object.keys(T.TABLES) })];
  };
  // 表にある形状（呼び名）の一覧
  Ate.prototype.kjs = function (table) {
    var m = this.tk.ix[table + '|' + this.opt.use] || this.tk.ix[table + '|koji'] || {}; return Object.keys(m).map(function (k) { return String(m[k][0].r[0]); });
  };
  // その形状で選ぶ必要のある欄：{ 板厚基準:[…], 材質:[…], 工法:[…], 板厚:[…], s:[[S1の一覧]…], haba:'W×H' など幅のある表 }
  Ate.prototype.ran = function (table, kj) {
    var gk = this.opt.genka, l = this.tk.rows(table, this.opt.use, kj).filter(function (x) { return gk || !x.r.genDake; }), o = { unit: l.length ? String(l[0].r[T.COL.unit] || '') : '', s: [] };
    function uniq(c) { var h = {}; l.forEach(function (x) { var v = x.r[c]; if (norm(v)) h[v] = 1; }); return Object.keys(h); }
    [['板厚基準', 'ik'], ['材質', 'zs'], ['工法', 'kh'], ['板厚', 'inn']].forEach(function (p) { o[p[0]] = uniq(T.COL[p[1]]); });
    o['板厚'].sort(function (a, b) { return a - b; });
    var hd = {}; l.forEach(function (x) { hd[norm(x.r[T.COL.s1])] = 1; });
    if (hd['W×H'] || hd['W+H']) o.haba = hd['W×H'] ? 'W×H' : 'W+H'; else [0, 1, 2, 3, 4].forEach(function (i) { o.s.push(uniq(T.COL.s1 + i).filter(function (v) { return !/^[WLHΦ]$/.test(norm(v)); })); });
    return o;
  };
  // 拾いのサイズの文字（「300×300」「#20」「1500 S」）を、その表で使っているサイズの欄に入れる
  Ate.prototype.oku = function (table, kj, text, nums) {
    var r = this.ran(table, kj), s = ['', '', '', '', ''], rest = (nums || []).slice(), t = norm(text).replace(/^#/, ''), tk = norm(String(text == null ? '' : text).replace(/[\s　,、×xX]+/g, '|')).split('|');
    if (r.haba) return rest;
    r.s.forEach(function (v, i) {
      if (!v.length) return; var nv = v.map(norm), h = nv.indexOf(t);
      if (h >= 0) { s[i] = v[h]; rest = []; return; }
      if (v.every(function (x) { return T.num(x) != null; })) { if (rest.length) s[i] = rest.shift(); return; }
      h = nv.findIndex(function (x) { return tk.indexOf(x) >= 0; }); if (h >= 0) s[i] = v[h];
    });
    return s;
  };
  // 製作と取付の両方の単価が入っている表。片方しか無ければ「単価なし」にする（ほかの表は片方だけが普通）
  var BOTH = { 'ボックス': 1, 'チャンバー': 1, '消音エルボ': 1, '角丸': 1, '実管ダクト': 1, 'キャンバス': 1, 'SUS金網': 1, '丸ダクト': 1, 'フレキ類': 1, 'フード類': 1, '金物類': 1, '点検口類': 1 };
  function ranName(r, i, table) {
    if (table === '丸ダクト' && r.s.filter(function (v) { return v.length; }).length > 2) return ['元 φ', '先 φ', '取出 φ'][i];   // RY管
    if (table === '丸ダクト') return r.s.filter(function (v) { return v.length > 1; }).length < 2 ? '径 φ' : i === 0 ? '太い φ' : '細い φ';
    if (i === 3) return '番手・型'; if (i === 4) return '材質（本体）';
    var n = r.s.slice(0, 3).filter(function (v) { return v.length; }).length; return n < 2 ? (i === 1 ? '長さ（L）' : 'サイズ') : ['幅・径', '高さ・長さ', '奥行き'][i];
  }
  // 単価表の行を直接選ぶ。1つしか無い欄は自動で入れ、2つ以上ある欄だけ選ぶ。slot＝選ぶ欄の名前 → サイズの何番目か（答えは ov.sl に入れる）
  Ate.prototype.hyo = function (g, ov, name, iru) {
    var q = Object.assign({}, g.q), r, need = {}, slot = {}, uc = ov.uchi != null ? ov.uchi : q.uchi;
    ['kj', 'ik', 'zs', 'kh', 'inn'].forEach(function (k) { if (ov[k] != null && ov[k] !== '') q[k] = ov[k]; }); if (ov.s) q.s = ov.s; if (uc) q.uchi = uc;
    r = this.ran(q.table, q.kj + (uc ? uc + 't' : ''));
    [['板厚基準', 'ik'], ['材質', 'zs'], ['工法', 'kh'], ['板厚', 'inn']].forEach(function (p) { var v = r[p[0]]; if (q[p[1]] != null && q[p[1]] !== '') return; if (v.length === 1) q[p[1]] = v[0]; else if (v.length > 1) need[p[0]] = v; });
    var s = (q.s || []).slice(); r.s.forEach(function (v, i) {
      if (ov.sl && ov.sl[i] != null && ov.sl[i] !== '') s[i] = ov.sl[i]; if (!v.length || (s[i] != null && s[i] !== '')) return;
      if (v.length === 1) s[i] = v[0]; else { var nm = ranName(r, i, q.table); need[nm] = v; slot[nm] = i; }
    });
    if (r.haba) { q.by = r.haba; if (!(Number(s[0]) > 0)) need['サイズ（W×H）'] = []; } q.s = s;
    name = name || [q.kj].concat(s).filter(function (v) { return v !== '' && v != null; }).join(' ');
    if (Object.keys(need).length) return Object.assign(erabu(g, '', name, need), { slot: slot, qq: q });
    return this.hiku(g, '', q, iru || (BOTH[q.table] ? 'both' : 'any'), name);
  };
  // ボックス・チャンバー：面積（㎡）×単価。６面＝全部の面、５面＝W×H の1面を引く（過去の見積の面積と同じ出し方）
  function hakoM2(kj, s) { var w = s[0], h = s[1], l = s[2], a = 2 * (w * h + w * l + h * l); return (a - (/^5面/.test(norm(kj)) ? w * h : 0)) / 1e6; }
  // 角丸：（角のまわり＋丸のまわり）÷2×長さ。らくらくの過去の拾い47行と同じ
  function kakumaruM2(s) { return (2 * (s[0] + s[1]) + Math.PI * s[3]) / 2 * s[2] / 1e6; }
  // フード：天井の面＋まわりの4面（高さは100mm足す）。過去の見積書の面積と同じ出し方。面積で出さないフードは 0
  function hoodM2(kj, s) { return /^(亜鉛|ボンデ|SUS|SUS2重)フード$/.test(norm(kj)) ? (s[0] * s[1] + 2 * (s[0] + s[1]) * (s[2] + 100)) / 1e6 : 0; }
  // ㎡の単価 → 1台の単価（10円に丸める）
  function ichidai(o, g, m2, s, memo) {
    if (memo) o.note.push(memo);
    var f = function (v) { return v == null ? v : Math.round(v * m2 / 10 + 1e-9) * 10; }, p = o.mitsumori, k = o.genka, h = o.hyoji;
    o.unit = g.unit || '台'; o.qty = g.qty; if (!p) return o;
    o.men = { m2: m2, sei: p.seisaku, tori: p.toritsuke, gSei: k && k.seisaku, gTori: k && k.toritsuke }; o.mitsumori = { seisaku: f(p.seisaku), toritsuke: f(p.toritsuke), fukugo: f(p.seisaku) + f(p.toritsuke) };
    if (k) o.genka = { seisaku: f(k.seisaku), toritsuke: f(k.toritsuke), fukugo: f(k.seisaku) + f(k.toritsuke) };
    if (h) o.hyoji = [h[2] || h[0], s.filter(function (v) { return v > 0; }).join('×') || m2 + '㎡/台']; return o;
  }
  Ate.prototype.hood = function (g, ov, kj, s, name) {
    if (!(s[0] > 0 && s[1] > 0 && s[2] > 0)) return erabu(g, '', name, { 'サイズ（W×D×H）': [] });
    return ichidai(this.hiku(g, '', { table: 'フード類', kj: kj, s: s }, 'both', name), g, Math.max(1, r2(hoodM2(kj, s))), s);
  };
  // 打ち込み欄から 寸法×台数 で入れた物。g＝{ table, kj, ik, zs, kh, inn, uchi, s:[3つの寸法], qty }
  Ate.prototype.sunpo = function (g, ov) {
    var o = Object.assign({ ik: g.ik, zs: g.zs, kh: g.kh, inn: g.inn, uchi: g.uchi || 0 }, ov), s = ov.s || g.s, name = g.kj + ' ' + s.join('×');
    return g.table === 'フード類' ? this.hood(g, o, g.kj, s, name) : this.hako(g, o, g.kj, s, name);
  };
  Ate.prototype.hako = function (g, ov, kj, s, name) {
    var n = norm(kj), box = /ボックス/.test(n), sho = /^消音/.test(n), km = n === '角丸', need = {}, k = box ? (/^[56]面/.test(n) ? kj : '') : kj;
    if (!k) need['形状'] = ['６面ボックス', '５面ボックス'];
    if (sho ? !(ov.m2 > 0) : !(s[0] > 0 && s[1] > 0 && s[2] > 0)) need[sho ? '1個の面積' : 'サイズ（W×H×L）'] = []; else if (km && !(s[3] > 0)) need['丸の太さ φ'] = [];
    if (!ov.ik) need['板厚基準'] = ['低圧', '高圧'];
    if (!ov.zs) need['材質'] = km ? ['亜鉛引鉄板', 'SUS'] : ['亜鉛引鉄板', 'ガルバリウム', 'SUS', '1.6t鋼板'];
    if (!box && !ov.kh) need['工法'] = ['共板', 'FG', '亜鉛FG', 'SUSFG'];
    if (!ov.inn) need['板厚'] = [0.5, 0.6, 0.8, 1, 1.2, 1.6];
    if (ov.uchi == null && !km) need['内貼'] = [0, 25, 50];
    if (Object.keys(need).length) return erabu(g, '', name, need);
    var memo = ''; if (g.ik && !box && ov.kh === 'FG') { var c = this.fg(sho ? '消音エルボ' : km ? '角丸' : 'チャンバー', { kj: k, ik: ov.ik, zs: ov.zs, inn: ov.inn, uchi: ov.uchi || 0 }); if (c.length === 1 && c[0] !== 'FG') { ov = Object.assign({}, ov, { kh: c[0] }); memo = 'アングルの単価は「' + c[0] + '」の行だけにあるので、それを当てました'; } }
    var m2 = r2(ov.m2 > 0 ? ov.m2 : km ? kakumaruM2(s) : hakoM2(k, s)); if (!sho && m2 < 1) m2 = 1;
    var o = ichidai(this.hiku(g, '', { table: box ? 'ボックス' : sho ? '消音エルボ' : km ? '角丸' : 'チャンバー', kj: k, ik: ov.ik, zs: ov.zs, kh: ov.kh || '', inn: ov.inn, uchi: km ? 0 : ov.uchi || 0, s: s }, 'both', name), g, m2, s, memo);
    if (km && o.hyoji) o.hyoji = ['角丸 ' + String(o.hyoji[0]).replace('_', ' '), s.slice(0, 3).join('×') + '×' + s[3] + 'φ'];   // 段が角ダクト工事なので、品名に「角丸」を付ける
    return o;
  };

  // 金額（見積）。数量は小数のまま掛け、1円で四捨五入する。切り上げた数量で出すときは qty を渡す
  function kingaku(o, qty) {
    var v = qty == null ? o.qty : qty, p = o.mitsumori || {}; function k(x) { return Math.round((x || 0) * v + 1e-6); }
    var a = k(p.seisaku), b = k(p.toritsuke); return { seisaku: a, toritsuke: b, kei: a + b };
  }

  /* 全部の拾いに単価を当てる。rows は matomeru の結果。
     tsugite：個数で入れた継手 [{ kubun, ik, zs, kj, s:[…], qty }] */
  Ate.prototype.zenbu = function (rows, tsugite) {
    var self = this, out = [], seal = {};
    rows.forEach(function (g) {
      if ((g.kind === 'rect' || g.kind === 'round') && /シール付/.test(g.material)) { var sk = JSON.stringify(g.kubun); seal[sk] = seal[sk] || { key: 'ダクトシール' + sk, kubun: g.kubun, qty: 0, unit: '㎡' }; seal[sk].qty = r2(seal[sk].qty + (g.kind === 'round' ? Math.PI * g.D / 1000 * g.qty : g.qty)); }
      var ov = self.opt.over[g.key] || {}, l = self[g.kind] ? self[g.kind](g, ov) : [];
      out = out.concat(l);
    });
    Object.keys(seal).forEach(function (k) {   // シール代。種類（厨房・排煙など）は over で替えられる
      var g = seal[k], kj = (self.opt.over[g.key] || {}).kj || 'ダクトシール'; out.push(self.hiku(g, 'シール', { table: '角ダクト', kj: kj }, 'sei', kj));
    });
    (tsugite || []).forEach(function (x, i) {
      out.push(self.hiku({ key: '継手' + i, kubun: x.kubun, qty: Number(x.qty) || 0, unit: '個' }, '継手', { table: '丸ダクト', kj: x.kj, ik: x.ik, zs: x.zs, s: x.s }, 'both', x.kj + ' ' + (x.s || []).filter(Boolean).join('×') + 'φ'));
    });
    return out;
  };

  var api = { Ate: Ate, matomeru: matomeru, kingaku: kingaku, yomu: yomu, zaishitsu: zaishitsu, hakoM2: hakoM2, kakumaruM2: kakumaruM2, ranName: ranName, hoodM2: hoodM2 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HajiiteAte = api;
})(typeof window !== 'undefined' ? window : this);

;(window.HJ_HAN = window.HJ_HAN || {})['ate.js'] = '20261214-09t12141451';
