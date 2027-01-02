/* ============================================================================
 * はじいて君（見積アプリ） — 拾いを単価につなぐ部品
 * Copyright (c) 2026 エクスケアダクト. All rights reserved.
 * 社外秘。許可なく複製・改変・再配布・解析・他システムへの流用を禁じます。
 *
 * ここには単価の数字を書かない（公開のリポジトリに入るため）。
 *
 * 決まり（2026-12-12 ユーザー決定）
 *  - スライドオンの角ダクト＝アングル（FG）の単価
 *  - フレキ：拾いの「アルミ二重フレキ」＝アルミ二重フレキ、「保温フレキ」＝保温フレキ（別の物。2026-12-23 見積で替える欄はやめた）
 *  - 「亜鉛鉄板(シール付)」「普通鋼板」は 2026-12-21 に材質からやめた。前に入れた物は亜鉛鉄板の単価（シール代の自動の行は出さない。シールは拾いの「ダクトシール」などの品目で入れる）
 *  - 丸ダクトの継手：取付費は入れない（版6）。工事用は「個数（1個いくら）」か「同上継手類＝直管の製作金額×率」（mitsu.js）。製作用は個数
 *  - ボックス・チャンバー・フード＝1台いくらで出す。1台の単価＝面積（小数2位）×㎡単価を10円に丸めた金額。どれも1㎡未満は1㎡にする
 *  - 2026-12-14 ユーザー決定：防火ダンパーの実管・キャンバスは m・撤去と㎡で入れる物は㎡・SUS2重フードは4面を2回（下の「当て方の版」）
 * 決められない物は勝手に当てず、「選ぶ」（erabu）にして、選べる物の一覧を返す
 * ========================================================================== */
(function (root) {
  'use strict';
  var T = (typeof module !== 'undefined' && module.exports) ? require('./tanka.js') : root.HajiiteTanka;
  var norm = T.norm;

  // 拾いの材質と板厚 → 単価表の材質。1.6t・1.5t は別の材質名で入っている
  // 「亜鉛鉄板(シール付)」「普通鋼板」は材質からやめた（2026-12-21 ユーザー「シールの項目はあったよね？あったら両方いらない」「普通という鋼板はないです、亜鉛鋼板の事でしょ」）。前に入れた物は亜鉛鉄板。シール代の自動の行も出さない（シールは拾いのダクトシールの品目で入れる）
  var ZAI = { '亜鉛鉄板': '亜鉛引鉄板', '亜鉛鉄板(シール付)': '亜鉛引鉄板', 'ガルバリウム鋼板': 'ガルバリウム', 'ステンレス鋼板': 'SUS', '普通鋼板': '亜鉛引鉄板' };
  function zaishitsu(m, t) {
    t = Number(t) || 0;
    if (/亜鉛|普通/.test(m) && t === 1.6) return '1.6t鋼板';   // 単価表の 1.6t は「1.6t鋼板」の行（亜鉛のこと。2026-12-21 ユーザー「普通という鋼板はないです、亜鉛鋼板の事でしょ」）
    if (/ガルバ/.test(m) && t === 1.6) return '1.6tガルバ';
    if (/ステンレス|SUS/i.test(norm(m)) && t === 1.5) return '1.5tSUS';
    return Object.prototype.hasOwnProperty.call(ZAI, m) ? ZAI[m] : m;
  }

  // 仕様の名前 → 板厚基準（低圧／高圧）と工法（共板／アングル）。名前に無い物は空
  function yomu(name) {
    var n = norm(name);
    return { ik: /高圧/.test(n) ? '高圧' : (/低圧|共板Zリブ/.test(n) ? '低圧' : ''), koho: /共板/.test(n) ? '共板' : (/アングル|スライドオン|FG/.test(n) ? 'FG' : '') };
  }

  /* 当て方の版（見積の M.han）。2＝2026-12-14 の決まり、3＝2026-12-15 の決まり。その前に保存した見積は前の版のままにして、金額が変わらないようにする（「単価を読み直す」で今の版になる）
     2 で変わる物：FD に実管を付ける（拾いで選んでいない前の拾いは L500）／キャンバス＝まわりの長さの m／撤去の角ダクト・チャンバー＝㎡／㎡で入れる箱・ダクト＝仕様と板厚の㎡単価／SUS2重フードの面積／横補強・FD実管ナシ・HFD と SED の取付
     3 で変わる物：丸ダクトの直管と継手の原価（製作）＝フカガワの仕切値（tanka.js の fukaFind。見積の単価は変わらない）
     4 で変わる物（2026-12-15）：丸ダクトを板厚の表で引く。仕様は 低圧・排煙・厨房排気 の3つ（2026-12-16。丸の高圧は無い。仕様の分からない物・前の拾いの高圧は「仕様」を選んでもらう）。
       板厚は仕様と太さで決める（tanka.js の maruAtsu。直管は拾いの板厚、継手は拾いで板厚を選んだ物はその板厚）。見積書の品名は仕様（亜鉛 直管(低圧)）。
       原価（製作）＝表の仕切値（無ければ前の原価表）
       3 までの見積は、問いの形を変えない（控えの鍵が同じ）。控えに無い行は、板厚基準と太さで板厚を決めて引く（q.kyu） */
  var HAN = 7;   // 版7（2026-12-20）：角丸は角の長辺から板厚を決め（施工要領書の表）、1台の値段＝その板厚の単価（面積は使わない。ユーザー「サイズから板厚算出して板厚＝値段」）
  // 版6（2026-12-17）：丸ダクトの継手に取付費は入れない（製作・工事・同上継手類のどれも。ユーザー「どれも取付費は入れません」）。工事用は継手を「個数」か「同上継手類＝直管の製作金額×率」で出す（opt.tsugi）
  // 版5：   // 版5（2026-12-17）：工事用（材工別）のメーカー品（機器・制気口・ベントキャップなど＝単価表の「機器の取付」「器具類」）は、物の単価が空白でも決まった扱い。取付は表の単価で出し、見積書では「同上取付費」に入る。物の値段（定価・仕切値）は見積で都度入れる（ユーザー 2026-12-17「取付費は表示しその商品の単価は空白か御社支給で大丈夫」）
  // 前の決まりと今の決まりで、金額が変わるかもしれない拾い・打ち込みがあるか（前の見積に知らせを出すため）
  function kawaru(C, items, tasu, han) {
    if (han < 7 && kakumaruAru(items, tasu)) return true;
    if (han < 6 && tsugiAru(items, tasu)) return true;
    if (han < 5 && monoAru(items, tasu)) return true;
    if (han >= 4) return false;
    if (han >= 2) return maruAru(items, tasu);
    return maruAru(items, tasu) || items.some(function (it) {
      var n = String(it.name || ''), z = it.fz || {};
      return it.kind === 'hin' && (/^キャンバス|^撤去 (角ダクト|チャンバー|ダクト)|^(角ダクト|チャンバー|6面ボックス|勾配角ダクト)㎡$|^横補強$|実管ナシ|^ダンパー (HFD|SED)$|^フード$/.test(n) || C.jikanOk(n) && it.jk == null) || (z.canvas || []).length > 0 || (z.damper || []).some(function (d) { return C.jikanOk(d.n) && d.jk == null || /実管ナシ|HFD|SED/.test(d.n); });
    }) || (tasu || []).some(function (t) { return t.g && t.g.kind === 'sunpo' && /2重/.test(norm(t.g.kj)) && !t.g.men2; });
  }
  // メーカー品（機器・器具）があるか（版5で、物の単価が空白でも決まる・取付が同上取付費に入る物）
  function monoAru(items, tasu) {
    return items.some(function (it) { return it.kind === 'hin' && (it.cat === 'kiki' || it.cat === 'kigu' || /換気扇|ファン|有圧扇|ロスナイ/.test(String(it.name || ''))); }) || (tasu || []).some(function (t) { var j = JSON.stringify(t.g || {}); return j.indexOf('機器類取付') >= 0 || j.indexOf('器具類') >= 0; });
  }
  // 角丸があるか（版7で板厚と値段の決め方が変わる物）
  function kakumaruAru(items, tasu) {
    return items.some(function (it) { return it.kind === 'hin' && norm(it.name) === norm('角丸'); }) || (tasu || []).some(function (t) { return t.g && t.g.kind === 'sunpo' && norm(t.g.kj) === norm('角丸'); });
  }
  // 丸ダクトの継手があるか（版6で取付費が無くなる物）
  function tsugiAru(items, tasu) {
    return items.some(function (it) { return it.kind === 'hin' && it.zai === 'maru'; }) || (tasu || []).some(function (t) { return t.g && t.g.q && t.g.q.table === '丸ダクト' && norm(t.g.q.kj) !== norm('直管'); });
  }
  // 丸ダクトの直管・継手があるか（版3で原価が変わる物）
  function maruAru(items, tasu) {
    return items.some(function (it) { return it.kind === 'round' || it.kind === 'hin' && it.zai === 'maru'; }) || (tasu || []).some(function (t) { return t.g && (t.g.kind === 'round' || t.g.q && t.g.q.table === '丸ダクト'); });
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
  function matomeru(C, drawings, items, opt) {   // opt.han＝当て方の版、opt.sei＝製作用
    var dm = {}, m = {}, shin = !(opt && opt.han < 2), sei = !!(opt && opt.sei), maruJ = !(opt && opt.han < 4);
    if (shin && C.jikanOk) items = items.map(function (it) {   // 実管を付けるか選んでいない前の拾いは、L500 で付ける
      if (it.kind === 'hin' && C.jikanOk(it.name) && it.jk == null) return Object.assign({}, it, { jk: 500 });
      var l = it.fz && it.fz.damper; return l && l.some(function (d) { return C.jikanOk(d.n) && d.jk == null; }) ? Object.assign({}, it, { fz: Object.assign({}, it.fz, { damper: l.map(function (d) { return C.jikanOk(d.n) && d.jk == null ? Object.assign({}, d, { jk: 500 }) : d; }) }) }) : it;
    });
    drawings.forEach(function (d) { dm[d.id] = d; });
    // 付属品（ダンパー・ボックス・短管・フレキ・キャンバス・点検口）は、別の拾いとして単価を当てる（2026-12-12 なぞって君 の部材）
    if (C.bunkai) items = items.reduce(function (a, it) { return a.concat(C.bunkai(it)); }, []);
    items.forEach(function (it) {
      var d = dm[it.drawingId]; if (!d) return;
      var q = C.itemQty(it, Number(d.scale) || 0), kb = C.kubunOf(it, d), b;
      // 付属品の短管：角ダクトの㎡に足す（2026-12-14 ユーザー決定）。仕様・材質・板厚は下で、同じ区分の角ダクトに合わせる
      var N3 = function (a, c) { return 2 * ((Number(it[a]) || 0) + (Number(it[c]) || 0)) / 1000; }, kz = shin && it.kind === 'hin' ? /^撤去 (角ダクト保温付|角ダクト|チャンバー|ダクト㎡)$/.exec(it.name || '') : null, me = shin && it.kind === 'hin' && it.zai && !it.ik && it.unit === '㎡';
      if (it.jkn) b = { kind: 'jikan', name: '実管', maru: !!it.maru, W: Number(it.W) || 0, H: Number(it.H) || 0, D: Number(it.D) || 0, L: Number(it.L) || 0, size: C.sizeText(it), material: it.material, koho: it.koho || '', unit: '台', v: q.count };
      // 撤去：角ダクトは (W＋H)×2×長さ、チャンバーは6面の㎡（らくらくの過去の拾い375行と同じ）
      else if (kz && (kz[1] === 'ダクト㎡' || it.calc === (kz[1] === 'チャンバー' ? 'count' : 'length'))) b = { kind: 'hyo', q: { table: '撤去工事', kj: kz[1] === 'ダクト㎡' ? '角ダクト' : kz[1] }, unit: '㎡', v: kz[1] === 'ダクト㎡' ? C.hinValue(it, q) : kz[1] === 'チャンバー' ? hakoM2('', [Number(it.W) || 0, Number(it.H) || 0, Number(it.L) || 0]) * q.count : N3('W', 'H') * q.len };
      // ㎡で入れる物：角ダクト（勾配も）は角ダクトの行に、箱は㎡単価で
      else if (me && /角ダクト㎡$/.test(it.name)) { b = { kind: 'rect', spec: C.specName(it), material: it.material || '', thick: C.itemThickness(it), unit: '㎡', v: C.hinValue(it, q) }; if (/^勾配/.test(it.name)) b.kobai = 1; }
      else if (me && /^(チャンバー|6面ボックス)㎡$/.test(it.name)) b = { kind: 'menseki', name: it.name.replace('㎡', ''), spec: C.specName(it), material: it.material || '', thick: C.itemThickness(it), uchi: parseInt(it.uchi, 10) || 0, size: '', unit: '㎡', v: C.hinValue(it, q) };
      // キャンバス：まわりの長さ×数の m（1m単位の切り上げは見積の表で。長さ L は金額に関係しない。らくらくと同じ）。製作用は1台いくら
      else if (shin && !sei && it.kind === 'hin' && /^キャンバス/.test(it.name || '') && it.calc === 'count' && (it.maru ? it.D > 0 : it.W > 0 && it.H > 0)) b = { kind: 'canvas', name: it.name, nuno: nuno(it.name), size: '', unit: 'm', v: (it.maru ? Math.PI * it.D / 1000 : N3('W', 'H')) * q.count };
      else if (it.oya && it.name === '短管' && it.sizeType === 'WHL') b = { kind: 'rect', tan: 1, nagate: Math.max(Number(it.W) || 0, Number(it.H) || 0), unit: '㎡', v: r2(2 * ((Number(it.W) || 0) + (Number(it.H) || 0)) * (Number(it.L) || 0) / 1e6) * (q.count || 0) };
      else if (it.kind === 'rect') b = { kind: 'rect', spec: C.specName(it), material: it.material || '', thick: C.itemThickness(it), unit: '㎡', v: q.area };
      else if (it.kind === 'round') b = { kind: 'round', spec: C.specName(it), material: it.material || '', thick: C.itemThickness(it), D: Number(it.D) || 0, unit: 'm', v: q.len };
      else if (it.kind === 'flex') b = { kind: 'flex', insul: !!it.insul, D: Number(it.D) || 0, unit: 'm', v: q.len };
      else b = { kind: 'hin', tab: C.itemTab(it), name: it.name || '', sizeType: it.sizeType || 'text', calc: it.calc || 'count', size: C.sizeText(it), W: Number(it.W) || 0, H: Number(it.H) || 0, D: Number(it.D) || 0, unit: it.unit || '個', v: it.kind === 'count' ? q.count : C.hinValue(it, q) };
      // 前からの拾いの鍵が変わらないように、有るときだけ足す
      if (it.kind === 'flex' && it.fk) b.fk = it.fk;
      if (it.kind === 'hin' && it.material) b.material = it.material;
      if (it.ik) { b.ik = it.ik; b.koho = it.koho || ''; b.thick = it.zai === 'maru' ? maeTsugi(C, it) : C.itemThickness(it); if (it.uchi) b.uchi = parseInt(it.uchi, 10) || 0; }   // 箱・丸の継手：拾いで選んだ 圧力・工法・板厚・内貼
      var tk = C.tukuText ? C.tukuText(it) : ''; if (tk) b.tk = tk;
      var v = b.v || 0; delete b.v; b.kubun = kb;
      var key = JSON.stringify(b); if (!m[key]) { m[key] = Object.assign({ key: key, qty: 0 }, b); } m[key].qty += v;
      // 元の拾い（見積で御社支給を選んだとき、拾いの支給品にも付けるため。2026-12-17）。付属品はボックス・フレキだけ支給品を持てる。ほかの付属品は ''
      (m[key].ref = m[key].ref || []).push([it.id, it.oya ? (it.name === '制気口ボックス' ? 'box' : it.kind === 'flex' ? 'flex' : '') : 'it']);
      // 版4：丸の継手の板厚＝継手の決まり（拾いで板厚を選んだ物はその板厚）。鍵には入れない（前に選んだ答えが外れないように）
      if (maruJ && it.ik && it.zai === 'maru') m[key].tsugiAtsu = it.thick != null && it.thick !== '' ? Number(it.thick) : T.maruAtsu(it.name, it.ik, Math.max(Number(it.D) || 0, Number(it.D2) || 0));
    });
    var l = Object.keys(m).map(function (k) { m[k].qty = r2(m[k].qty); return m[k]; }), omo = {};
    items.forEach(function (it) {   // 区分ごとに、いちばん面積の多い角ダクトの仕様と材質
      var d = dm[it.drawingId]; if (!d || it.kind !== 'rect') return; var k = JSON.stringify(C.kubunOf(it, d)), a = omo[k] = omo[k] || {}, n = it.spec + '|' + (it.material || ''); a[n] = a[n] || { it: it, v: 0 }; a[n].v += C.itemQty(it, Number(d.scale) || 0).area || 0;
    });
    l.forEach(function (g) {
      if (g.kobai) { g.memo = '勾配の角ダクトは単価表に行が無いので、ふつうの角ダクトの単価で出しました'; return; }
      if (g.kind === 'jikan' && !g.maru && !g.koho) { var j0 = omo[JSON.stringify(g.kubun)] || {}, j1 = Object.keys(j0).sort(function (p, q) { return j0[q].v - j0[p].v; })[0]; g.koho = j1 && yomu(C.specName(j0[j1].it)).koho || '共板'; g.memo = j1 ? '工法は、同じ区分の角ダクトに合わせました' : '工法は、共板で当てました（同じ区分に角ダクトが無いため）'; return; }
      if (!g.tan) return; var a = omo[JSON.stringify(g.kubun)] || {}, t = Object.keys(a).map(function (n) { return a[n]; }).sort(function (p, q) { return q.v - p.v; })[0];
      var x = { kind: 'rect', spec: t ? t.it.spec : 'kyoita_low', specRows: t && t.it.specRows, specName: t ? t.it.specName : '共板 低圧', material: t ? t.it.material || '' : '亜鉛鉄板', W: g.nagate, H: g.nagate };
      g.spec = C.specName(x); g.material = x.material; g.thick = C.itemThickness(x); g.memo = t ? '短管は、同じ区分の角ダクトと同じ仕様で、㎡に足しました' : '短管は、共板・低圧・亜鉛鉄板で、㎡に足しました（同じ区分に角ダクトが無いため）';
    });
    return l;
  }

  /* 丸の継手の鍵に入れる板厚は、前の決まり（2026-12-15 までのなぞって君：直管の表。高圧は要領書No.17）のまま。
     なぞって君の継手の板厚が差込み継手の段になって（2026-12-16）も、前の見積の鍵・選んだ答え・版3までの問いが変わらないように。版4の板厚は tsugiAtsu */
  var MAE_TSUGI = { low: [[450, 0.5], [710, 0.6], [1000, 0.8], [1250, 1.0]], high: [[200, 0.5], [560, 0.6], [800, 0.8], [1000, 1.0], [null, 1.2]] };
  function maeTsugi(C, it) {
    if (it.thick != null && it.thick !== '') return Number(it.thick);
    return C.thicknessFor({ rows: MAE_TSUGI[it.ik === '高圧' ? 'high' : 'low'] }, Math.max(Number(it.D) || 0, Number(it.D2) || 0));
  }
  function nuno(n) { return String(n).replace(/^キャンバス[\s　]*/, '') || '一般'; }   // 布の種類（単価表の呼び名）
  function Ate(tanka, opt) { this.tk = tanka; this.opt = Object.assign({ han: HAN, use: 'koji', flex: 'アルミ二重フレキ', over: {} }, opt || {}); }

  // 単価を1つ引いて、使えるかどうかを決める。iru＝要る単価（both：製作と取付、sei：製作だけ、tori：取付だけ）
  Ate.prototype.hiku = function (g, sub, q, iru, name) {
    var sei = this.opt.use === 'sei'; if (sei && iru === 'both') iru = 'sei';
    // 版5：工事用のメーカー品。機器（機器の取付）は取付だけ要る。器具類の本体は物の単価が空白でもよい（mono＝物の単価を入れなくても決まる）
    var mono = this.opt.han > 4 && !sei && (q.table === '機器類取付' || q.table === '器具類');
    if (mono) iru = q.table === '機器類取付' ? 'tori' : 'mono';
    var noTori = this.opt.han > 5 && q.table === '丸ダクト' && norm(q.kj) !== norm('直管'); if (noTori) iru = 'sei';   // 版6：丸の継手は製作（物）だけ。取付費は入れない
    var f = this.tk.find(Object.assign({ use: this.opt.use }, q), g.kubun), o = { key: g.key, sub: sub, kubun: g.kubun, qty: g.qty, unit: g.unit, name: name, q: q, status: 'ok', why: '', note: [] };
    if (!f.found) { o.status = 'nashi'; o.why = f.why; o.nai = true; return o; }
    var p = f.mitsumori; o.mitsumori = p; o.genka = f.genka; o.teika = f.teika; o.hyoji = f.hyoji; o.from = f.file + '／' + f.sheet + '／' + f.line + '行'; if (f.memo) o.note.push(f.memo);
    var ks = p.seisaku > 0, kt = p.toritsuke > 0, lack = [];
    if ((iru === 'both' || iru === 'sei') && !ks) lack.push('製作（材料）');
    if ((iru === 'both' || iru === 'tori') && !kt) lack.push('取付');
    if (iru === 'any' && !ks && !kt) lack.push('製作・取付');
    if (mono) o.mono = true; if (noTori) o.noTori = true;   // 附帯・撤去など、片方だけの単価が普通の物
    // 原価×掛率で出すとき：製作・取付のどちらが要る行か。原価が空でも、ここでは止めない（mitsu.js が「原価なし」にする）
    var c = f.genka || {}; o.iruS = iru === 'both' || iru === 'sei' || ((iru === 'any' || iru === 'mono') && (ks || c.seisaku > 0)); o.iruT = !sei && (iru === 'both' || iru === 'tori' || (iru === 'any' && (kt || c.toritsuke > 0))); if (this.opt.genka && (o.iruS || o.iruT)) return o;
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
    var y = yomu(g.spec), name = '丸ダクト 直管 ' + g.material + ' ' + g.D + 'φ', ik = ov.ik || y.ik, t = ov.inn || g.thick, zs = ov.zs || zaishitsu(g.material, t);
    if (this.opt.han > 3) {   // 版4：仕様（低圧・排煙・厨房排気）と太さで板厚を決めて、板厚の表で引く（材工共の表だけは板厚基準で引く）
      if (this.opt.use === 'kyodo') { if (!ik) return erabu(g, '', name, { '板厚基準': ['低圧', '高圧'] }); }
      else { ik = ov.ik || T.maruSiyo(g.spec); if (!ik) return erabu(g, '', name, { '仕様': T.MARU_SIYO }); }   // 丸の高圧は無い（2026-12-16）。前の拾いの高圧は選んでもらう
      if (ov.ik && !ov.inn) t = null;   // 仕様を選び直した物は、その仕様の板厚
      if (t == null || t === '') t = T.maruAtsu('直管', ik, g.D);   // 板厚が無い（1250φより太いなど）→ 仕様と太さで決める
      if (t == null || t === '') return erabu(g, '', name, { '板厚': [0.5, 0.6, 0.8, 1, 1.2, 1.6] });
      zs = ov.zs || zaishitsu(g.material, t);
      if (!zs) return Object.assign(erabu(g, '', name, {}), { status: 'nashi', why: '単価表の普通鋼板は 1.6t だけです（拾いは ' + t + 't）' });
      return this.hiku(g, '', { table: '丸ダクト', kj: '直管', ik: ik, zs: zs, inn: Number(t), s: [g.D] }, 'both', name);
    }
    // 版3まで：丸ダクトの表は板厚で分かれていない。普通鋼板は 1.6t の行だけ
    if (!ik) return erabu(g, '', name, { '板厚基準': ['低圧', '高圧'] });
    if (!zs) return Object.assign(erabu(g, '', name, {}), { status: 'nashi', why: '単価表の普通鋼板は 1.6t だけです（拾いは ' + g.thick + 't）' });
    var q = { table: '丸ダクト', kj: '直管', ik: ik, zs: zs, s: [g.D], kyu: 1 }; if (this.opt.han > 2) { q.inn = g.thick; q.fk = 1; }   // 版3：拾いの板厚でフカガワの仕切値を選ぶ
    return this.hiku(g, '', q, 'both', name);
  };
  Ate.prototype.flex = function (g, ov) {
    var kj = ov.kj || g.fk || (g.insul ? '保温フレキ' : 'アルミ二重フレキ');   // 見積の「フレキ保温なし」の欄は 2026-12-23 にやめた（今ある見積は全部アルミ二重フレキだったので金額は変わらない）
    return this.hiku(g, '', { table: 'フレキ類', kj: kj, s: [g.D] }, 'both', kj + ' ' + g.D + 'φ');
  };

  // 防火ダンパーに付ける実管。角＝面積×㎡単価（1㎡未満は1㎡）、丸＝1台いくら（長さでは変わらない）。らくらくの過去の見積と同じ
  Ate.prototype.jikan = function (g, ov) {
    var zs = ov.zs || (/SUS/.test(g.material) ? '1.5tSUS' : '1.6t鋼板'), name = '実管 ' + g.size, o;
    if (g.maru) { o = this.hiku(g, '', { table: '実管ダクト', kj: '実管（丸）', zs: zs, s: [g.D, 'L'] }, 'both', name); if (o.hyoji) o.hyoji = ['実管 ' + zs, g.D + 'φ×' + g.L + 'L']; return o; }
    var kh = ov.kh || g.koho || '共板', s = [g.W, g.H, g.L]; if (kh !== '共板') kh = 'FG';
    o = ichidai(this.hiku(g, '', { table: '実管ダクト', kj: '実管（角）', zs: zs, kh: kh, inn: ov.inn || (/1\.5/.test(zs) ? 1.5 : 1.6), s: s }, 'both', name), g, Math.max(1, r2(2 * (g.W + g.H) * g.L / 1e6)), s, g.memo);
    if (o.hyoji) o.hyoji = ['実管 ' + zs + '（' + (kh === 'FG' ? 'アングル' : kh) + '）', g.W + '×' + g.H + '×' + g.L + 'L']; return o;
  };
  Ate.prototype.canvas = function (g, ov) { var o = this.hiku(g, '', { table: 'キャンバス', kj: ov.kj || g.nuno }, 'both', g.name); o.note.push('まわりの長さ×数の合計（m）で出しました'); return o; };
  // ㎡で入れたチャンバー・6面ボックス：選んだ仕様・材質・板厚の㎡単価
  Ate.prototype.menseki = function (g, ov) {
    var y = yomu(g.spec), box = /ボックス/.test(g.name), ik = ov.ik || y.ik, kh = box ? '' : ov.kh || y.koho, t = ov.inn || g.thick, zs = ov.zs || zaishitsu(g.material, t), need = {}, name = g.name + ' ' + g.material + ' ' + t + 't';
    if (!ik) need['板厚基準'] = ['低圧', '高圧']; if (!box && !kh) need['工法'] = ['共板', 'FG', '亜鉛FG', 'SUSFG']; if (!zs) need['材質'] = ['亜鉛引鉄板', 'ガルバリウム', 'SUS', '1.6t鋼板'];
    if (Object.keys(need).length) return erabu(g, '', name, need);
    var q = { table: box ? 'ボックス' : 'チャンバー', kj: g.name, ik: ik, zs: zs, kh: kh, inn: t, uchi: ov.uchi != null ? ov.uchi : g.uchi }, memo = '';
    if (kh === 'FG' && !ov.kh) { var c = this.fg('チャンバー', q); if (c.length > 1) return erabu(g, '', name, { '工法': c }); if (c.length === 1 && c[0] !== 'FG') { q.kh = c[0]; memo = 'アングルの単価は「' + c[0] + '」の行だけにあるので、それを当てました'; } }
    var o = this.hiku(g, '', q, 'both', name); if (memo) o.note.push(memo); return o;
  };

  // 単価表に同じ名前の品名が1つだけある物は、自動で当てる（2026-12-14 ユーザー決定）。かっこ・空白・全角半角のちがいは見ない。「撤去 ○○」は撤去工事の表の「○○」。単位が違う物（m と ㎡ など）は、金額がずれるので当てない
  function tani(v) { var n = norm(v); return n === '個' ? '台' : n; }
  function kata(v) { return norm(v).replace(/[()_・~〜\-]/g, ''); }
  // 使う会社が足した種類（拾いの tab が「haikan:冷媒管」の形）→ 単価表の「配管／冷媒管」（2027-01-02）
  function shuC(tab) { var m = /^(dother|haikan|hoon|other):(.+)$/.exec(String(tab || '')); return m ? { dother: 'ダクト', haikan: '配管', hoon: '保温', other: 'その他' }[m[1]] + '／' + m[2] : ''; }
  Ate.prototype.namae = function (name, unit, tab) {
    var c = shuC(tab); if (c) {   // 足した種類の品目は、同じ種類の単価だけを当てる（名前が同じでも、ダクトの表や ほかの種類の単価は当てない）
      var kj = c + '／' + String(name).trim(), jl = this.tk.rows('自社の品物', 'koji', kj); return jl.length && tani(jl[0].r[T.COL.unit]) === tani(unit) ? { table: '自社の品物', kj: kj } : null;
    }
    var ix = this.tk.ix, m = this.namaeIx, te = /^撤去[\s　]/.test(name);
    if (!m) { m = this.namaeIx = {}; Object.keys(ix).forEach(function (t) { var p = t.split('|'); if (p[1] === 'koji') Object.keys(ix[t]).forEach(function (k) { [kata(k)].concat(p[0] === '撤去工事' ? ['撤去 ' + kata(k)] : []).forEach(function (n) { (m[n] = m[n] || []).push({ table: p[0], kj: String(ix[t][k][0].r[0]), unit: tani(ix[t][k][0].r[T.COL.unit]) }); }); }); }); }
    var l = m[te ? '撤去 ' + kata(String(name).replace(/^撤去[\s　]+/, '')) : kata(name)] || []; return l.length === 1 && l[0].unit === tani(unit) ? { table: l[0].table, kj: l[0].kj } : null;
  };
  // 登録した品目（ダンパー・器具など）
  Ate.prototype.hin = function (g, ov) {
    var l = this.hin1(g, ov), n = !ov.table && l.length === 1 && l[0].status === 'erabu' && (l[0].need['単価表'] || l[0].need['形状'] || shuC(g.tab)) ? (this.opt.han > 1 && this.opt.use === 'sei' && g.calc === 'count' && /^キャンバス/.test(g.name) ? { table: 'キャンバス', kj: nuno(g.name) + (/φ/.test(g.size) ? '丸' : '角') } : this.namae(this.opt.han > 1 && g.name === '横補強' ? '補強' : g.name, g.unit, g.tab)) : null;
    if (!n && !ov.table && shuC(g.tab)) return [{ key: g.key, sub: '', kubun: g.kubun, qty: g.qty, unit: g.unit, name: (g.name + ' ' + g.size).trim(), status: 'nashi', why: '「' + shuC(g.tab) + '」の「' + g.name + '」の単価がありません', note: [] }];   // ダクトの表から選ばせない
    if (!n) return l;
    n = Object.assign({}, n, ov); l = this.hin1(g, n); l.forEach(function (o) { o.namae = { table: n.table, kj: n.kj }; }); return l;
  };
  Ate.prototype.hin1 = function (g, ov) {
    if (g.name === 'R管') g = Object.assign({}, g, { name: '片落管' });   // 単価表での呼び名（2026-12-12 ユーザー：同じ物）
    if (g.ik) {
      var tt = g.tsugiAtsu != null ? g.tsugiAtsu : g.thick, mj = g.tsugiAtsu != null;   // mj：版4の丸の継手
      if (mj && ov.ik && !ov.inn) tt = T.maruAtsu(g.name, ov.ik, Math.max.apply(null, [0].concat(sizes(g.size))));   // 仕様を選び直した継手は、その仕様の板厚
      var km7 = this.opt.han > 6 && norm(g.name) === norm('角丸');   // 版7：角丸の板厚は拾いの板厚でなく、長辺から決める（hako）
      var moto = { ik: mj ? T.maruSiyo(g.ik) : g.ik, zs: zaishitsu(g.material, tt), inn: km7 ? null : tt, uchi: g.uchi || 0 }; if (g.koho) moto.kh = g.koho; Object.keys(ov).forEach(function (k) { if (ov[k] != null && ov[k] !== '') moto[k] = ov[k]; }); ov = moto;
    }
    var n = norm(g.name), name = (g.name + ' ' + g.size).trim(), z = sizes(g.size), maru = g.sizeType === 'D' || /Φ/.test(norm(g.size)), koji = this.opt.use !== 'sei', self = this, out = [];
    var s = ov.s || (g.sizeType === 'WH' ? [g.W, g.H] : g.sizeType === 'D' ? [g.D] : z);
    if (g.calc !== 'count' && !ov.table) return [erabu(g, '', name, { '単価表': Object.keys(T.TABLES) })];
    if (ov.table === 'フード類' && hoodM2(ov.kj, [1, 1, 1])) return [this.hood(g, ov, ov.kj, s, name)];
    if (ov.table && ov.kj) return [this.hyo(Object.assign({}, g, { q: { table: ov.table, kj: ov.kj, s: this.oku(ov.table, ov.kj, g.size, s), round: maru } }), ov, name)];   // 表と形状を選んだ物
    var d = n.replace(/^ダンパー/, '').replace(/\(丸\)|_丸$/g, '');
    if (this.opt.han > 1) d = d.replace('実管ナシ', '');   // 実管を付けない FD。本体と取付は FD と同じ
    if (ov.damper) d = norm(ov.damper);
    if (this.tk.rows('ダンパー類', 'koji', d).length || this.tk.rows('ダンパー類', 'koji', d + '_丸').length) {
      if (!s[0]) return [erabu(g, '', name, { 'サイズ': [] })];
      var zs = ov.zs || '1.6t鋼板', one = maru || s.length < 2, b = this.hiku(g, '本体', { table: 'ダンパー類', kj: d, zs: zs, s: one ? [s[0]] : [s[0], '', s[1]], round: one }, 'sei', name);
      if (!ov.zs) b.note.push('材質は鋼板製（1.6t）で当てました'); out.push(b);
      if (koji) { var tk = ov.tori || TORI_DAMPER[d] || (this.opt.han > 1 && /^(HFD|SED)$/.test(d) ? 'FD･FVD･SFD' : '');   // HFD・SED の取付は、過去の見積で FD と同じ欄
        out.push(tk ? this.hiku(g, '取付', { table: 'ダンパー取付', kj: tk, zs: '', s: one ? [s[0]] : s, round: one, by: 'W×H' }, 'tori', name + ' 取付') : erabu(g, '取付', name + ' 取付', { '取付の種類': ['VD･CD･MD', 'FD･FVD･SFD'] })); }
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
        var ta = ov.tori || (this.opt.han > 1 && norm(kj) === 'CL' ? 'ブリーズカームライン' : toriKigu(kj)), rt = this.ran('器具類取付', ta), st = rt.haba ? s : rt.s.some(function (v) { return v.length; }) ? this.oku('器具類取付', ta, g.size, s) : (b2.q ? b2.q.s : s5);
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
    var kyu = q.table === '丸ダクト' && this.opt.han < 4 && q.ik;   // 版3までの丸：板厚は選ばせず、板厚基準と太さで決める
    [['板厚基準', 'ik'], ['材質', 'zs'], ['工法', 'kh'], ['板厚', 'inn']].forEach(function (p) { var v = r[p[0]]; if (q[p[1]] != null && q[p[1]] !== '') return; if (kyu && p[1] === 'inn') return; if (v.length === 1) q[p[1]] = v[0]; else if (v.length > 1) need[p[0]] = v; });
    var s = (q.s || []).slice(); r.s.forEach(function (v, i) {
      if (ov.sl && ov.sl[i] != null && ov.sl[i] !== '') s[i] = ov.sl[i]; if (!v.length || (s[i] != null && s[i] !== '')) return;
      if (v.length === 1) s[i] = v[0]; else { var nm = ranName(r, i, q.table); need[nm] = v; slot[nm] = i; }
    });
    if (r.haba) { q.by = r.haba; if (!(Number(s[0]) > 0)) need['サイズ（W×H）'] = []; } q.s = s;
    if (q.table === '丸ダクト' && this.opt.han > 3) {   // 版4：仕様（低圧・排煙・厨房排気）を選び、板厚は仕様と太さで決める（2026-12-16）
      if (T.MARU_SIYO.indexOf(q.ik) < 0) { if (q.ik !== '' && q.ik != null) q.ik = ''; need['仕様'] = T.MARU_SIYO; }
      if (need['板厚']) { delete need['板厚']; if (q.ik && Number(s[0]) > 0) q.inn = T.maruAtsu(q.kj, q.ik, Number(s[0])); }
    } else if (q.table === '丸ダクト' && !q.ik && need['板厚'] && Number(s[0]) > 0) { delete need['板厚']; q.inn = T.maruAtsu(q.kj, '', Number(s[0])); }   // 前の版の見積に足した行：板厚が空なら、太さで一般の板厚
    if (q.table === '丸ダクト' && this.opt.han > 2) q.fk = 1;   // 版3：継手の原価はフカガワの仕切値
    if (q.table === '丸ダクト' && this.opt.han < 4 && q.ik) q.kyu = 1;   // 版3まで：板厚基準と太さで板厚を決めて引く
    name = name || [q.kj].concat(s).filter(function (v) { return v !== '' && v != null; }).join(' ');
    if (Object.keys(need).length) return Object.assign(erabu(g, '', name, need), { slot: slot, qq: q });
    return this.hiku(g, '', q, iru || (BOTH[q.table] ? 'both' : 'any'), name);
  };
  // ボックス・チャンバー：面積（㎡）×単価。６面＝全部の面、５面＝W×H の1面を引く（過去の見積の面積と同じ出し方）
  function hakoM2(kj, s) { var w = s[0], h = s[1], l = s[2], a = 2 * (w * h + w * l + h * l); return (a - (/^5面/.test(norm(kj)) ? w * h : 0)) / 1e6; }
  // 角丸：（角のまわり＋丸のまわり）÷2×長さ。らくらくの過去の拾い47行と同じ
  // 版7：角丸の板厚。角の長辺で、施工要領書の表（なぞって君と同じ）。共板＝No.9・アングル低圧＝No.4・アングル高圧＝No.7。共通は低圧の表。表の外（共板の1500超・共板の高圧）は手で選ぶ
  var KM_ATSU = { kyo: [[450, 0.5], [750, 0.6], [1500, 0.8]], ang: [[450, 0.5], [750, 0.6], [1500, 0.8], [2200, 1], [Infinity, 1.2]], angHi: [[450, 0.8], [1200, 1], [Infinity, 1.2]] };
  function kakumaruAtsu(ik, kh, s) {
    var L = Math.max(Number(s[0]) || 0, Number(s[1]) || 0), a = /FG|ＦＧ|アングル/i.test(String(kh || '')), hi = /高圧/.test(String(ik || ''));
    if (!(L > 0) || !kh || hi && !a) return null;
    var r = (a ? (hi ? KM_ATSU.angHi : KM_ATSU.ang) : KM_ATSU.kyo).filter(function (x) { return L <= x[0]; })[0]; return r ? r[1] : null;
  }
  function kakumaruM2(s) { return (2 * (s[0] + s[1]) + Math.PI * s[3]) / 2 * s[2] / 1e6; }
  // フード：天井の面＋まわりの4面（高さは100mm足す）。過去の見積書の面積と同じ出し方。面積で出さないフードは 0
  // SUS2重フードは、まわりの4面を2回数える（らくらくの過去の拾い38行・見積の金額と同じ。mae＝2026-12-14 より前の見積は1回のまま）
  function hoodM2(kj, s, mae) { return /^(亜鉛|ボンデ|SUS|SUS2重)フード$/.test(norm(kj)) ? (s[0] * s[1] + 2 * (s[0] + s[1]) * (s[2] + 100) * (!mae && /2重/.test(norm(kj)) ? 2 : 1)) / 1e6 : 0; }
  // ㎡の単価 → 1台の単価（10円に丸める）
  function ichidai(o, g, m2, s, memo, jitsu) {   // jitsu＝1㎡に満たなくても切り上げない本当の面積（㎡ｍ数に使う）
    if (memo) o.note.push(memo);
    var f = function (v) { return v == null ? v : Math.round(v * m2 / 10 + 1e-9) * 10; }, p = o.mitsumori, k = o.genka, h = o.hyoji;
    o.unit = g.unit || '台'; o.qty = g.qty; if (!p) return o;
    o.men = { m2: m2, jitsu: jitsu != null ? jitsu : m2, sei: p.seisaku, tori: p.toritsuke, gSei: k && k.seisaku, gTori: k && k.toritsuke }; o.mitsumori = { seisaku: f(p.seisaku), toritsuke: f(p.toritsuke), fukugo: f(p.seisaku) + f(p.toritsuke) };
    if (k) o.genka = { seisaku: f(k.seisaku), toritsuke: f(k.toritsuke), fukugo: f(k.seisaku) + f(k.toritsuke) };
    if (h) o.hyoji = [h[2] || h[0], s.filter(function (v) { return v > 0; }).join('×') || m2 + '㎡/台']; return o;
  }
  Ate.prototype.hood = function (g, ov, kj, s, name) {
    if (!(s[0] > 0 && s[1] > 0 && s[2] > 0)) return erabu(g, '', name, { 'サイズ（W×D×H）': [] });
    var hm = r2(hoodM2(kj, s, this.opt.han < 2 && !g.men2 && norm(g.name) !== norm(kj))); return ichidai(this.hiku(g, '', { table: 'フード類', kj: kj, s: s }, 'both', name), g, Math.max(1, hm), s, '', hm);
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
    var atsu = ''; if (km && this.opt.han > 6 && !ov.inn) { var ta = kakumaruAtsu(ov.ik, ov.kh, s); if (ta) { ov = Object.assign({}, ov, { inn: ta }); atsu = '板厚は長辺 ' + Math.max(s[0], s[1]) + ' から ' + ta + 't' + (root.HJ_KAI ? '' : '（施工要領書の表）'); } }
    if (!ov.ik) need['板厚基準'] = ['低圧', '高圧'];
    if (!ov.zs) need['材質'] = km ? ['亜鉛引鉄板', 'ガルバリウム', 'SUS', '塩ビ被覆鉄板'] : ['亜鉛引鉄板', 'ガルバリウム', 'SUS', '1.6t鋼板'];
    if (!box && !ov.kh) need['工法'] = ['共板', 'FG', '亜鉛FG', 'SUSFG'];
    if (!ov.inn) need['板厚'] = [0.5, 0.6, 0.8, 1, 1.2, 1.6];
    if (ov.uchi == null && !km) need['内貼'] = [0, 25, 50];
    if (Object.keys(need).length) return erabu(g, '', name, need);
    var memo = ''; if (g.ik && !box && ov.kh === 'FG') { var c = this.fg(sho ? '消音エルボ' : km ? '角丸' : 'チャンバー', { kj: k, ik: ov.ik, zs: ov.zs, inn: ov.inn, uchi: ov.uchi || 0 }); if (c.length === 1 && c[0] !== 'FG') { ov = Object.assign({}, ov, { kh: c[0] }); memo = 'アングルの単価は「' + c[0] + '」の行だけにあるので、それを当てました'; } }
    if (atsu) memo = memo ? atsu + '。' + memo : atsu;
    var jm = r2(ov.m2 > 0 ? ov.m2 : km ? kakumaruM2(s) : hakoM2(k, s)), m2 = km && this.opt.han > 6 ? 1 : jm; if (!sho && m2 < 1) m2 = 1;
    var o = ichidai(this.hiku(g, '', { table: box ? 'ボックス' : sho ? '消音エルボ' : km ? '角丸' : 'チャンバー', kj: k, ik: ov.ik, zs: ov.zs, kh: ov.kh || '', inn: ov.inn, uchi: km ? 0 : ov.uchi || 0, s: s }, 'both', name), g, m2, s, memo, jm);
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
    var self = this, out = [];
    rows.forEach(function (g) {
      var ov = self.opt.over[g.key] || {}, l = self[g.kind] ? self[g.kind](g, ov) : [];
      out = out.concat(l);
    });
    (tsugite || []).forEach(function (x, i) {
      out.push(self.hiku({ key: '継手' + i, kubun: x.kubun, qty: Number(x.qty) || 0, unit: '個' }, '継手', self.opt.han > 3 ? { table: '丸ダクト', kj: x.kj, ik: x.ik, zs: x.zs, inn: x.inn || T.maruAtsu(x.kj, x.ik, (x.s || [])[0]), s: x.s } : { table: '丸ダクト', kj: x.kj, ik: x.ik, zs: x.zs, s: x.s, kyu: 1 }, 'both', x.kj + ' ' + (x.s || []).filter(Boolean).join('×') + 'φ'));
    });
    return out;
  };

  var api = { HAN: HAN, kawaru: kawaru, Ate: Ate, matomeru: matomeru, kingaku: kingaku, yomu: yomu, zaishitsu: zaishitsu, hakoM2: hakoM2, kakumaruM2: kakumaruM2, kakumaruAtsu: kakumaruAtsu, ranName: ranName, hoodM2: hoodM2, TORI_DAMPER: TORI_DAMPER, toriKigu: toriKigu };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HajiiteAte = api;
})(typeof window !== 'undefined' ? window : this);

;(window.HJ_HAN = window.HJ_HAN || {})['ate.js'] = 'hk20270102-06t01021833';
