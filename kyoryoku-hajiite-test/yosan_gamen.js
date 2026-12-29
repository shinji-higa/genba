/* ============================================================================
 * はじいて君（見積アプリ） — 実行予算の画面・印刷・Excel（社内用。2026-12-14 ユーザー決定）
 * Copyright (c) 2026 エクスケアダクト. All rights reserved.
 * 社外秘。許可なく複製・改変・再配布・解析・他システムへの流用を禁じます。
 *
 * 数字は yosan.js の結果（G.J）をそのまま出す。見積書とは別の紙・別のファイルにして、どこにも「社内用」と出す。
 * ========================================================================== */
(function () {
  'use strict';
  var H = window.HAJIITE, G = H.G, Mi = window.HajiiteMitsu, Yo = window.HajiiteYosan, UI = window.NTSM_UI, esc = UI.esc, yen = H.yen, kazu = H.kazu, num = Mi.num;
  var $ = function (id) { return document.getElementById(id); }, box = $('hjJik'), SEL = null, SKEY = null;
  box.innerHTML = '<div class="hjBody"><div id="hjJBar"></div><div id="hjJMsg"></div><div id="hjJTbl"></div><div class="hjTot2" id="hjJTot"></div></div>';
  var kami = document.createElement('div'); kami.id = 'hjJPr'; document.body.appendChild(kami);   // 印刷する紙（画面には出さない）
  var style = document.createElement('style'); document.head.appendChild(style);

  function sei() { return G.M.opt.use === 'sei'; }
  function pc(v) { return v == null ? '' : v.toFixed(1) + '%'; }
  function tan(k, m) { return m > 0 ? yen(k / m) : ''; }
  function mei(g) { return [g.name, g.sub].filter(Boolean).join('　'); }
  function mieru(J) { return SEL === '' ? J.groups : J.groups.filter(function (g) { return g.key === SEL; }); }
  // 入れる欄。te＝手で直した所（黄色）、nai＝入れないと原価が出ない所（赤い線）
  function I(k, v, te, nai, w) {
    return '<input class="hjI2' + (te ? ' te2' : '') + (nai ? ' nai' : '') + '" data-j="' + k + '" inputmode="decimal"' + (w ? ' style="width:' + w + 'px"' : '') + (nai ? ' placeholder="入れる"' : '') + ' value="' + esc(v == null ? '' : v) + '">';
  }
  function kin(v) { return v < 0 ? '<span class="na">' + yen(v) + '</span>' : yen(v); }

  // ---------------- 画面 ----------------
  function dasu() {
    if (G.tab !== 'jik' || !G.M) return;
    var R = H.keisan(), J = G.J, ms = [], tb = $('hjJTbl'), sc = tb.scrollTop, fo = H.ima(box);
    if (SKEY !== G.M.key) { SKEY = G.M.key; SEL = null; }
    if (J && SEL !== '' && !J.groups.some(function (g) { return g.key === SEL; })) SEL = J.groups.length ? J.groups[0].key : null;
    $('hjJBar').innerHTML = '<b>実行予算（社内用）</b><span class="hjSp"></span><button type="button" data-y="modosu"' + (G.undo.length ? '' : ' disabled') + '>戻す</button>' +
      (G.M.opt.tanka === 'genka' ? '' : '<button type="button" data-y="genka" title="原価表を読み直して、今の原価で計算し直します。見積の金額は変わりません">原価を読み直す</button>') +
      '<button type="button" data-y="hajime" title="今この見積に入っている原価用の率を、次からの新しい見積の初めの率にします">原価用の率を次からの初めの値にする</button>';
    var ch = H.chui(); if (ch) ms.push(ch);
    if (G.kari) ; else if (G.err) ms.push('<span class="na">' + esc(G.err) + '</span> <button type="button" data-y="yomu">もう一度読む</button>');
    else if (!G.tk) ms.push('単価表と原価表を読んでいます…');
    if (G.yomi) ms.push(G.yomi === 'ng' ? '<span class="na">クラウドの前の見積を読めませんでした。「見積」の画面で読み直してください</span>' : '前の見積を読んでいます…');
    if (R && !R.groups.length) ms.push('まだ何もありません。「拾い」か「見積」で入れてください。');
    if (J && J.mi) ms.push('<span class="na">見積で決まっていない行が ' + J.mi + ' つあります。</span>見積にも実行予算にも入っていません。 <button type="button" data-y="mitsu">見積にもどって決める</button>');
    if (J && J.nai) ms.push('<span class="na">原価なしが ' + J.nai + ' 行あります（見積の金額 ' + yen(J.naiKin) + '）。</span>入れるまで、実行予算と利益に入っていません。 <button type="button" data-y="nai">原価なしの行へ</button>');
    $('hjJMsg').innerHTML = ms.map(function (m) { return '<div>' + m + '</div>'; }).join('');
    if (!J || !J.groups.length) { tb.innerHTML = ''; $('hjJTot').innerHTML = ''; return; }
    tb.innerHTML = matome(J) + mieru(J).map(uchiwake).join(''); tb.scrollTop = sc;
    $('hjJTot').innerHTML = '<span class="one">見積<b>' + yen(J.kin - J.neb) + '</b></span><span class="big">実行予算<b>' + yen(J.gen) + '</b></span><span>利益<b>' + yen(J.eki) + '</b></span><span>利益率<b>' + pc(J.ritsu) + '</b></span>' +
      '<span class="hjSp"></span><button type="button" data-y="xlsx">Excel で保存</button><button type="button" class="go" data-y="insatsu">印刷・PDFで保存</button>';
    if (fo) fo();
  }
  function matome(J) {
    var r = function (g, c, k, n, s) {
      var a = g.kin - (g.neb || 0);
      return '<tr class="' + c + '" data-jk="' + esc(k) + '"><td>' + esc(n) + (s ? '<small class="sb">' + esc(s) + '</small>' : '') + (g.nai ? ' <span class="na">原価なし' + g.nai + '</span>' : '') + '</td><td class="c2">' + esc(s) + '</td><td class="r">' + yen(a) + '</td><td class="r">' + yen(g.gen) + '</td><td class="r">' + kin(g.eki) + '</td><td class="r">' + pc(g.ritsu) + '</td>' +
        '<td class="r m">' + (g.m2 ? kazu(g.m2) : '') + '</td><td class="r m">' + tan(a, g.m2) + '</td><td class="r m">' + tan(g.gen, g.m2) + '</td></tr>';
    };
    return '<h3>まとめ：工事ごと<small>押すと、下にその工事の内訳が出ます</small></h3><table class="jkM"><thead><tr><th>工事名</th><th class="c2">場所・区分</th><th class="r">見積</th><th class="r">実行予算</th><th class="r">利益</th><th class="r">利益率</th><th class="r m" title="角ダクト・箱の面積と、丸ダクト・フレキの面積（長さ×まわり）">㎡数</th><th class="r m">㎡単価 見積</th><th class="r m">㎡単価 原価</th></tr></thead><tbody>' +
      J.groups.map(function (g) { return r(g, g.key === SEL ? 'on' : '', g.key, g.name, g.sub); }).join('') +
      (J.neb ? '<tr class="nb"><td>出精値引</td><td class="c2"></td><td class="r">▲' + yen(J.neb) + '</td><td></td><td class="r">▲' + yen(J.neb) + '</td><td></td><td class="m"></td><td class="m"></td><td class="m"></td></tr>' : '') +
      r(J, 'tot' + (SEL === '' ? ' on' : ''), '', '合計', J.groups.length > 1 ? '押すと全部の工事' : '') + '</tbody></table>';
  }
  function uchiwake(g) {
    var t = !sei(), tt = t ? '<td></td>' : '', h = '<h3>内訳：' + esc(mei(g)) + '</h3><table class="hjT jkT' + (t ? '' : ' sei') + '"><colgroup><col><col class="j2"><col class="j3"><col class="j4"><col class="j5 w1"><col class="j6"><col class="j3b"><col class="j7">' + (t ? '<col class="j7">' : '') + '<col class="j6"><col class="j6"><col class="j8 w1"></colgroup>' +
      '<thead><tr><th>品名</th><th>規格</th><th class="r">数量</th><th>単位</th><th class="r w1">見積 単価</th><th class="r">見積 金額</th><th class="r gk">原価 数量</th><th class="r gk">物 原価</th>' + (t ? '<th class="r gk">取付 原価</th>' : '') + '<th class="r gk">原価 金額</th><th class="r">利益</th><th class="r w1">率</th></tr></thead><tbody>';
    g.secs.forEach(function (s) {
      h += '<tr class="g"><td colspan="4">' + esc(s.name) + '</td><td class="w1"></td><td class="r">' + yen(s.kin) + '</td><td></td><td></td>' + tt + '<td class="r">' + yen(s.gen) + '</td><td class="r">' + kin(s.eki) + '</td><td class="r w1">' + pc(Yo.ritsu(s.eki, s.kin - s.naiKin)) + '</td></tr>';
      s.rows.forEach(function (y) { h += gyo(y, t); });
    });
    return h + '<tr class="jt"><td colspan="4">合計</td><td class="w1"></td><td class="r">' + yen(g.kin) + '</td><td></td><td></td>' + tt + '<td class="r">' + yen(g.gen) + '</td><td class="r">' + kin(g.eki) + '</td><td class="r w1">' + pc(g.ritsu) + '</td></tr></tbody></table>';
  }
  function ritsuJi(j) { return j.how === 'tsugi' ? '×' + j.r : j.r + '%'; }   // 同上継手類は％ではなく倍（×1.2。2026-12-26 ユーザー）
  function mTan(x) { return x.jido && x.jido.how !== 'dai' ? (x.teK || x.jido.r == null ? '' : ritsuJi(x.jido)) : x.moji || x.sei == null && x.tori == null ? '' : yen((x.sei || 0) + (x.tori || 0)); }
  function gyo(y, t) {
    var x = y.x, c, k, two = t ? ' colspan="2"' : '', kara = '<td class="r q"></td><td class="r ss"></td>' + (t ? '<td class="r tt"></td>' : '');
    if (y.mi) { c = kara; k = '—'; }
    else if (y.how === 'ritsu') { c = '<td class="r q"></td><td class="r ss rr"' + two + '><label>' + I('r', y.teK ? '手入力' : y.r == null ? '' : y.r, y.teK, y.nai, 64) + ' %</label></td>'; k = I('k', y.r == null && !y.teK ? '' : yen(y.gen), y.teK); }
    else if (y.how === 'dai') { c = '<td class="r q">' + kazu(x.qty) + '</td><td class="r ss rr"' + two + '><label>1台 ' + I('tan', y.tan == null ? '' : yen(y.tan), false, y.nai, 78) + ' 円</label></td>'; k = y.nai ? '<span class="na">原価なし</span>' : yen(y.gen); }
    else if (y.how === 'kin') { c = kara; k = I('k', y.teK ? yen(y.gen) : '', y.teK, y.nai); }
    else {
      c = '<td class="r q">' + (y.soto ? '' : I('q', kazu(y.q), y.teQ)) + '</td><td class="r ss">' + (y.hS ? I('s', y.gS == null ? '' : yen(y.gS), y.teS, y.naS) : x.shi ? Mi.SHI : '') + '</td>' +
        (t ? '<td class="r tt"' + (y.wari && !y.teT ? ' title="取付の原価 ' + yen(y.wari.moto) + ' × 割増 ' + y.wari.bai + '倍"' : '') + '>' + (y.hT ? I('t', y.gT == null ? '' : yen(y.gT), y.teT, y.naT) : '') + '</td>' : '');
      k = y.nai ? '<span class="na">原価なし</span>' : yen(y.gen);
    }
    return '<tr class="i' + (y.nai ? ' nashi' : '') + '" data-id="' + esc(y.id) + '"><td class="nm">' + esc(x.name) + (x.cMaze && !y.teS ? ' <span class="nt" title="原価のちがう物が1行にまとまっているので、数量で割った平均の原価です">※</span>' : '') + '</td><td class="c2">' + esc(x.spec || '') + '</td><td class="r n">' + kazu(x.qty) + '</td><td class="u">' + esc(x.unit) + '</td>' +
      '<td class="r w1">' + mTan(x) + '</td><td class="r mk">' + (y.mi ? '<span class="mi2">未定</span>' : x.moji ? esc(x.moji) : yen(y.kin)) + '</td>' + c + '<td class="r gk2">' + k + '</td><td class="r ek">' + (y.eki == null ? '' : kin(y.eki)) + '</td><td class="r w1">' + (y.eki == null ? '' : pc(Yo.ritsu(y.eki, y.kin))) + '</td></tr>';
  }
  function sagasu(id) { var r = null; if (G.J) G.J.groups.forEach(function (g) { g.secs.forEach(function (s) { s.rows.forEach(function (y) { if (y.id === id) r = y; }); }); }); return r; }

  // 直す。空にすると原価表の原価（率は初めの率）に戻る
  function naosu(y, k, s) {
    s = String(s).trim(); var v = num(s.replace(/[%％]/g, '')); if (s === '手入力') return dasu();
    if ((s !== '' && v == null) || v < 0 || (k === 'r' && v > 100)) { UI.toast(k === 'r' ? '率は 3 や 2.5 のように、0〜100 の数字で入れてください' : '0 以上の数字で入れてください', true); dasu(); return; }
    if (H.naosu(function (M) {
      var K = M.jikko = JSON.parse(JSON.stringify(M.jikko || {})); K.te = K.te || {}; K.kin = K.kin || {};
      if (k === 'tan') { K.tan = v; return; }
      if (k === 'r') { K.r = Yo.ritsuOf(K).r; K.r[y.na] = v == null ? Yo.ritsuOf(G.genR).r[y.na] : v; delete K.kin[y.id]; return; }   // 率を入れたら、手で入れた金額はやめる
      if (k === 'k') { if (v == null || v === y.moto) delete K.kin[y.id]; else K.kin[y.id] = Math.round(v); return; }
      var t = Object.assign({}, K.te[y.id]), moto = { q: y.x.qty, s: y.mS, t: y.mT }[k];
      if (v == null || v === moto) delete t[k]; else t[k] = v;
      if (Object.keys(t).length) K.te[y.id] = t; else delete K.te[y.id];
    }) === false) dasu();
  }
  box.addEventListener('change', function (e) {
    var t = e.target, k = t.getAttribute('data-j'), tr = t.closest('tr[data-id]'), y = k && tr && sagasu(tr.getAttribute('data-id')); if (y) H.ato(function () { naosu(y, k, t.value); });
  });
  box.addEventListener('keydown', function (e) { if (!e.isComposing && e.keyCode !== 229 && e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); e.target.blur(); } });
  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-y]'), m = e.target.closest('tr[data-jk]');
    if (m) { SEL = m.getAttribute('data-jk'); dasu(); return; }
    if (!b) return;
    switch (b.getAttribute('data-y')) {
      case 'modosu': H.modosu(); return;
      case 'yomu': H.yomu(true); dasu(); return;
      case 'mitsu': G.filter = 'all'; H.tab('mitsu'); return;
      case 'nai':
        if (!mieru(G.J).some(function (g) { return g.nai; })) { SEL = G.J.groups.find(function (g) { return g.nai; }).key; dasu(); }
        var i = $('hjJTbl').querySelector('input.nai'); if (i) { i.scrollIntoView({ block: 'center' }); i.focus(); } return;
      case 'genka': yominaosu(); return;
      case 'hajime': hajime(); return;
      case 'xlsx': H.netKiku(excel); return;
      case 'insatsu': H.netKiku(insatsu);
    }
  });
  function yominaosu() {
    UI.modal('<p>原価表を読み直して、この見積の<b>原価を今の原価</b>にしますか？<br>見積の金額は変わりません。手で直した原価は、そのまま残ります。</p>', function () {
      var a = G.J ? G.J.gen : 0; UI.toast('原価表を読んでいます…');
      H.yomu(true).then(function () {
        if (G.err) return dasu();
        if (H.naosu(function (M) { Object.keys(M.kotei || {}).forEach(function (k) { M.kotei[k].gy = 1; }); }) !== false) UI.toast('今の原価で計算し直しました（' + yen(a) + ' → ' + yen(G.J.gen) + '）');
      });
    }, '読み直す');
  }
  function hajime() {
    var d = Yo.ritsuOf(G.M.jikko), l = Mi.KEIHI.map(function (n) { return esc(n) + ' ' + (d.r[n] == null ? '（空）' : d.r[n] + '％'); }).concat('製作の運賃の原価 ' + (d.tan == null ? '（空）' : '1台 ' + yen(d.tan) + '円'));
    UI.modal('<p>次からの新しい見積の実行予算を、この率で始めます。<br>もう作ってある見積は変わりません。</p><p>' + l.join('<br>') + '</p>', function () {
      if (!G.keihi) return UI.toast('経費の初めの率を読めていないので、保存できません。開き直してください', true);
      Object.keys(d.r).forEach(function (n) { if (d.r[n] == null) delete d.r[n]; });   // 空の率は送らない（サーバーは空を 0 にするため）
      if (Mi.KEIHI.every(function (n) { return G.keihi.r[n] == null; })) return UI.toast('先に「見積」の経費の率を入れて、見積の画面で「初めの値にする」を押してください', true);
      H.srv('keihiSave', { dake: 'gen', d: { r: G.keihi.r, un: G.keihi.un, gen: d } }).then(function (x) {
        if (!x.d.gen) throw new Error('サーバーが古い版です'); G.genR = Yo.ritsuOf(x.d.gen); UI.toast('次からの新しい見積は、この原価用の率で始まります');
      }).catch(function (e) { UI.toast('初めの率を保存できませんでした：' + e.message, true); });
    }, '初めの値にする');
  }

  // ---------------- 印刷（A4たて） ----------------
  function naka() { return window.HAJIITE_SHO.naka(); }
  function kyo() { var d = new Date(); return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日'; }
  function chu(J) { return [J.mi ? '見積で決まっていない行 ' + J.mi + ' つは、どこにも入っていません' : '', J.nai ? '原価なしの行 ' + J.nai + ' つ（見積の金額 ' + yen(J.naiKin) + '）は、実行予算と利益に入っていません' : ''].filter(Boolean); }
  function aru(y) { return y.kin || y.gen || y.nai || y.mi || y.x.moji; }   // 見積も原価も0円の行は紙に出さない
  // 行を1つずつ入れて高さを測り、あふれたら次のページへ
  function wakeru(sub, head, l) {
    var n = naka(), out = [], host = $('hjHost'), pg, tb, bd;
    function at() {
      host.innerHTML = '<div class="pg jk"><div class="hd"><h1>実行予算書</h1><div class="r num">' + esc(n.mei) + '<br>見積番号 ' + esc(n.no) + '　' + kyo() + '</div></div><div class="bd"><div class="sec"><div class="n">' + esc(sub) + (out.length ? '<small>（つづき）</small>' : '') + '</div><div class="a">社内用</div></div><table class="t"><thead>' + head + '</thead><tbody></tbody></table></div><div class="ft"><span>実行予算書　社内用（お客様に渡さない）</span><span class="num">P.@@</span></div><div class="fl"></div></div>';
      pg = host.firstChild; tb = pg.querySelector('tbody'); bd = pg.querySelector('.bd');
    }
    function shimau() { Array.prototype.forEach.call(pg.querySelectorAll('td'), function (td) { if (td.colSpan > 1) return; var z = 10.5; while (td.scrollWidth > td.clientWidth && z > 7) { z -= .5; td.style.fontSize = z + 'px'; } }); out.push(pg.outerHTML); }
    at();
    for (var i = 0; i < l.length; i++) {
      tb.insertAdjacentHTML('beforeend', l[i]);
      if (tb.children.length < 2 || tb.parentNode.getBoundingClientRect().bottom <= bd.getBoundingClientRect().bottom - 10) continue;
      tb.lastElementChild.remove(); i--;
      if (tb.lastElementChild.className === 'g' && tb.children.length > 1) { tb.lastElementChild.remove(); i--; }   // 段の見出しだけがページの最後に残らないように
      shimau(); at();
    }
    shimau(); host.innerHTML = ''; return out;
  }
  function td(v, c) { return '<td class="' + (c == null ? 'r num' : c) + '">' + v + '</td>'; }
  function retsu(l) { return '<tr>' + l.map(function (c) { return '<th style="width:' + c[1] + 'px">' + c[0] + '</th>'; }).join('') + '</tr>'; }
  function pages() {
    var J = G.J, mg = function (a, g) { return td(yen(a)) + td(yen(g.gen)) + td(yen(g.eki)) + td(pc(g.ritsu)) + td(g.m2 ? kazu(g.m2) : '') + td(tan(a, g.m2)) + td(tan(g.gen, g.m2)); };
    var m = J.groups.map(function (g, i) { return '<tr class="i">' + td(i + 1, 'c') + td(esc(g.name), '') + td(esc(g.sub), '') + mg(g.kin, g) + '</tr>'; });
    if (J.neb) m.push('<tr class="i">' + td('', '') + td('出精値引', '') + td('', '') + td('▲' + yen(J.neb)) + td('') + td('▲' + yen(J.neb)) + td('') + td('') + td('') + td('') + '</tr>');
    m.push('<tr class="tot">' + td('', '') + td('合計', '') + td('', '') + mg(J.kin - J.neb, J) + '</tr>');
    chu(J).forEach(function (t) { m.push('<tr class="chu"><td colspan="10">※ ' + esc(t) + '</td></tr>'); });
    var P = wakeru('まとめ', retsu([['No.', 28], ['工事名', 150], ['場所・区分', 94], ['見積', 84], ['実行予算', 84], ['利益', 84], ['率', 44], ['㎡数', 52], ['㎡単価<br>見積', 57], ['㎡単価<br>原価', 57]]), m);
    var hd = retsu([['品名', 142], ['規格', 88], ['単位', 28], ['見積<br>数量', 42], ['見積<br>単価', 58], ['見積<br>金額', 78], ['原価<br>数量', 42], ['原価<br>単価', 58], ['原価<br>金額', 78], ['利益', 78], ['率', 42]]);
    J.groups.forEach(function (g, i) {
      var l = [];
      g.secs.forEach(function (s) {
        var rs = s.rows.filter(aru); if (!rs.length) return;
        l.push('<tr class="g"><td colspan="11">' + esc(s.name) + '</td></tr>');
        rs.forEach(function (y) { l.push('<tr class="i">' + td(esc(y.x.name), 'nm') + td(esc(y.x.spec || '')) + td(esc(y.x.unit), 'c') + atai(y).map(function (v, n) { return td(typeof v === 'number' ? (n === 0 || n === 3 ? kazu(v) : yen(v)) : esc(v)); }).join('') + '</tr>'); });
        l.push('<tr class="s"><td colspan="5" class="lb">小計</td>' + td(yen(s.kin)) + td('') + td('') + td(yen(s.gen)) + td(yen(s.eki)) + td(pc(Yo.ritsu(s.eki, s.kin - s.naiKin))) + '</tr>');
      });
      l.push('<tr class="tot"><td colspan="5" class="lb2">合計</td>' + td(yen(g.kin)) + td('') + td('') + td(yen(g.gen)) + td(yen(g.eki)) + td(pc(g.ritsu)) + '</tr>');
      chu(g).forEach(function (t) { l.push('<tr class="chu"><td colspan="11">※ ' + esc(t) + '</td></tr>'); });
      P = P.concat(wakeru((i + 1) + '　' + mei(g), hd, l));
    });
    return P.map(function (p, i) { return p.replace('P.@@', 'P.' + (i + 1)); });
  }
  // 紙と Excel の1行：見積 数量・単価・金額、原価 数量・単価・金額、利益、率
  function atai(y) {
    var x = y.x, j = x.jido, mt = j && j.how !== 'dai' ? (x.teK || j.r == null ? '' : ritsuJi(j)) : x.moji || x.sei == null && x.tori == null ? '' : (x.sei || 0) + (x.tori || 0);
    if (y.mi) return [x.qty, '', '未定', '', '', '', '', ''];
    var gt = y.how === 'ritsu' ? (y.teK || y.r == null ? '' : y.r + '%') : y.how === 'dai' ? (y.tan == null ? '' : y.tan) : y.how === 'kin' || y.soto || y.nai ? '' : (y.gS || 0) + (y.gT || 0);
    return [x.qty, mt, x.moji || y.kin, y.how === 'gyo' ? (y.soto ? '' : y.q) : y.how === 'dai' ? x.qty : '', gt, y.nai ? '原価なし' : y.gen, y.eki == null ? '' : y.eki, y.eki == null ? '' : pc(Yo.ritsu(y.eki, y.kin))];
  }
  function namae() { var n = naka(); return ('実行予算書_社内用_' + n.no + '_' + n.mei).replace(/[\\\/:*?"<>|]/g, '_'); }
  function insatsu() {
    var c = chu(G.J), go = function () {
      kami.innerHTML = pages().map(function (p) { return '<div class="pw">' + p + '</div>'; }).join('');
      var t = document.title; document.title = namae(); style.textContent = '@page{size:A4 portrait;margin:0}'; document.body.classList.add('hj-printJ');   // 題名がPDFのファイル名になる
      var end = function () { window.removeEventListener('afterprint', end); document.title = t; style.textContent = ''; document.body.classList.remove('hj-printJ'); kami.innerHTML = ''; };
      window.addEventListener('afterprint', end); window.print();
    };
    if (c.length) UI.modal('<p>' + c.map(esc).join('<br>') + '</p><p>このまま印刷しますか？</p>', function () { setTimeout(go, 50); }, 'このまま印刷'); else go();
  }

  // ---------------- Excel ----------------
  function book() {
    var n = naka(), J = G.J, wb = XLSX.utils.book_new(), na = {}, ue = function (t) { return [[t + '（社内用）'], ['物件名', n.mei, '', '見積番号', n.no, '', kyo()], []]; };
    var ire = function (a, w, t) { var s = XLSX.utils.aoa_to_sheet(a); s['!cols'] = w.map(function (x) { return { wch: x }; }); t = t.replace(/[\\\/?*\[\]:]/g, '_').slice(0, 28); if (na[t]) t += '_' + (++na[t]); else na[t] = 1; XLSX.utils.book_append_sheet(wb, s, t); };
    var m2 = function (k, g) { return g.m2 > 0 ? Math.round(k / g.m2) : ''; }, gm = function (i, a, b, k, g) { return [i, a, b, k, g.gen, g.eki, pc(g.ritsu), g.m2 || '', m2(k, g), m2(g.gen, g)]; };
    ire(ue('実行予算書　まとめ').concat([['No.', '工事名', '場所・区分', '見積', '実行予算', '利益', '利益率', '㎡数', '㎡単価 見積', '㎡単価 原価']], J.groups.map(function (g, i) { return gm(i + 1, g.name, g.sub, g.kin, g); }), J.neb ? [['', '出精値引', '', -J.neb, '', -J.neb]] : [], [gm('', '合計', '', J.kin - J.neb, J)], chu(J).map(function (t) { return ['', '※ ' + t]; })), [8, 28, 18, 14, 14, 14, 10, 9, 12, 12], 'まとめ');
    J.groups.forEach(function (g, i) {
      var a = ue('実行予算書　' + mei(g)).concat([['品名', '規格', '単位', '見積 数量', '見積 単価', '見積 金額', '原価 数量', '原価 単価', '原価 金額', '利益', '率']]);
      g.secs.forEach(function (s) {
        var rs = s.rows.filter(aru); if (!rs.length) return; a.push([s.name]); rs.forEach(function (y) { a.push([y.x.name, y.x.spec || '', y.x.unit].concat(atai(y))); });
        a.push(['小計', '', '', '', '', s.kin, '', '', s.gen, s.eki, pc(Yo.ritsu(s.eki, s.kin - s.naiKin))]);
      });
      a.push(['合計', '', '', '', '', g.kin, '', '', g.gen, g.eki, pc(g.ritsu)]); chu(g).forEach(function (t) { a.push(['※ ' + t]); });
      ire(a, [34, 20, 6, 10, 11, 13, 10, 11, 13, 13, 8], (i + 1) + '_' + g.name + (g.sub ? '_' + g.sub : ''));
    });
    return wb;
  }
  function excel() {
    var T = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ty = {}; ty[T] = ['.xlsx'];
    UI.saveBlob(new Blob([XLSX.write(book(), { bookType: 'xlsx', type: 'array' })], { type: T }), namae() + '.xlsx', 'Excel（実行予算書 社内用）', ty);
  }
  window.HAJIITE_YOSAN = { dasu: dasu, pages: pages, book: book };
})();

;(window.HJ_HAN = window.HJ_HAN || {})['yosan_gamen.js'] = 'hk20261229-08t12291624';
