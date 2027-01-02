/* ============================================================================
 * はじいて君（見積アプリ） — 別案の金額を並べる（2026-12-29）
 * Copyright (c) 2026 エクスケアダクト. All rights reserved.
 * 社外秘。許可なく複製・改変・再配布・解析・他システムへの流用を禁じます。
 *
 * 見積（M）と拾い（items）は書きかえず、写しに「替え方」を当てて、今の計算（mitsu.js・ate.js）で金額を出す。
 * M.betsu に覚えるのは替え方だけ（金額と単価は覚えない。開くたびに計算する）。3つまで。
 *   { id, na, maru: true|false, kei: { '600×300': 450 か 0（丸にしない） }, siyo: { 'rect|仕様の名前': 新しい名前 }, zai: { 今の材質: 新しい材質 }, flex: { 今の種類: 新しい種類 } }
 * 替えられない物は勝手に決めない。そのまま残して、名前と数を nokori で返す。丸の継手は足さない（取付費も入れない）。
 * ここには単価の数字を書かない（公開のリポジトリに入るため）。
 * ========================================================================== */
(function (root) {
  'use strict';
  var node = typeof module !== 'undefined' && module.exports;
  var Mi = node ? require('./mitsu.js') : root.HajiiteMitsu, A = node ? require('./ate.js') : root.HajiiteAte, T = node ? require('./tanka.js') : root.HajiiteTanka, J = node ? require('./juryo_calc.js') : root.JuryoCalc;
  var MAX = 3, ZAI = ['亜鉛鉄板', 'ガルバリウム鋼板', 'ステンレス鋼板'];
  function utsusu(o) { return JSON.parse(JSON.stringify(o)); }
  function r1(v) { return Math.round(v * 10 + 1e-9) / 10; }

  // 相当直径（mm）。a・b は角ダクトの2辺
  function soto(a, b) { a = Number(a) || 0; b = Number(b) || 0; return a > 0 && b > 0 ? 1.3 * Math.pow(a * b, 0.625) / Math.pow(a + b, 0.25) : 0; }
  // 規格の径：単価表の丸ダクト直管にある径。単価表に無いときは、ダクトメーカーの質量表の径
  function kikakuKei(tk, use) {
    var h = {}; (tk && tk.rows ? tk.rows('丸ダクト', use === 'sei' ? 'sei' : 'koji', '直管') : []).forEach(function (x) { var v = T.num(x.r[T.COL.s1]); if (v > 0) h[v] = 1; });
    var l = Object.keys(h); if (!l.length) l = Object.keys(J.SP); return l.map(Number).sort(function (a, b) { return a - b; });
  }
  function kiriage(d, kei) { for (var i = 0; i < kei.length; i++) if (kei[i] >= d - 1e-6) return kei[i]; return null; }   // 規格の径より太い物は null（決めない）
  function skey(W, H) { return Math.max(W, H) + '×' + Math.min(W, H); }
  // 角の仕様 → 丸の仕様（低圧・排煙・厨房排気）。丸の高圧は無いので null
  function maruSpec(C, name) {
    var s = T.maruSiyo(name) || (A.yomu(name).ik === '低圧' ? '低圧' : ''); if (!s || /高圧/.test(name)) return null;
    return (C.SPECS.round || []).find(function (x) { return T.maruSiyo(x.name) === s; }) || null;
  }
  // 手拾い入力の角ダクトの寸法と長さ。打ち込みの控えか、その行の覚え書き。面積が合わない物（数だけ直した物など）は決めない
  function teSun(C, t) {
    var g = t.g; if (!g || g.kind !== 'rect') return null; var m = /^(\d+(?:\.\d+)?)×(\d+(?:\.\d+)?)[\s　]+(\d+(?:\.\d+)?)m$/.exec(String(t.memo || '')); if (!m) return null;
    var o = { W: Number(m[1]), H: Number(m[2]), L: Number(m[3]) }; return Math.abs(C.round2(C.rectAreaM2(o.W, o.H, o.L)) - Number(g.qty)) < 0.011 ? o : null;
  }
  function flexNa(C, f) { return f.fk === '保温付' ? '保温フレキ' : C.FLEX.indexOf(f.fk) >= 0 ? f.fk : 'アルミ二重フレキ'; }   // 付属品のフレキ（calc.js の bunkai と同じ読み方）
  function flexIn(it, na) { if (na === '保温フレキ' || na === 'アルミ二重フレキ') { it.insul = na === '保温フレキ'; delete it.fk; } else { it.insul = false; it.fk = na; } }

  // 今の見積にある物（替え方の欄に出す）
  function aru(C, tk, M, ds, items) {
    var dm = {}, sz = {}, si = {}, za = {}, fl = {}, kei = kikakuKei(tk, M.opt.use); ds.forEach(function (d) { dm[d.id] = d; });
    function size(W, H, L) { if (!(W > 0 && H > 0 && L > 0)) return; var k = skey(W, H), a = sz[k] = sz[k] || { key: k, W: Math.max(W, H), H: Math.min(W, H), len: 0 }; a.len = r1(a.len + L); }
    items.forEach(function (it) {
      var d = dm[it.drawingId]; if (!d) return; var L = C.itemLenM(it, Number(d.scale) || 0);
      if ((it.kind === 'rect' || it.kind === 'round') && L > 0) { si[it.kind + '|' + C.specName(it)] = 1; za[it.material || ''] = 1; if (it.kind === 'rect') size(Number(it.W), Number(it.H), L); }
      if (it.kind === 'hin' && it.ik && it.material) za[it.material] = 1;
      if (it.kind === 'flex' && L > 0) fl[C.flexName(it)] = 1; if (it.fz && it.fz.flex && it.fz.flex.q > 0) fl[flexNa(C, it.fz.flex)] = 1;
    });
    M.tasu.forEach(function (t) {
      var g = t.g; if (!g) return; if (g.kind === 'rect' || g.kind === 'round') { si[g.kind + '|' + g.spec] = 1; za[g.material || ''] = 1; var s = teSun(C, t); if (s) size(s.W, s.H, s.L); }
      if (g.kind === 'hin' && g.ik && g.material) za[g.material] = 1;
      if (g.kind === 'hyo' && g.q.table === 'フレキ類') fl[g.q.kj] = 1;
    });
    var l = Object.keys(sz).map(function (k) { var a = sz[k]; a.d = soto(a.W, a.H); a.D = kiriage(a.d, kei); return a; }).sort(function (a, b) { return b.W - a.W || b.H - a.H; });
    return { kei: kei, sizes: l, siyo: Object.keys(si).sort(), zai: Object.keys(za).filter(Boolean).sort(), flex: Object.keys(fl).sort() };
  }

  /* 替え方 b を写しに当てる。返り：{ M, items, kae（丸にした本数）, m（丸にした長さ）, nokori:[{na, n, unit, why}] } */
  function kaeru(C, tk, M, ds, items, b, ar) {
    var m2 = utsusu(M), it2 = [], nk = {}, nl = [], n = 0, len = 0, dm = {}; ar = ar || aru(C, tk, M, ds, items); ds.forEach(function (d) { dm[d.id] = d; }); m2.betsu = [];
    var D0 = {}; ar.sizes.forEach(function (s) { D0[s.key] = s.D; });
    function nokosu(na, q, unit, why) { var k = na + '|' + unit + '|' + why; if (!nk[k]) { nk[k] = { na: na, n: 0, unit: unit, why: why }; nl.push(nk[k]); } nk[k].n = Math.round((nk[k].n + q) * 100) / 100; }
    function keiOf(W, H) { var k = skey(W, H), v = (b.kei || {})[k]; return v != null ? v : D0[k]; }   // 0＝丸にしない、null＝規格の径より太い
    function siyoOf(kind, na) { var w = (b.siyo || {})[kind + '|' + na]; return w && w !== na ? (C.SPECS[kind] || []).find(function (s) { return s.name === w; }) || null : null; }
    function zaiOf(z) { return (b.zai || {})[z] || z; }
    function maruDe(kind, W, H, na, L) {   // 丸にするなら { D, sp }
      if (kind !== 'rect' || !b.maru) return null; var D = keiOf(W, H), sp = maruSpec(C, na), nm = '角ダクト ' + W + '×' + H;
      if (D === 0) return null;
      if (!D) { nokosu(nm, L, 'm', '規格の径より太い'); return null; }
      if (!sp) { nokosu(nm, L, 'm', '丸の仕様が無い（' + String(na).replace(/（要領書.*?）/, '') + '）'); return null; }
      n++; len += L; return { D: D, sp: sp };
    }
    items.forEach(function (o) {
      var it = utsusu(o), d = dm[it.drawingId], fz = it.fz; it2.push(it); if (!d) return;
      if (it.kind === 'flex') { var f0 = C.flexName(it), f1 = (b.flex || {})[f0]; if (f1 && f1 !== f0) flexIn(it, f1); }
      if (fz && fz.flex) { var g0 = flexNa(C, fz.flex), g1 = (b.flex || {})[g0]; if (g1 && g1 !== g0) fz.flex.fk = g1 === '保温フレキ' ? '保温付' : g1; }
      if (it.kind === 'hin' && it.ik && it.material) it.material = zaiOf(it.material);
      if (it.kind !== 'rect' && it.kind !== 'round') return;
      it.material = zaiOf(it.material || '') || it.material;
      var na = C.specName(it), sp = siyoOf(it.kind, na); if (sp) { it.spec = sp.id; delete it.specRows; delete it.specName; na = sp.name; }
      var L = C.itemLenM(it, Number(d.scale) || 0), mr = L > 0 ? maruDe(it.kind, Number(it.W), Number(it.H), na, L) : null; if (!mr) return;
      var y = utsusu(it); ['fz', 'W', 'H', 'thick', 'specRows', 'specName'].forEach(function (k) { delete y[k]; }); y.kind = 'round'; y.D = mr.D; y.spec = mr.sp.id; it2.push(y);
      it.segs = []; it.rises = [];   // 元の角は長さ0で残す。付いているダンパー・箱・短管などは、角のサイズのまま出る
    });
    m2.tasu.forEach(function (t) {
      var g = t.g, k = 'te:' + t.id, mae; if (!g) return; mae = JSON.stringify(g);
      if (g.kind === 'hyo' && g.q.table === 'フレキ類' && (b.flex || {})[g.q.kj]) g.q.kj = b.flex[g.q.kj];
      if ((g.kind === 'hyo' && g.q.table === '丸ダクト') || (g.kind === 'sunpo' && /^(ボックス|チャンバー|消音エルボ|角丸)$/.test(g.table))) { var h = g.kind === 'hyo' ? g.q : g; Object.keys(b.zai || {}).forEach(function (z) { if (h.zs && T.norm(h.zs) === T.norm(A.zaishitsu(z, h.inn)) && JSON.stringify(g) === mae) h.zs = A.zaishitsu(b.zai[z], h.inn); }); }
      if (g.kind === 'hin' && g.ik && g.material) g.material = zaiOf(g.material);
      if (g.kind === 'rect' || g.kind === 'round') {
        g.material = zaiOf(g.material || '');
        var s = teSun(C, t), sp = siyoOf(g.kind, g.spec); if (sp) {
          if (g.kind === 'round' || s) { var v = g.kind === 'round' ? g.D : Math.max(s.W, s.H), sp0 = (C.SPECS[g.kind] || []).find(function (x) { return x.name === g.spec; }); if (!sp0 || g.thick == null || C.thicknessFor(sp0, v) === g.thick) g.thick = C.thicknessFor(sp, v); g.spec = sp.name; }   // 板厚を手で決めた物は、その板厚のまま
          else nokosu('手拾いの角ダクト', g.qty, '㎡', '寸法が分からない');
        }
        if (g.kind === 'rect' && b.maru) { if (!s) { if (!sp) nokosu('手拾いの角ダクト', g.qty, '㎡', '寸法が分からない'); } else { var mr = maruDe('rect', s.W, s.H, g.spec, s.L); if (mr) t.g = { kind: 'round', spec: mr.sp.name, material: g.material, thick: C.thicknessFor(mr.sp, mr.D), D: mr.D, unit: 'm', qty: s.L }; } }
      }
      if (JSON.stringify(t.g) !== mae) delete m2.over[k];   // 前の物で選んだ工法・材質は、替えた物には使わない
    });
    if (b.maru && n) {   // 角のまま残した継手・付属
      items.reduce(function (a, it) { return a.concat(dm[it.drawingId] ? C.bunkai(it) : []); }, []).forEach(function (it) {
        if (it.kind !== 'hin' || it.maru || it.jkn || it.zai === 'maru' || !(Number(it.W) > 0 && Number(it.H) > 0) || ['rect', 'damper'].indexOf(C.itemTab(it)) < 0) return;
        var q = C.hinValue(it, C.itemQty(it, Number(dm[it.drawingId].scale) || 0)); if (q > 0) nokosu(it.name, q, it.unit || '個', '');
      });
      M.tasu.forEach(function (t) { var g = t.g; if (!g || g.maru || !(g.qty > 0)) return; if (g.kind === 'sunpo' && g.table !== 'フード類' || g.kind === 'hin' && g.W > 0 && g.H > 0 && ['rect', 'damper'].indexOf(g.tab) >= 0 || g.kind === 'hyo' && /^(ダンパー類|キャンバス)$/.test(g.q.table) && (g.q.s || []).filter(Boolean).length > 1) nokosu(Mi.moji(g.name || g.kj || g.q.kj), Number(g.qty), g.unit || '台', ''); });
    }
    return { M: m2, items: it2, kae: n, m: r1(len), nokori: nl };
  }

  function gyo(R) { var l = []; R.groups.forEach(function (g) { g.rows.forEach(function (x) { l.push(x); }); }); return l; }
  function matome(R) {   // 種類ごとの金額と、金額が決まらない行
    var s = {}, o = { kei: R.kei, sec: s, nashi: 0, erabu: 0, na: [] };
    R.groups.forEach(function (g) { g.secs.forEach(function (x) { s[x.name] = (s[x.name] || 0) + x.kei; }); });
    gyo(R).forEach(function (x) { if (x.status !== 'ok') { o[x.status]++; o.na.push([x.name, x.spec].filter(Boolean).join(' ')); } }); return o;
  }
  /* 並べる。R0＝今の見積（tsukuru の返り）。元の M・items は変えない
     返り：{ ima:{kei,sec,nashi,erabu}, an:[{ b, kei, sec, nashi, erabu, na, sa, kae, m, nokori, hazure }], secs:[種類の名前], aru } */
  function kuraberu(C, tk, M, ds, items, koujiList, R0) {
    var ar = aru(C, tk, M, ds, items), a0 = matome(R0), r0 = {}, secs = {}; gyo(R0).forEach(function (x) { r0[x.id] = x; }); Object.keys(a0.sec).forEach(function (k) { secs[k] = 1; });
    var an = (M.betsu || []).slice(0, MAX).map(function (b) {
      var k = kaeru(C, tk, M, ds, items, b, ar), R = Mi.tsukuru(C, tk, k.M, ds, k.items, koujiList), o = matome(R), aruId = {}; gyo(R).forEach(function (x) { aruId[x.id] = x; });
      o.b = b; o.sa = o.kei - a0.kei; o.kae = k.kae; o.m = k.m; o.nokori = k.nokori; Object.keys(o.sec).forEach(function (s) { secs[s] = 1; });
      // 手で直した単価・数の行：無くなった行と、数を手で決めたまま拾いの数だけ変わった行
      o.hazure = Object.keys(M.te || {}).filter(function (id) { return r0[id] && (!aruId[id] || aruId[id].teQ && aruId[id].raw !== r0[id].raw); }).map(function (id) { return [r0[id].name, r0[id].spec].filter(Boolean).join(' '); }); return o;
    });
    return { ima: a0, an: an, secs: Mi.SEC.filter(function (s) { return secs[s]; }), aru: ar };
  }
  function shin(M, maru) {   // 新しい別案（名前は 別案1〜3 の空いている番号）
    var i = 1, l = M.betsu || []; while (l.some(function (b) { return b.na === '別案' + i; })) i++;
    return { id: l.reduce(function (m, b) { return Math.max(m, b.id); }, 0) + 1, na: '別案' + i, maru: !!maru, kei: {}, siyo: {}, zai: {}, flex: {} };
  }

  var api = { MAX: MAX, soto: soto, kikakuKei: kikakuKei, kiriage: kiriage, skey: skey, maruSpec: maruSpec, teSun: teSun, aru: aru, kaeru: kaeru, kuraberu: kuraberu, shin: shin };
  if (node) { module.exports = api; return; }

  // ---------------- 画面（見積の上の帯の「別案」。帯の下に出す） ----------------
  var H = root.HAJIITE, UI = root.NTSM_UI, S = root.__hiroi, C = root.HiroiCalc, esc = UI.esc, bx = document.getElementById('hjKan'), sel = null;
  function yen(n) { return n < 0 ? '−' + H.yen(-n) : H.yen(n); }
  function sa(n) { return n > 0 ? '＋' + H.yen(n) : n < 0 ? '−' + H.yen(-n) : '0'; }
  function siyoNa(n) { return String(n).replace(/（(要領書|消防予).*?）/, ''); }
  function op(l, v) { return l.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(v) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join(''); }
  function dasu(R) {
    var M = H.G.M, l = M.betsu || [];
    if (!l.length) return '<div class="hjKanH"><b>別案の金額を並べる</b><button type="button" class="go" data-bt="maru">角ダクトを丸にした別案</button><button type="button" class="go" data-bt="hoka">仕様・材質・フレキを替えた別案</button><span class="hint">今の見積と拾いは変わりません</span></div>';
    var ds = S.proj.drawings.filter(function (d) { return d.scale; }), K = kuraberu(C, H.G.tk, M, ds, S.proj.items, S.proj.master && S.proj.master.kouji, R), a = K.aru;
    if (!l.some(function (b) { return b.id === sel; })) sel = l[0].id; var b = l.find(function (x) { return x.id === sel; }), o = K.an.find(function (x) { return x.b.id === sel; });
    var mada = function (x) { return [x.nashi ? '単価なし ' + x.nashi + '行' : '', x.erabu ? '選ぶ ' + x.erabu + '行' : ''].filter(Boolean).join('・'); };
    var h = '<div class="hjKanH"><b>別案の金額を並べる</b>' + (l.length < MAX ? '<button type="button" data-bt="maru">＋ 角を丸に</button><button type="button" data-bt="hoka">＋ 仕様・材質・フレキ</button>' : '') + '<span class="hint">今の見積・見積書・拾いは変わりません</span></div><div class="hjKan2"><div class="hjKanL"><table class="hjKanT"><thead><tr><th>種類</th><th>今の見積</th>' +
      K.an.map(function (x) { return '<th class="' + (x.b.id === sel ? 'on' : '') + '"><button type="button" data-bt="sel" data-i="' + x.b.id + '">' + esc(x.b.na) + '</button></th><th>差</th>'; }).join('') + '</tr></thead><tbody>' +
      K.secs.map(function (s) { var v = K.ima.sec[s] || 0; return '<tr><td>' + esc(s) + '</td><td>' + yen(v) + '</td>' + K.an.map(function (x) { var w = x.sec[s] || 0; return '<td>' + yen(w) + '</td><td class="sa">' + (w === v ? '' : sa(w - v)) + '</td>'; }).join('') + '</tr>'; }).join('') +
      '<tr class="z"><td>合計（税別）</td><td>' + yen(K.ima.kei) + '</td>' + K.an.map(function (x) { return '<td>' + yen(x.kei) + '</td><td class="sa">' + sa(x.sa) + '</td>'; }).join('') + '</tr>' +
      (mada(K.ima) || K.an.some(mada) ? '<tr class="na"><td>合計に入っていない行</td><td>' + mada(K.ima) + '</td>' + K.an.map(function (x) { return '<td colspan="2">' + mada(x) + '</td>'; }).join('') + '</tr>' : '') + '</tbody></table>';
    var ct = [];
    if (o.na.length) ct.push('<b class="na">金額が決まらない行：</b>' + esc(o.na.join('、')));
    if (b.maru) {
      var nm = o.nokori.filter(function (x) { return !x.why; }), ng = o.nokori.filter(function (x) { return x.why; });
      if (nm.length) ct.push('<b>角のまま残した継手・付属 ' + nm.length + '件：</b>' + nm.map(function (x) { return esc(x.na) + ' ' + H.kazu(x.n) + esc(x.unit); }).join('、'));
      if (ng.length) ct.push('<b>丸にできなかった角ダクト ' + ng.length + '件：</b>' + ng.map(function (x) { return esc(x.na) + ' ' + H.kazu(x.n) + esc(x.unit) + '（' + esc(x.why) + '）'; }).join('、'));
      if (o.kae && M.opt.use !== 'sei' && M.opt.tsugi === 'ritsu') ct.push('<b>丸の継手</b>は、今の決まり「直管×率（同上継手類）」で入っています'); else if (o.kae) ct.push('<b>丸の継手は足していません</b>（エルボなどの数は自動では決められません）');
    } else if (o.nokori.length) ct.push('<b>替えられなかった物 ' + o.nokori.length + '件：</b>' + o.nokori.map(function (x) { return esc(x.na) + ' ' + H.kazu(x.n) + esc(x.unit) + '（' + esc(x.why) + '）'; }).join('、'));
    if (o.hazure.length) ct.push('<b>手で直した行のうち、別案に合わない物 ' + o.hazure.length + '件：</b>' + esc(o.hazure.join('、')));
    h += ct.map(function (c) { return '<p>' + c + '</p>'; }).join('') + '</div><div class="hjKanR"><div class="hjKanN"><input data-bn="na" value="' + esc(b.na) + '" maxlength="20" title="別案の名前"><label><input type="checkbox" data-bn="maru"' + (b.maru ? ' checked' : '') + '> 角ダクトを丸（スパイラル）にする</label><button type="button" data-bt="kesu">この別案を消す</button></div>';
    if (b.maru) h += (a.sizes.length ? '<div class="hjKanS"><table class="hjKanT"><thead><tr><th>角</th><th>長さ</th><th>相当直径</th><th>丸</th></tr></thead><tbody>' + a.sizes.map(function (s) {
      var v = (b.kei || {})[s.key], dm = o.nokori.reduce(function (a, x) { return a + (x.why && x.unit === 'm' && (x.na === '角ダクト ' + s.W + '×' + s.H || s.W !== s.H && x.na === '角ダクト ' + s.H + '×' + s.W) ? x.n : 0); }, 0), hd = '<tr><td>' + s.key + '</td><td>' + H.kazu(s.len) + 'm</td><td>' + s.d.toFixed(1) + '</td><td>';
      if (s.D && dm >= s.len - 0.05) return hd + '丸にできません</td></tr>';   // 高圧など、丸の仕様が無い物だけのサイズ
      return hd + '<select data-bk="' + s.key + '"><option value="0"' + (v === 0 || v == null && !s.D ? ' selected' : '') + '>角のまま</option>' + op(a.kei.map(function (d) { return [d, 'φ' + d]; }), v != null ? v : s.D) + '</select>' + (v != null && v !== s.D ? ' <i class="te">手で変更</i>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p>角ダクトの直管がありません</p>') +
      '<p class="hint">丸の初めの値＝相当直径 1.3×(a×b)<sup>0.625</sup>÷(a＋b)<sup>0.25</sup>（a・b は角の2辺 mm）を、単価表にある丸の径へ切り上げ</p>';
    var kae = function (t, na, ran, l2, ko) { return l2.length ? '<tr><td>' + t + '</td><td>' + esc(na) + '</td><td>→ <select data-bs="' + ran[0] + '" data-bi="' + esc(ran[1]) + '">' + op([['', '今のまま']].concat(l2), ko || '') + '</select></td></tr>' : ''; };
    h += '<table class="hjKanT kae"><tbody>' + a.siyo.map(function (k) { var p = k.split('|'), nm2 = p.slice(1).join('|'); return kae(p[0] === 'rect' ? '仕様（角）' : '仕様（丸）', siyoNa(nm2), ['siyo', k], (C.SPECS[p[0]] || []).filter(function (s) { return s.name !== nm2; }).map(function (s) { return [s.name, siyoNa(s.name)]; }), (b.siyo || {})[k]); }).join('') +
      a.zai.map(function (z) { return kae('材質', z, ['zai', z], ZAI.filter(function (x) { return x !== z; }).map(function (x) { return [x, x]; }), (b.zai || {})[z]); }).join('') +
      a.flex.map(function (f) { return kae('フレキ', f, ['flex', f], ['保温フレキ', 'アルミ二重フレキ'].concat(C.FLEX).filter(function (x) { return x !== f; }).map(function (x) { return [x, x]; }), (b.flex || {})[f]); }).join('') + '</tbody></table>' +
      '<p class="hint">仕様は直管だけ、材質は直管・継手・箱に効きます</p></div></div>';
    return h;
  }
  function naosu(fn) { H.ato(function () { H.naosu(function (M) { M.betsu = utsusu(M.betsu || []); fn(M.betsu.find(function (b) { return b.id === sel; }), M); }); }); }
  bx.addEventListener('click', function (e) {
    var t = e.target.closest('[data-bt]'); if (!t) return; var k = t.getAttribute('data-bt');
    if (k === 'sel') { sel = Number(t.getAttribute('data-i')); H.byoga(); return; }
    if (k === 'kesu') { naosu(function (b, M) { M.betsu = M.betsu.filter(function (x) { return x !== b; }); }); UI.toast('別案を消しました（「戻す」で戻せます）'); return; }
    if ((H.G.M.betsu || []).length >= MAX) return;
    H.naosu(function (M) { var b = shin(M, k === 'maru'); M.betsu = (M.betsu || []).concat(b); sel = b.id; });
  });
  bx.addEventListener('change', function (e) {
    var t = e.target, n = t.getAttribute('data-bn'), k = t.getAttribute('data-bk'), s = t.getAttribute('data-bs');
    if (n === 'na') { var v = t.value.trim(); naosu(function (b) { if (v) b.na = v; }); }
    else if (n === 'maru') { var c = t.checked; naosu(function (b) { b.maru = c; }); }
    else if (k) { var d = Number(t.value); naosu(function (b) { b.kei = b.kei || {}; b.kei[k] = d; }); }
    else if (s) { var i = t.getAttribute('data-bi'), w = t.value; naosu(function (b) { b[s] = b[s] || {}; if (w) b[s][i] = w; else delete b[s][i]; }); }
  });
  api.dasu = dasu; root.HAJIITE_BETSU = api;
})(typeof window !== 'undefined' ? window : this);

;(window.HJ_HAN = window.HJ_HAN || {})['betsuan.js'] = 'hk20270102-03t01021716';
