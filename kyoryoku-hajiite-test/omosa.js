/* ============================================================================
 * はじいて君（見積アプリ） — ダクトの総重量と吊りの数（2026-12-29）
 * Copyright (c) 2026 エクスケアダクト. All rights reserved.
 * 社外秘。許可なく複製・改変・再配布・解析・他システムへの流用を禁じます。
 *
 * 重さは juryo_calc.js（ダクト重量計算アプリの写し）で、直管の 1m の重さ × 長さ。見積の金額には足さない。
 * 元が無い物（継手・箱・ダンパー・フレキ・機器など、決められない仕様・材質）は足さずに、名前と数を nai で返す。推測の重さは入れない。
 * 長さは、拾った長さ×長さの余裕（初め1.1）。重さも吊りも、この長さで出す（2026-12-29 ユーザー「長さに掛ける形に直して、吊りの数も1.1倍で」。前は重さだけに掛けていた）。
 * 吊り＝拾い1本ごとに 長さ÷吊りピッチ を切り上げ。立ち上がり・立ち下がりは吊りに数えない。
 * M.omosa に覚えるのは { p:{ 仕様の鍵: ピッチ m }, k: 長さの余裕（倍） }（変えた物だけ）
 * ========================================================================== */
(function (root) {
  'use strict';
  var node = typeof module !== 'undefined' && module.exports;
  var Mi = node ? require('./mitsu.js') : root.HajiiteMitsu, A = node ? require('./ate.js') : root.HajiiteAte, T = node ? require('./tanka.js') : root.HajiiteTanka, J = node ? require('./juryo_calc.js') : root.JuryoCalc, B = node ? require('./betsuan.js') : root.HAJIITE_BETSU;
  var K0 = 1.1;   // 長さの余裕の初め
  function r1(v) { return Math.round(v * 10 + 1e-9) / 10; }

  // 行の数字を丸めて、足すと合計にぴったり合うようにする（2026-12-29 ユーザー「ぴったり合わす」）。切り捨てたあと、余った分を端数の大きい行から1つずつ足す。合計は本当の合計を丸めた物
  function wakeru(l, n, to, bai) {
    var go = Math.round(l.reduce(function (a, x) { return a + x[n]; }, 0) * bai + 1e-6), v = l.map(function (x) { return Math.floor(x[n] * bai + 1e-6); }), nokori = go - v.reduce(function (a, b) { return a + b; }, 0);
    l.map(function (x, i) { return [x[n] * bai - v[i], i]; }).sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; }).slice(0, Math.max(0, nokori)).forEach(function (p) { v[p[1]]++; });
    l.forEach(function (x, i) { x[to] = v[i] / bai; }); return go / bai;
  }

  // 仕様の名前（と、見積で選んだ工法）→ 重さの計算の仕様。決められない物は { why }
  function shiyo(maru, name, kh) {
    var n = T.norm(name), y = A.yomu(name), sm = /排煙/.test(n), ko = /高圧/.test(n), ku = /厨房/.test(n);
    if (maru) return sm ? { s: 'smi' } : ku ? { why: '丸の厨房排気' } : ko ? { why: '丸の高圧' } : y.ik === '低圧' ? { s: 'sp' } : { why: '仕様が分からない' };
    if (/Zリブ/.test(String(name))) return { why: '共板 Zリブ' };
    if (ku) return kh === '共板' ? { why: '厨房排気の共板' } : { s: 'kit' };   // 施工要領書 No.6＝アングル
    var so = /スライドオン/.test(n), k = y.koho || (/^共板$/.test(kh || '') ? '共板' : kh ? 'FG' : ''); if (!k) return { why: '工法が決まっていない' };
    if (sm) return so ? { why: '排煙のスライドオン' } : { s: k === '共板' ? 'smt' : 'sma' };
    if (ko) return so ? { why: 'スライドオンの高圧（1か2か分からない）' } : k === '共板' ? { why: '高圧の共板' } : { s: 'high' };
    return y.ik === '低圧' ? { s: so ? 'sof' : k === '共板' ? 'tdc' : 'ang' } : { why: '低圧か高圧か分からない' };
  }
  function zaiOf(m) { var n = T.norm(m); return /ガルバ/.test(n) ? '' : /ステンレス|SUS/.test(n) ? 'sus' : /亜鉛|普通|1\.6T鋼板/.test(n) ? 'zn' : ''; }
  // 直管 1m の重さ。x＝{ maru, name, kh, material, W, H, D, t }。返り { s, w } か { why }
  function omosa1(x, k) {
    var sp = shiyo(x.maru, x.name, x.kh), mat = zaiOf(x.material); if (sp.why) return sp;
    if (!mat) return { why: '材質：' + (x.material || 'なし') }; if (!(x.t > 0)) return { why: '板厚が決まらない' };
    if (x.maru ? !(x.D > 0) : !(x.W > 0 && x.H > 0)) return { why: 'サイズが分からない' }; if (x.maru && !J.SP[x.D]) return { why: 'φ' + x.D + ' は質量表に無い' };
    var q = { spec: sp.s, mat: mat, W: x.W, H: x.H, D: x.D, ins: 'no', k: k }; if (J.weight(q).t !== x.t) q.t = x.t;   // 標準の板厚のときは、アプリと同じく板厚を渡さない
    return { s: sp.s, w: J.weight(q).w };
  }

  /* 返り：{ dan:[{ key, name, sub, kg, kgH（画面に出す丸めた重さ）, tsuri, m }], siyo:[{ s, name, m, kg, p, p0, tsuri }], kg, tsuri, m（余裕を掛けた長さ）, tate（吊りに数えない立ち上がり m）, nai:[{ na, n, unit, why }], k } */
  function keisan(C, M, ds, items, R) {
    var O = M.omosa || {}, k = Mi.num(O.k) >= 1 ? Mi.num(O.k) : K0, dm = {}, dan = {}, si = {}, nk = {}, nai = [], tate = 0, kq = {}; ds.forEach(function (d) { dm[d.id] = d; });
    // 見積で選んだ工法（仕様の名前に工法が無い物のため）
    (R ? R.groups : []).forEach(function (g) { g.rows.forEach(function (x) { if (x.q && x.q.table === '角ダクト') { (x.ref || []).forEach(function (r) { if (r[1] === 'it') kq[r[0]] = x.q.kh; }); x.uchi.forEach(function (u) { if (u.te) kq['te:' + u.te.id] = x.q.kh; }); } }); });
    function naiTasu(na, n, unit, why) { if (!(n > 0)) return; var a = na + '|' + unit + '|' + (why || ''); if (!nk[a]) { nk[a] = { na: na, n: 0, unit: unit, why: why || '' }; nai.push(nk[a]); } nk[a].n = Math.round((nk[a].n + n) * 100) / 100; }
    function pOf(s) { var v = Mi.num((O.p || {})[s]); return v > 0 ? v : J.std(s, 'zn').pitch; }
    function choku(kb, x, yoko, tt) {   // 直管1本
      var L = r1(yoko + tt), o; if (!(L > 0)) return; o = omosa1(x, 1);
      if (o.why) { naiTasu((x.maru ? '丸ダクト φ' + x.D : '角ダクト' + (x.W ? ' ' + x.W + '×' + x.H : '')), L, 'm', o.why); return; }
      var key = JSON.stringify(kb), d = dan[key] = dan[key] || { key: key, name: kb[0] || '（工事区分なし）', sub: [kb[1], kb[2]].filter(Boolean).join('　'), kg: 0, tsuri: 0, m: 0 }, s = si[o.s] = si[o.s] || { s: o.s, name: J.SPEC[o.s].name, m: 0, kg: 0, p: pOf(o.s), p0: J.std(o.s, 'zn').pitch, tsuri: 0 };
      var kg = o.w * L * k, n = Math.ceil(yoko * k / s.p - 1e-9); tate += tt; [d, s].forEach(function (a) { a.kg += kg; a.tsuri += n; a.m += L * k; });
    }
    items.forEach(function (o) {
      var d = dm[o.drawingId]; if (!d) return; var sc = Number(d.scale) || 0, kb = C.kubunOf(o, d);
      C.bunkai(o).forEach(function (it) {
        if (it.kind === 'rect' || it.kind === 'round') { var tt = (it.rises || []).reduce(function (a, r) { return a + (Number(r.m) || 0); }, 0), L = C.itemLenM(it, sc); choku(kb, { maru: it.kind === 'round', name: C.specName(it), kh: kq[it.id], material: it.material, W: Number(it.W), H: Number(it.H), D: Number(it.D), t: C.itemThickness(it) }, Math.max(0, r1(L - tt)), tt); return; }
        var q = C.itemQty(it, sc); if (it.kind === 'flex') naiTasu(C.flexName(it), q.len, 'm'); else naiTasu(it.name || '（名前なし）', it.kind === 'count' ? q.count : C.hinValue(it, q), it.unit || '個');
      });
    });
    M.tasu.forEach(function (t) {
      var g = t.g; if (t.free) { if (t.free.sec !== '経費') naiTasu(Mi.moji(t.free.name) || '（名前なし）', Mi.num(t.free.qty) || 0, t.free.unit || '式'); return; } if (!g) return;
      if (g.kind === 'rect') { var s = B.teSun(C, t); if (s) choku(t.kubun, { name: g.spec, kh: kq['te:' + t.id], material: g.material, W: s.W, H: s.H, t: g.thick }, s.L, 0); else naiTasu('手拾いの角ダクト', g.qty, '㎡', '寸法が分からない'); return; }
      if (g.kind === 'round') { choku(t.kubun, { maru: true, name: g.spec, material: g.material, D: g.D, t: g.thick }, g.qty, 0); return; }
      if (g.kind === 'hyo' && g.q.table === '丸ダクト' && T.norm(g.q.kj) === T.norm('直管')) { var D = Number((g.q.s || [])[0]); choku(t.kubun, { maru: true, name: g.q.ik, material: g.q.zs, D: D, t: Number(g.q.inn) || T.maruAtsu('直管', g.q.ik, D) }, Number(g.qty) || 0, 0); return; }
      naiTasu(Mi.moji(g.name || g.kj || (g.q && g.q.kj) || '（名前なし）'), Number(g.qty) || 0, g.unit || '台');
    });
    var jun = {}; (R ? R.groups : []).forEach(function (g, i) { jun[g.key] = i; });
    var l = Object.keys(dan).map(function (x) { return dan[x]; }).sort(function (a, b) { return (jun[a.key] == null ? 1e6 : jun[a.key]) - (jun[b.key] == null ? 1e6 : jun[b.key]); }), f = function (n) { return l.reduce(function (a, d) { return a + d[n]; }, 0); };
    var sl = Object.keys(si).map(function (x) { return si[x]; }), kz = wakeru(l, 'kg', 'kgH', 1), mz = wakeru(l, 'm', 'mH', 10); wakeru(sl, 'kg', 'kgH', 1); wakeru(sl, 'm', 'mH', 10); l.concat(sl).forEach(function (a) { a.m = a.mH; });
    return { dan: l, siyo: sl, kg: f('kg'), kgH: kz, tsuri: f('tsuri'), m: mz, tate: r1(tate), nai: nai, k: k };
  }

  var api = { shiyo: shiyo, omosa1: omosa1, keisan: keisan, K0: K0, wakeru: wakeru };
  if (node) { module.exports = api; return; }

  // ---------------- 画面（見積の上の帯の「長さ・吊り」。帯の下に出す） ----------------
  var H = root.HAJIITE, UI = root.NTSM_UI, S = root.__hiroi, C = root.HiroiCalc, esc = UI.esc, bx = document.getElementById('hjKan');
  function kg(v) { return Math.round(v).toLocaleString('ja-JP'); }
  function dasu(R) {
    var o = keisan(C, H.G.M, S.proj.drawings.filter(function (d) { return d.scale; }), S.proj.items, R);
    var kh = o.k !== 1 ? '（×' + o.k + '）' : '';
    return '<div class="hjKanH"><b>ダクトの長さと吊りの数（目安）</b><span class="hint">見積の金額には入りません</span></div><div class="hjKan2"><div class="hjKanL">' + (o.dan.length ? '<table class="hjKanT"><thead><tr><th>段</th><th>直管の長さ' + kh + '</th><th>重さ</th><th>吊りの数</th></tr></thead><tbody>' +
      o.dan.map(function (d) { return '<tr><td>' + esc([d.name, d.sub].filter(Boolean).join('　')) + '</td><td>' + H.kazu(d.m) + ' m</td><td>' + kg(d.kgH) + ' kg</td><td>' + d.tsuri + ' か所</td></tr>'; }).join('') +
      '<tr class="z"><td>合計</td><td>' + H.kazu(o.m) + ' m</td><td>' + kg(o.kgH) + ' kg</td><td>' + o.tsuri + ' か所</td></tr></tbody></table>' : '<p>重さを出せる直管がありません</p>') +
      (o.nai.length ? '<p><b>入れていない物 ' + o.nai.length + '件：</b>' + o.nai.map(function (x) { return esc(x.na) + ' ' + H.kazu(x.n) + esc(x.unit) + (x.why ? '（' + esc(x.why) + '）' : ''); }).join('、') + '</p>' : '') + '</div><div class="hjKanR">' +
      (o.siyo.length ? '<table class="hjKanT"><thead><tr><th>仕様</th><th>長さ' + kh + '</th><th>重さ</th><th>吊りピッチ</th><th>吊りの数</th></tr></thead><tbody>' + o.siyo.map(function (s) {
        return '<tr><td>' + esc(s.name) + '</td><td>' + H.kazu(s.m) + ' m</td><td>' + kg(s.kgH) + ' kg</td><td><input data-op="' + s.s + '" inputmode="decimal" value="' + s.p + '"> m' + (s.p !== s.p0 ? ' <i class="te">初め ' + s.p0 + '</i>' : '') + '</td><td>' + s.tsuri + ' か所</td></tr>'; }).join('') + '</tbody></table>' : '') +
      '<p><label>長さの余裕 <input data-ok inputmode="decimal" value="' + o.k + '"> 倍</label></p><p class="hint">長さ＝拾った長さ×長さの余裕。重さ＝直管1mの重さ（接合部・補強を含む）×長さ。保温と内貼は入っていません。<br>吊りの数＝拾い1本ごとに 長さ÷吊りピッチ を切り上げ。' + (o.tate ? '立ち上がり・立ち下がり ' + H.kazu(o.tate) + 'm は数えていません。' : '') + '手拾い入力は全部、横引きとして数えます。<br>元：公共建築設備工事標準図・標準仕様書（機械）令和7年版、ダクトメーカーの質量表。丸の低圧・排煙は差込みで計算。</p></div></div>';
  }
  bx.addEventListener('change', function (e) {
    var t = e.target, s = t.getAttribute('data-op'), k = t.hasAttribute('data-ok'); if (!s && !k) return; var v = Mi.num(t.value), kara = String(t.value).trim() === '';
    if (!kara && !(s ? v > 0 : v >= 1)) { UI.toast(s ? '吊りピッチは 2 のように数字（m）で入れてください' : '長さの余裕は 1 以上の数字で入れてください', true); H.ato(function () { H.byoga(); }); return; }
    H.ato(function () { H.naosu(function (M) { var o = JSON.parse(JSON.stringify(M.omosa || {})); if (s) { o.p = o.p || {}; if (kara || v === J.std(s, 'zn').pitch) delete o.p[s]; else o.p[s] = v; } else if (kara || v === K0) delete o.k; else o.k = v; M.omosa = o; }); });
  });
  api.dasu = dasu; root.HAJIITE_OMOSA = api;
})(typeof window !== 'undefined' ? window : this);

;(window.HJ_HAN = window.HJ_HAN || {})['omosa.js'] = 'hk20261230-11t12301507';
