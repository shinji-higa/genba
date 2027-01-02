/* ============================================================================
 * はじいて君（見積アプリ） — 自社の単価表を入れる画面（協力会社用。2026-12-26 ユーザー決定「自社の単価表を持つ形」）
 * Copyright (c) 2026 エクスケアダクト. All rights reserved.
 * 社外秘。許可なく複製・改変・再配布・解析・他システムへの流用を禁じます。
 *
 * サーバーから届く、金額が空の表の形（H.G.kaiT.tanka・genka）に、自分の会社が入れた金額 v を重ねて出す。
 * 保存するのは金額（{ マスの鍵: 数 }。鍵は hyo.js の masuZen）と、Excel から取り込んだ品物 j（形は torikomi.js の jkey）、取り込みで選んだ答え o。弊社用の画面では動かない。ここに単価の数字を書かない。
 * ========================================================================== */
(function (root) {
  'use strict';
  if (!root.HJ_KAI) return;
  var H = root.HAJIITE, UI = root.NTSM_UI, Hy = root.HajiiteHyo, To = root.HajiiteTorikomi, T = root.HajiiteTanka, Ka = root.HajiiteKara, esc = UI.esc, $ = function (i) { return document.getElementById(i); };
  var BK = [['t', '見積に出す単価'], ['g', '原価（仕入れ）']], K = { v: {}, j: [], o: {}, mae: null, D: null, ix: null, at: 0, hyo: null, b: 't', bk: 't', s: '', jc: '', i: 0, q: '', nao: false, machi: false };
  var bt = document.createElement('button'); bt.id = 'btnTanka'; bt.type = 'button'; bt.textContent = '自社の単価表'; bt.title = '自分の会社の単価と原価を入れる'; $('moreMenu').prepend(bt);
  var P = document.createElement('div'); P.id = 'tankaPane'; P.hidden = true; document.body.appendChild(P);
  P.innerHTML = '<div class="kyH"><b>自社の単価表</b><span id="tkIma"></span><button type="button" id="tkKara">空の Excel を出す</button><button type="button" id="tkYomu">Excel を読み込む</button><button type="button" id="tkModo" hidden>取り込む前に戻す</button><button type="button" id="tkOut">PCに控えを保存</button><button type="button" id="tkIn">PCの控えを読む</button><button type="button" id="tkSave" class="hoz">保存</button><button type="button" id="tkNo">閉じる</button></div>' +
    '<div id="tkM"><div id="tkL"></div><div id="tkR"></div></div><div id="tkT" hidden></div><input type="file" id="tkF" accept=".json,application/json" hidden><input type="file" id="tkX" accept=".xlsx,.xlsm,.xls,.csv" hidden>';

  function kazoe() { var n = 0; for (var k in K.v) n++; return n; }
  function ima(t) { $('tkIma').textContent = t || ((K.nao ? '保存していない所があります　' : '') + '入れた単価 ' + kazoe().toLocaleString() + ' か所' + (K.j.length ? '、追加した品目 ' + K.j.length.toLocaleString() : '')); }
  function hyoB() { return K.hyo.filter(function (h) { return h.b === (K.b === 'j' ? K.bk : K.b); }); }
  async function hiraku() {
    if (K.D) { P.hidden = false; return; }
    P.hidden = false; $('tkL').innerHTML = ''; $('tkR').innerHTML = '<p>単価表を読んでいます…</p>'; ima(' ');
    try { await H.yomu(true); if (!H.G.kaiT) throw new Error(H.G.err || 'もう一度開いてください'); }
    catch (e) { $('tkR').innerHTML = '<p class="na">' + esc(e.message) + '</p>'; return; }
    var x = H.G.kaiT; uketoru(); K.ix = null;
    K.hyo = Hy.masuZen(x.tanka, 't').concat(Hy.masuZen(x.genka, 'g')); if (!hyoB()[K.i]) K.i = 0;
    hidari(); migi(); ima();
  }
  function uketoru() { var x = H.G.kaiT; K.v = Object.assign({}, x.v); K.j = JSON.parse(JSON.stringify(x.j || [])); K.o = Object.assign({}, x.o); K.mae = x.mae || null; K.at = x.at; K.nao = false; $('tkModo').hidden = !K.mae; }
  function haitta(h) { var n = 0; h.gyo.forEach(function (g) { g.k.forEach(function (k) { if (k && K.v[k] != null) n++; }); }); return n; }
  // 左の一覧：カテゴリ → 種類 → 品目（表）。種類を押すと、その中の品目と、足した品目が出る（2027-01-02 ユーザー「単価表もカテゴリ/種類/品目にして」）
  function cOf(j) {   // 品物のカテゴリ／種類。表に無い大きさの物（r）は、その表の種類
    if (!j.r) return Hy.bunSoroe(j.c); var t = Object.keys(T.TABLES).filter(function (n) { return ['koji', 'sei', 'kyodo'].some(function (u) { return (T.TABLES[n][u] || []).some(function (x) { return x[0] === j.r[0] && x[1] === j.r[1]; }); }); })[0]; return t ? Hy.bunT(t) : '';
  }
  function jKazu(c) { return K.j.filter(function (j) { return cOf(j) === c; }).length; }
  function hidari() {
    var cat = '', mita = {}, hl = hyoB(), jun = Hy.SHURUI.slice(), ato; hl.forEach(function (h) { var c = Hy.bun(h.tab).c; if (jun.indexOf(c) < 0) jun.splice(jun.length - 1, 0, c); mita[c] = 1; }); ato = jibun(); ato.filter(function (c) { return /^ダクト/.test(c); }).forEach(function (c) { jun.splice(jun.length - 1, 0, c); }); jun = jun.concat(['配管', '保温', 'その他'].reduce(function (o, g) { var l = ato.filter(function (c) { return c.split('／')[0] === g; }); return o.concat(l.length ? l : g + '／'); }, [])); if (!K.s) K.s = jun[0];
    $('tkL').innerHTML = '<div class="tkB">' + BK.map(function (b) { return '<button type="button" data-b="' + b[0] + '" aria-pressed="' + (b[0] === K.b) + '">' + b[1] + '</button>'; }).join('') + '</div><button type="button" class="tkT" data-b="j" data-c="" aria-pressed="' + (K.b === 'j' && !K.jc) + '"><span>' + Hy.TSUIKA + '（全部）</span><small>' + (K.j.length || '') + '</small></button>' +
      jun.map(function (c) {
        var p = c.split('／'), t = p[0] === cat ? '' : '<h4>' + esc(p[0]) + (/^(ダクト|配管|保温|その他)$/.test(p[0]) ? '<button type="button" class="tkShu" data-shu="' + esc(p[0]) + '">＋ 種類を足す</button>' : '') + '</h4>', n = 0, l = '', ak = c === K.s, jn = jKazu(c); cat = p[0]; if (p[1] === '') return t;
        hl.forEach(function (h, i) { if (Hy.bun(h.tab).c !== c) return; var m = haitta(h); n += m; if (ak) l += '<button type="button" class="tkT tkN1" data-i="' + i + '" aria-pressed="' + (K.b !== 'j' && i === K.i) + '"><span>' + esc(h.na) + '</span><small>' + (m || '') + '</small></button>'; });
        if (ak && c !== 'ダクト／製作用' && !Hy.jibunC(c)) l += '<button type="button" class="tkT tkN1" data-b="j" data-c="' + esc(c) + '" aria-pressed="' + (K.b === 'j' && K.jc === c) + '"><span>' + Hy.TSUIKA + '</span><small>' + (jn || '') + '</small></button>';
        return t + '<button type="button" class="tkT tkSh" data-s="' + esc(c) + '" aria-expanded="' + ak + '"><span>' + (ak ? '▼ ' : '▶ ') + esc(p[1] || p[0]) + '</span><small>' + (n + jn || '') + '</small></button>' + l;
      }).join('');
  }
  // 使う会社が足した種類：この物件の登録にある物と、足した品目に書いてある物（2027-01-02）
  var KA = { 'ダクト': 'duct', '配管': 'haikan', '保温': 'hoon', 'その他': 'other' };
  function toroku() { var S = root.__hiroi; return S && S.proj && S.proj.master || { hin: [], shu: [] }; }
  function cMei(id) { return root.HiroiCalc.catNames(id).join('／'); }
  function jibun() { var o = root.HiroiCalc.shuL(toroku()).map(cMei); K.j.forEach(function (j) { var c = !j.r && Hy.jibunC(j.c); if (c && o.indexOf(c) < 0) o.push(c); }); return o; }
  /* 拾いの登録と、単価表の足した品目のちがい（2027-01-02 ユーザー「種類品名は追加できるように。単価もそのように」）。c＝カテゴリ／種類（空なら全部）
     t：登録にあって単価表に無い品目（単価の行を作る）／ h：単価表にあって登録に無い品目（拾い・手拾い入力で選べるようにする） */
  function chigai(c) {
    var C = root.HiroiCalc, m = toroku(), hj = {}, tk = {}, t = [], h = [], kg = function (x, n) { return T.norm(x + '／' + n); };
    K.j.forEach(function (j) { var b = !j.r && Hy.jibunC(j.c); if (b && String(j.n).trim()) tk[kg(b, j.n)] = 1; });
    m.hin.forEach(function (x) { var s = C.tabById(x.cat), b = s && s.shu ? cMei(x.cat) : ''; if (!b) return; hj[kg(b, x.name)] = 1; if ((!c || b === c) && !tk[kg(b, x.name)]) t.push({ n: x.name, z: '', h: '', s: '', u: x.unit || '個', c: b, v: [null, null, null, null], r: null }); });
    K.j.forEach(function (j) {
      var b = !j.r && Hy.jibunC(j.c), n = String(j.n).trim(), k = kg(b, n); if (!b || !n || c && b !== c) return; var mae = h.filter(function (x) { return x.k === k; })[0], s = String(j.s || '').trim();
      if (mae) { if (s && mae.s.indexOf(s) < 0) mae.s.push(s); return; } if (hj[k]) return; var u = String(j.u || '').trim() || '個', p = b.split('／');
      h.push({ k: k, s: s ? [s] : [], x: { cat: C.shuId({ 'ダクト': 'dother', '配管': 'haikan', '保温': 'hoon', 'その他': 'other' }[p[0]], p[1]), name: n, calc: /^(m|ｍ|メートル)$/i.test(u) ? 'length' : /^(㎡|m2|kg)$/i.test(u.normalize('NFKC')) || u === '㎡' ? 'num' : 'count', unit: u } });
    });
    return { t: t, h: h };
  }
  function soroeru() {
    var d = chigai(K.jc), l = d.h.map(function (x, i) { return Object.assign({ id: 'h' + Date.now().toString(36) + i.toString(36) + Math.random().toString(36).slice(2, 5), sizes: x.s.join(','), sizeType: x.s.length ? 'text' : 'none' }, x.x); });
    if (d.t.length) { K.j = d.t.concat(K.j); K.nao = true; } if (l.length) { UI.hinIreru(l, true); if (UI.renderForm) UI.renderForm(); }
    hidari(); migi(); ima(); UI.toast([d.t.length ? '登録の ' + d.t.length + ' 品目の行を作りました。金額を入れて「保存」を押してください' : '', l.length ? '単価表の ' + l.length + ' 品目を、拾いと手拾い入力で選べるようにしました' : ''].filter(Boolean).join('。'));
  }
  function hajime(c) { var l = hyoB(); for (var i = 0; i < l.length; i++) if (Hy.bun(l[i].tab).c === c) return i; return -1; }   // その種類の、初めの表
  function migi() {
    if (K.b === 'j') return hinHyo();
    var h = hyoB()[K.i]; if (!h) { $('tkR').innerHTML = '<p>表がありません</p>'; return; }
    var hd = h.hd.map(function (r, y) {   // 見出し：同じ名前が続くマスは1つに
      var t = '', c = 0; while (c < r.length) { var n = 1; if (y < h.hd.length - 1) while (c + n < r.length && r[c + n] === r[c]) n++; t += '<th colspan="' + n + '">' + esc(r[c] === '仕切値' ? '原価' : r[c]) + '</th>'; c += n; }
      return '<tr>' + h.hidari.map(function (x) { return '<th class="s">' + (y === h.hd.length - 1 ? esc(x) : '') + '</th>'; }).join('') + t + '</tr>';
    }).join('');
    $('tkR').innerHTML = '<div class="tkH"><b>' + esc(Hy.bun(h.tab).zen + '／' + h.na) + '</b><input id="tkQ" placeholder="行をさがす（サイズ・材質など）" autocomplete="off" value="' + esc(K.q) + '"><span>Enter で下へ。Excel の表もそのまま貼り付けられます。空のマスは「単価なし」になります</span></div>' +
      '<div class="tkW"><table><thead>' + hd + '</thead><tbody>' + h.gyo.map(function (g, y) {
        return '<tr data-y="' + y + '">' + g.t.map(function (x) { return '<th class="s">' + esc(x) + '</th>'; }).join('') + g.k.map(function (k, x) { return k ? '<td><input data-x="' + x + '" inputmode="decimal" autocomplete="off" value="' + (K.v[k] == null ? '' : K.v[k]) + '"></td>' : '<td></td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
    shiboru();
  }
  function yose(s) { return String(s == null ? '' : s).normalize('NFKC').replace(/\s/g, '').toUpperCase(); }
  function shiboru() { if (K.b === 'j') return hinNaka(); var h = hyoB()[K.i], q = yose(K.q); Array.prototype.forEach.call($('tkR').querySelectorAll('tbody tr'), function (tr) { tr.hidden = !!q && yose(h.gyo[tr.getAttribute('data-y')].t.join(' ')).indexOf(q) < 0; }); }
  // 打った字 → 数。空は null、数でなければ undefined
  function kazu(s) { s = yose(s).replace(/[,¥￥円]/g, ''); if (!s) return null; return /^\d+(\.\d+)?$/.test(s) && Number(s) < 1e9 ? Number(s) : undefined; }
  function ireru(el, s) {
    if (K.b === 'j') { var jv = K.j[el.closest('tr').getAttribute('data-j')].v, jx = el.getAttribute('data-x'), jn = kazu(s); el.classList.toggle('bad', jn === undefined); if (jn === undefined) return false; if (jv[jx] !== jn) { jv[jx] = jn; K.nao = true; ima(); } return true; }
    var g = hyoB()[K.i].gyo[el.closest('tr').getAttribute('data-y')], k = g.k[el.getAttribute('data-x')], v = kazu(s); el.classList.toggle('bad', v === undefined); if (v === undefined) return false;
    if ((K.v[k] == null ? null : K.v[k]) !== v) { if (v == null) delete K.v[k]; else K.v[k] = v; K.nao = true; ima(); } return true;
  }
  function ugoku(el, dy, dx) {
    var tr = el.closest('tr'), x = Number(el.getAttribute('data-x')) + dx; while (dy) { tr = dy > 0 ? tr.nextElementSibling : tr.previousElementSibling; if (!tr) return null; if (!tr.hidden) dy -= dy > 0 ? 1 : -1; }
    return tr.querySelector('input[data-x="' + x + '"]');
  }
  $('tkR').addEventListener('input', function (e) { if (e.target.id === 'tkQ') { K.q = e.target.value; shiboru(); return; } if (e.target.hasAttribute('data-k')) { K.j[e.target.closest('tr').getAttribute('data-j')][e.target.getAttribute('data-k')] = e.target.value; K.nao = true; ima(); if (e.target.tagName === 'SELECT') hidari(); return; } if (e.target.hasAttribute('data-x')) ireru(e.target, e.target.value); });
  $('tkR').addEventListener('focusout', function (e) { if (e.target.hasAttribute('data-x')) hidariKazu(); });
  function hidariKazu() { if (K.b === 'j') return; var h = hyoB(), c = Hy.bun(h[K.i].tab).c, n = jKazu(c), b = $('tkL').querySelector('.tkT[data-i="' + K.i + '"] small'), q = Array.prototype.filter.call($('tkL').querySelectorAll('[data-s]'), function (x) { return x.getAttribute('data-s') === c; })[0]; h.forEach(function (x) { if (Hy.bun(x.tab).c === c) n += haitta(x); }); if (b) b.textContent = haitta(h[K.i]) || ''; if (q) q.querySelector('small').textContent = n || ''; }   // 数だけ書きかえる（作り直すと、左を押したときに押しそこなう）
  $('tkR').addEventListener('keydown', function (e) {
    if (!e.target.hasAttribute('data-x') || e.isComposing || e.keyCode === 229) return;
    var d = { Enter: e.shiftKey ? -1 : 1, ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); var n = ugoku(e.target, d, 0); if (n) { n.focus(); n.select(); }
  });
  $('tkR').addEventListener('paste', function (e) {   // Excel の表：押したマスから右・下へ
    if (!e.target.hasAttribute('data-x')) return; var t = (e.clipboardData || root.clipboardData).getData('text').replace(/\r\n?/g, '\n').replace(/\n$/, ''); if (!/[\t\n]/.test(t)) return;
    e.preventDefault(); var ng = 0, n = 0, hami = 0;
    t.split('\n').forEach(function (l, y) { l.split('\t').forEach(function (s, x) { var el = ugoku(e.target, y, x); if (!el) { hami++; return; } el.value = s.trim(); if (ireru(el, s)) n++; else ng++; }); });
    hidariKazu(); UI.toast(n + ' マスに入れました' + (ng ? '。数字でないマスが ' + ng + ' あります（赤い所）' : '') + (hami ? '。表からはみ出した ' + hami + ' マスは入れていません' : ''), !!(ng || hami));
  });
  // 追加した品目の一覧（表に無い大きさ・自社だけの品物）。直す・消す・足す
  function hinHyo() {
    $('tkR').innerHTML = '<div class="tkH"><b>' + esc(Hy.jibunC(K.jc) ? K.jc : (K.jc ? K.jc + '／' : '') + Hy.TSUIKA) + '</b><input id="tkQ" placeholder="行をさがす（品名・サイズなど）" autocomplete="off" value="' + esc(K.q) + '"><button type="button" id="tkTasu">＋ 品目を足す</button><button type="button" id="tkSoro" hidden></button><span>' + (Hy.jibunC(K.jc) ? '品目の名前と単位は、拾いの登録と同じにしてください。同じなら、見積で単価が自動で当たります' : 'アプリの表に無い大きさと、自社だけの品物です。同じ物が表にもあるときは、ここの金額を使います') + '</span></div><div class="tkW"><table><thead><tr>' +
      ['カテゴリ／種類', '品目', '材質', '仕様・工法', 'サイズ・型番', '単位'].concat(To.KIN, '').map(function (t) { return '<th>' + t + '</th>'; }).join('') + '</tr></thead><tbody></tbody></table></div><p id="tkN"></p>'; hinNaka();
  }
  function hinNaka() {
    var cg = chigai(K.jc), sb = $('tkSoro'); sb.hidden = !(cg.t.length || cg.h.length); sb.textContent = [cg.t.length ? '登録の ' + cg.t.length + ' 品目の行を作る' : '', cg.h.length ? cg.h.length + ' 品目を拾いの登録に入れる' : ''].filter(Boolean).join('・');
    var q = yose(K.q), jb = jibun(), l = K.j.map(function (j, i) { return i; }).filter(function (i) { var j = K.j[i]; return (!K.jc || cOf(j) === K.jc) && (!q || yose([j.n, j.z, j.h, j.s, j.c].join(' ')).indexOf(q) >= 0); });
    $('tkR').querySelector('tbody').innerHTML = l.slice(0, 300).map(function (i) {
      var j = K.j[i], c = cOf(j); return '<tr data-j="' + i + '">' + (j.r ? '<th class="s">' + esc(c) + '</th>' : '<td class="ji"><select data-k="c" aria-label="カテゴリ／種類"><option value="">（選ぶ）</option>' + Hy.SHURUI.concat(jb, c && Hy.SHURUI.indexOf(c) < 0 && jb.indexOf(c) < 0 ? c : []).map(function (x) { return '<option' + (x === c ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></td>') + ['n', 'z', 'h', 's', 'u'].map(function (k) { return j.r ? '<th class="s">' + esc(j[k]) + '</th>' : '<td class="ji"><input data-k="' + k + '" autocomplete="off" value="' + esc(j[k]) + '"></td>'; }).join('') + j.v.map(function (v, x) { return '<td><input data-x="' + x + '" inputmode="decimal" autocomplete="off" value="' + (v == null ? '' : v) + '"></td>'; }).join('') + '<td><button type="button" data-kesu="' + i + '">消す</button></td></tr>';
    }).join(''); $('tkN').textContent = l.length > 300 ? 'はじめの 300 件を出しています（全部で ' + l.length.toLocaleString() + ' 件）。ほかの品物は、上の欄でさがしてください' : l.length ? '' : K.j.length ? '合う品物がありません' : 'まだありません。「Excel を読み込む」か「＋ 品目を足す」で入れます';
  }
  $('tkR').addEventListener('click', function (e) {
    if (e.target.id === 'tkSoro') return soroeru();
    if (e.target.id === 'tkTasu') { K.j.unshift({ n: '', z: '', h: '', s: '', u: '', c: K.jc, v: [null, null, null, null], r: null }); K.nao = true; K.q = ''; hinHyo(); hidari(); ima(); $('tkR').querySelector('[data-k=n]').focus(); return; }
    if (e.target.hasAttribute('data-kesu')) { K.j.splice(Number(e.target.getAttribute('data-kesu')), 1); K.nao = true; hinNaka(); hidari(); ima(); }
  });
  $('tkL').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-shu')) return UI.shuMado(KA[b.getAttribute('data-shu')], 'tkNh', function (id) { var c = cMei(id); if (K.b !== 'j') K.bk = K.b; K.b = 'j'; K.s = K.jc = c; K.q = ''; if (chigai(c).t.length) soroeru(); else { hidari(); migi(); } if (UI.renderForm) UI.renderForm(); });
    if (b.hasAttribute('data-s')) { var c = b.getAttribute('data-s'), t = hajime(c); K.s = c; if (t >= 0) { if (K.b === 'j') K.b = K.bk; K.i = t; } else { if (K.b !== 'j') K.bk = K.b; K.b = 'j'; K.jc = c; } }
    else if (b.getAttribute('data-b') === 'j') { if (K.b !== 'j') K.bk = K.b; K.b = 'j'; K.jc = b.getAttribute('data-c'); }
    else if (b.hasAttribute('data-b')) { K.b = K.bk = b.getAttribute('data-b'); K.i = Math.max(0, hajime(K.s)); K.s = Hy.bun(hyoB()[K.i].tab).c; }
    else { if (K.b === 'j') K.b = K.bk; K.i = Number(b.getAttribute('data-i')); }
    K.q = ''; hidari(); migi();
  });
  async function hozon() {
    if (!K.hyo || K.machi || K.D) return; var bad = $('tkR').querySelector('input.bad'); if (bad) { bad.focus(); return UI.toast('数字でないマスがあります（赤い所）', true); }
    var mei = {}, dame = K.j.filter(function (j) { var k = To.jkey(j), d = !String(j.n).trim() || !String(j.u).trim() || mei[k]; mei[k] = 1; return d; })[0];
    if (dame) { K.b = 'j'; K.jc = ''; K.q = dame.n; hidari(); migi(); return UI.toast(!String(dame.n).trim() ? '品目の名前が空の所があります' : !String(dame.u).trim() ? '「' + dame.n + '」の単位が空です' : '「' + dame.n + '」に、同じ品物が2つあります', true); }
    K.machi = true; var b = $('tkSave'); b.disabled = true; b.textContent = '保存しています…'; var d = { v: Object.assign({}, K.v), j: JSON.parse(JSON.stringify(K.j)), o: K.o }, okutta = JSON.stringify([d.v, d.j]);
    try {
      var x = await H.srv('tankaSave', Object.assign(d, { at: K.at })); K.at = x.at; K.nao = JSON.stringify([K.v, K.j]) !== okutta; await H.yomu(true); ima(); UI.toast('保存しました。作ってある見積に入れるときは、見積の「単価を読み直す」を押してください');
    } catch (e) { UI.toast('保存できませんでした：' + e.message, true); }
    K.machi = false; b.disabled = false; b.textContent = '保存';
  }
  function tojiru() { if (K.D) return yameru(); if (K.nao) UI.modal('<p>入れた単価を保存していません。<br>保存しないで進みますか？</p>', function () { K.nao = false; P.hidden = true; }, '保存しないで進む'); else P.hidden = true; }
  $('tkOut').onclick = function () {
    if (!K.hyo) return; var a = document.createElement('a'), d = new Date(), p = function (n) { return ('0' + n).slice(-2); };
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'hajiite-kai-tanka', ver: 2, v: K.v, j: K.j, o: K.o })], { type: 'application/json' })); a.download = '自社の単価表_' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '.json'; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 600000); UI.toast('PCに控えを保存しました：' + a.download);
  };
  $('tkIn').onclick = function () { if (K.hyo && !K.D) $('tkF').click(); };
  $('tkF').onchange = function () { var f = $('tkF').files[0]; $('tkF').value = ''; if (f) hikae(f); };
  async function hikae(f) {
    if (!K.hyo) return;
    try {
      var o = JSON.parse(await f.text()), ari = {}, v = {}, n = 0, nai = 0; if (o.app !== 'hajiite-kai-tanka' || !o.v) throw new Error('自社の単価表の控えではありません');
      K.hyo.forEach(function (h) { h.gyo.forEach(function (g) { g.k.forEach(function (k) { if (k) ari[k] = 1; }); }); });
      Object.keys(o.v).forEach(function (k) { if (ari[k] && typeof o.v[k] === 'number' && o.v[k] >= 0) { v[k] = o.v[k]; n++; } else nai++; });
      UI.modal('<p>控えの単価 ' + n + ' か所に' + (o.j ? 'と品物 ' + o.j.length + ' 件' : '') + 'に入れ替えます。<br>今の画面の単価 ' + kazoe() + ' か所' + (o.j ? 'と品物 ' + K.j.length + ' 件' : '') + 'は消えます。「保存」を押すまでは元に戻せます。</p>' + (nai ? '<p class="na">今の表に無い ' + nai + ' か所は入りません。</p>' : ''), function () { K.v = v; if (Array.isArray(o.j)) K.j = o.j; if (o.o) K.o = o.o; K.nao = true; hidari(); migi(); ima(); }, '入れ替える');
    } catch (e) { UI.toast('控えを読めませんでした：' + e.message, true); }
  }

  // ---------------- Excel の取り込み ----------------
  var XL = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  function sakuin() { return K.ix || (K.ix = To.tsukuru({ tanka: H.G.kaiT.tanka, genka: H.G.kaiT.genka })); }
  function matsu(t) { $('tkT').innerHTML = '<p>' + t + '</p>'; $('tkT').hidden = false; $('tkM').hidden = true; return new Promise(function (r) { setTimeout(r, 40); }); }
  function modoru() { K.D = null; $('tkT').hidden = true; $('tkT').innerHTML = ''; $('tkM').hidden = false; hidari(); migi(); ima(); }
  function dasu(nk, na) { var ac = {}; ac[XL] = ['.xlsx']; return UI.saveBlob(new Blob([Ka.tsukuru({ na: sakuin().na, nokori: nk })], { type: XL }), na + '.xlsx', 'Excel（単価を入れる表）', ac); }
  $('tkKara').onclick = function () { if (K.hyo) dasu(null, '単価を入れる表'); };
  function hozonMae() { if (K.nao) { UI.toast('手で直した所を、先に「保存」してください', true); return true; } return K.machi || !K.hyo; }
  $('tkYomu').onclick = function () { if (!hozonMae()) $('tkX').click(); };
  $('tkX').onchange = function () { var f = $('tkX').files[0]; $('tkX').value = ''; if (f) yomu(f); };
  async function yomu(f) {
    if (hozonMae()) return; if (!/\.(xlsx|xlsm|xls|csv)$/i.test(f.name)) return UI.toast('Excel（.xlsx・.xls）か CSV のファイルを選んでください', true); if (f.size > 30e6) return UI.toast('ファイルが大きすぎます（30MBまで）', true);
    try {
      await matsu('「' + esc(f.name) + '」を読んでいます…'); var h = Ka.hiraku(root.XLSX, await f.arrayBuffer(), f.name), y; if (root.HajiiteKaiXl.jibun(root.XLSX.read(new Uint8Array(await f.arrayBuffer()), { type: 'array', bookSheets: false, sheetRows: 1 }))) { modoru(); return UI.modal('<p>アプリが書いた単価表の Excel です。</p><p>指定したフォルダに置いて、「設定」→「指定フォルダ」→「フォルダから読み込む」で入れてください。</p>', null, '閉じる', true); } y = To.yomu(h.l);
      if (!y.l.length) { modoru(); return UI.modal('<p>金額の入った行が見つかりませんでした。</p>' + h.ng.concat(y.ng).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '<p>「空の Excel を出す」の表に貼ってから読み込んでください。</p>', null, '閉じる', true); }
      K.D = { na: f.name, l: y.l, ng: h.ng.concat(y.ng), ans: {}, oboe: true, toi: {}, na1: {}, tomo: {}, sumi: false }; await ateru();
    } catch (e) { modoru(); UI.toast('読み込めませんでした：' + e.message, true); }
  }
  async function ateru() {
    var D = K.D, t = $('tkT').scrollTop; await matsu('どの品物かを調べています…（' + D.l.length.toLocaleString() + ' 行）'); if (K.D !== D) return; D.tsukau = {};
    var a = Object.assign({}, D.oboe ? K.o : {}, D.ans), ans = new Proxy(a, { get: function (o, k) { var v = o[k]; if (v !== undefined && D.ans[k] === undefined) D.tsukau[k] = 1; return v; } });
    D.r = To.ateru(sakuin(), D.l, ans, { v: K.v, j: K.j }); D.r.kiku.forEach(function (k) { D.toi[k.id] = k; }); D.r.shiranai.forEach(function (s) { D.toi[s.id] = s; }); kakunin(); $('tkT').scrollTop = t;
  }
  function nagai(e) { return [e.na || '（品名なし）', e.zs, e.sh, e.sz, e.u].filter(Boolean).join('　'); }
  function yen(v) { return Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 }); }
  var YOME = { e: 1, dame: 1, hi: 1, ue0: 1 }, KONKAI = { e: 1, dame: 1, hi: 1, ue0: 1, dup: 1 };   // 読めない物／このファイルだけの答え（覚えない）
  function sen(id, l, na) { return '<select data-id="' + esc(id) + '" aria-label="' + esc(na) + '">' + l + '</select>'; }
  function op(v, t, s) { return '<option value="' + esc(v) + '"' + (s ? ' selected' : '') + '>' + esc(t) + '</option>'; }
  function doko(l) { return esc(l[0].b + ' ' + l[0].y + '行目') + (l.length > 1 ? '<br>ほか ' + (l.length - 1).toLocaleString() + ' 行' : ''); }
  function dousuru(k) {
    var x = k.nashiX ? '' : op('x', k.l.length > 1 ? 'この ' + k.l.length.toLocaleString() + ' 行は入れない' : 'この行は入れない');
    if (k.kin) return '<input data-kin="' + esc(k.id) + '" inputmode="decimal" autocomplete="off" placeholder="金額"><button type="button" data-x1="' + esc(k.id) + '">この行は入れない</button>';
    if (!k.opts.length && !k.jisha) return '<button type="button" data-x1="' + esc(k.id) + '">' + (k.l.length > 1 ? 'この ' + k.l.length.toLocaleString() + ' 行は入れない' : 'この行は入れない') + '</button>';
    return sen(k.id, op('', '選ぶ') + k.opts.map(function (o) { return op(o[0], o[1]); }).join('') + (k.jisha ? op('自社の品物', '自社の品物として足す' + (k.susume === '自社の品物' ? '（おすすめ）' : '')) : '') + x, k.na + '：' + k.wake) +
      (KONKAI[k.a] ? '' : '<label><input type="checkbox" data-o="' + esc(k.id) + '"' + (D1(k.id) ? ' checked' : '') + '>次からも同じにする</label>');
  }
  function D1(id) { return K.D.tomo[id] !== false; }
  function kakunin() {
    var D = K.D, r = D.r, yo = {}, er = {}; r.kiku.forEach(function (k) { k.l.forEach(function (e) { (YOME[k.a] ? yo : er)[e.i] = 1; }); }); var n = r.kazu.shin + r.kazu.kawaru, ne = Object.keys(er).length, ny = Object.keys(yo).length, ob = Object.keys(D.tsukau).length, kt = Object.keys(D.ans), S = sakuin(), hy = {};
    S.na.forEach(function (x) { (hy[x.t] = hy[x.t] || []).push(x); }); var zen = Object.keys(hy).map(function (t) { return '<optgroup label="' + esc(Hy.bunT(t)) + '">' + hy[t].map(function (x) { return op(x.kj, x.na); }).join('') + '</optgroup>'; }).join('');
    function kotae(id) { var k = D.toi[id], v = D.ans[id], o = k && k.opts && k.opts.filter(function (q) { return String(q[0]) === String(v); })[0]; return v === 'x' ? '入れない' : v === '自社の品物' ? '自社の品物として足す' : o ? o[1] : id.slice(0, 3) === 'na|' ? (S.na.filter(function (q) { return q.kj === v; })[0] || { na: v }).na + ' と同じ品物' : v; }
    function tile(c, t, v) { return '<div class="' + c + '">' + t + '<b>' + v.toLocaleString() + '<small> 行</small></b></div>'; }
    $('tkT').innerHTML = '<h3>' + esc(D.na) + '</h3><div class="tkS">' + tile('a', '新しく入る', r.kazu.shin) + tile('b', '金額が変わる', r.kazu.kawaru) + tile('c', 'どれのことか選ぶ', ne) + tile('d', '読めない', ny) + '</div>' +
      '<div class="tkG"><button type="button" class="hoz" data-g="ire"' + (n ? '' : ' disabled') + '>' + (r.nokori.length ? '分かる ' + n.toLocaleString() + ' 行を先に入れる' : n.toLocaleString() + ' 行を入れる') + '</button>' + (r.nokori.length ? '<button type="button" data-g="nokori">残りの行だけ Excel で出す</button>' : '') + '<button type="button" data-g="yame">' + (D.sumi ? '閉じる' : 'やめる') + '</button><span>空のマスは「変えない」。前の単価は消えません' + (r.kazu.onaji ? '。同じ金額 ' + r.kazu.onaji.toLocaleString() + ' 行' : '') + (r.iranai ? '。入れない ' + r.iranai.toLocaleString() + ' 行' : '') + '</span></div>' +
      D.ng.map(function (t) { return '<p class="na">' + esc(t) + '</p>'; }).join('') +
      (ob ? '<p>前に決めた答え ' + ob + ' つを使っています。<button type="button" data-g="wasure">使わないで決め直す</button></p>' : '') +
      (r.kiku.length ? '<h4>決めてほしい所</h4><table><thead><tr><th>Excel の行</th><th>書いてあった物</th><th>わけ</th><th>どうする</th></tr></thead><tbody>' + r.kiku.slice(0, 200).map(function (k) { return '<tr class="' + (YOME[k.a] ? 'd' : 'c') + '"><td>' + doko(k.l) + '</td><td>' + esc(nagai(k.l[0])) + '</td><td>' + esc(k.wake) + '</td><td>' + dousuru(k) + '</td></tr>'; }).join('') + '</tbody></table>' + (r.kiku.length > 200 ? '<p>はじめの 200 件を出しています（全部で ' + r.kiku.length.toLocaleString() + ' 件）</p>' : '') : '') +
      (r.shiranai.length ? '<h4>アプリの表に無い品名（自社の品物として足します）</h4><table><thead><tr><th>品名</th><th>行</th><th>アプリの品物と同じなら選ぶ</th></tr></thead><tbody>' + r.shiranai.slice(0, 200).map(function (s) { return '<tr><td>' + esc(s.na) + '</td><td>' + s.n.toLocaleString() + '</td><td>' + sen(s.id, op('', '自社の品物として足す', 1) + (s.koho.length ? '<optgroup label="似た品名">' + s.koho.map(function (x) { return op(x.kj, x.na); }).join('') + '</optgroup>' : '') + op('x', '入れない') + zen, s.na) + '<label><input type="checkbox" data-o="' + esc(s.id) + '"' + (D1(s.id) ? ' checked' : '') + '>次からも同じにする</label></td></tr>'; }).join('') + '</tbody></table>' + (r.shiranai.length > 200 ? '<p>はじめの 200 件を出しています（全部で ' + r.shiranai.length.toLocaleString() + ' 件）</p>' : '') : '') +
      (kt.length ? '<h4>決めた所</h4><table><tbody>' + kt.map(function (id) { var k = D.toi[id]; return '<tr><td>' + esc(k ? k.na + (k.wake ? '：' + k.wake : '') : id) + '</td><td>' + esc(kotae(id)) + '</td><td><button type="button" data-nao="' + esc(id) + '">選び直す</button></td></tr>'; }).join('') + '</tbody></table>' : '') +
      (r.kawari.length ? '<h4>金額が変わる行</h4><table><thead><tr><th>Excel の行</th><th>品物</th><th>欄</th><th>今</th><th>新しい金額</th></tr></thead><tbody>' + r.kawari.slice(0, 200).map(function (w) { return '<tr><td>' + doko([w[0]]) + '</td><td>' + esc(nagai(w[0])) + '</td><td>' + To.KIN[w[3]] + '</td><td class="n">' + yen(w[1]) + '</td><td class="n">' + yen(w[2]) + '</td></tr>'; }).join('') + '</tbody></table>' + (r.kawari.length > 200 ? '<p>はじめの 200 行を出しています（全部で ' + r.kawari.length.toLocaleString() + ' 行）</p>' : '') : '');
  }
  $('tkT').addEventListener('change', function (e) {
    var t = e.target, D = K.D; if (!D || K.machi) return; if (t.hasAttribute('data-o')) { D.tomo[t.getAttribute('data-o')] = t.checked; return; }
    if (t.hasAttribute('data-kin')) { if (!kazu(t.value)) { t.classList.add('bad'); return UI.toast('金額を数字で入れてください', true); } D.ans[t.getAttribute('data-kin')] = t.value; return ateru(); }
    if (t.hasAttribute('data-id') && t.value) { D.ans[t.getAttribute('data-id')] = t.value; ateru(); }
  });
  $('tkT').addEventListener('click', function (e) {
    var b = e.target.closest('button'), D = K.D; if (!b || !D || !D.r || K.machi) return; var g = b.getAttribute('data-g');
    if (b.hasAttribute('data-x1')) { D.ans[b.getAttribute('data-x1')] = 'x'; ateru(); } if (b.hasAttribute('data-nao')) { var id = b.getAttribute('data-nao'); delete D.ans[id]; delete K.o[id]; ateru(); }
    if (g === 'wasure') { D.oboe = false; D.sute = Object.keys(D.tsukau); ateru(); } if (g === 'yame') yameru(); if (g === 'nokori') dasu(To.nokoriHyo(D.r.nokori).slice(1), '入らなかった行'); if (g === 'ire') ire();
  });
  function yameru() { if (K.machi) return; if (K.D.sumi || !K.D.r) return modoru(); UI.modal('<p>読み込んだ Excel の単価は、まだ入れていません。<br>やめますか？</p>', modoru, 'やめる', false, { noText: '続ける' }); }
  async function ire() {
    var D = K.D, r = D.r, n = r.kazu.shin + r.kazu.kawaru, o = Object.assign({}, K.o); (D.sute || []).forEach(function (k) { delete o[k]; }); Object.keys(D.ans).forEach(function (k) { var t = D.toi[k]; if (!(t && (KONKAI[t.a] || /^hb/.test(k))) && D.tomo[k] !== false) o[k] = String(D.ans[k]); });
    K.machi = true; await matsu('入れています…');
    try {
      await H.srv('tankaSave', Object.assign({ v: r.v, j: r.j, o: o, at: K.at }, D.sumi ? {} : { tori: 1 })); D.sumi = true; await H.yomu(true); if (H.G.err) throw new Error('入れましたが、読み直せませんでした。閉じて開き直してください'); uketoru(); K.machi = false; ima();
      UI.toast(n.toLocaleString() + ' 行を入れました。作ってある見積に入れるときは、見積の「単価を読み直す」を押してください'); if (r.nokori.length) await ateru(); else modoru();
    } catch (e) { K.machi = false; UI.toast('入れられませんでした：' + e.message, true); if (K.D) kakunin(); }
  }
  $('tkModo').onclick = function () {
    if (!K.mae || K.D || hozonMae()) return; var d = new Date(K.mae.toki), p = function (x) { return ('0' + x).slice(-2); };
    UI.modal('<p>' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ' に取っておいた単価（' + K.mae.kazu.toLocaleString() + ' か所）に戻します。<br>今の単価と入れ替わるので、もう一度押すと今の単価に戻ります。</p>', function () { modosu(); }, '戻す');
  };
  async function modosu() {
    K.machi = true; ima('戻しています…'); try { await H.srv('tankaModosu', { at: K.at }); await H.yomu(true); if (H.G.err) throw new Error(H.G.err); uketoru(); hidari(); migi(); UI.toast('取り込む前の単価に戻しました'); } catch (e) { UI.toast('戻せませんでした：' + e.message, true); } K.machi = false; ima();
  }
  P.addEventListener('dragover', function (e) { e.preventDefault(); e.stopPropagation(); }); P.addEventListener('drop', function (e) { e.preventDefault(); e.stopPropagation(); var f = e.dataTransfer.files[0]; if (!f) return; if (K.D) return UI.toast('今の取り込みを終えてから、次のファイルを入れてください', true); if (/\.json$/i.test(f.name)) hikae(f); else yomu(f); });

  bt.onclick = hiraku; $('tkSave').onclick = hozon; $('tkNo').onclick = tojiru;
  root.addEventListener('beforeunload', function (e) { if (K.nao) { e.preventDefault(); e.returnValue = ''; } });
  // 指定フォルダから単価を読み込んだあと（shitei.js）。開いてある画面を新しい中身にする
  function yominaoshi() { if (!K.hyo || K.nao || K.D || !H.G.kaiT) return; uketoru(); hidari(); migi(); ima(); }
  root.HajiiteTankaGamen = { hiraku: hiraku, K: K, yominaoshi: yominaoshi };
})(typeof window !== 'undefined' ? window : this);

;(window.HJ_HAN = window.HJ_HAN || {})['tanka_gamen.js'] = 'hk20270102-06t01021833';
