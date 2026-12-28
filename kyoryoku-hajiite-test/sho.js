/* ============================================================================
 * はじいて君（見積アプリ） — 見積書（表紙・工事内訳書・内訳明細書）（2026-12-12）
 * Copyright (c) 2026 エクスケアダクト. All rights reserved.
 * 社外秘。許可なく複製・改変・再配布・解析・他システムへの流用を禁じます。
 *
 * 形は 見本_見積書（表紙 案D・工事内訳・内訳。2026-12-11 ユーザー決定）と同じ。
 * 会社の欄（社名・住所・ロゴ・印）は公開の場所に置かず、見積の権限がある人にだけサーバーから渡す。
 * ========================================================================== */
(function () {
  'use strict';
  var H = window.HAJIITE, G = H.G, Mi = window.HajiiteMitsu, S = window.__hiroi, UI = window.NTSM_UI, esc = UI.esc, yen = H.yen, kazu = H.kazu, num = Mi.num;
  var $ = function (id) { return document.getElementById(id); }, box = $('hjSho'), K = null, kLoad = null, PG = [];
  box.innerHTML = '<aside class="hjSide" id="hjForm"></aside><div class="hjBody"><div id="hjMsg2"></div><div id="hjPages"></div><div class="hjTot2" id="hjTot2"></div></div>';
  var host = document.createElement('div'); host.id = 'hjHost'; document.body.appendChild(host);   // ページ分けを測る所（見えない）
  var style = document.createElement('style'); style.id = 'hjPageSize'; document.head.appendChild(style);

  // 会社の欄は「会社の設定」（settei.js・はじいて君データ／設定／会社.json）から。2026-12-23 ユーザー決定
  var ST = window.HajiiteSettei;
  function kaisha() { return K || kLoad || (kLoad = ST.yomu().then(function (d) { K = d; kLoad = null; fKey = null; dasu(); }, function (e) { kLoad = null; UI.toast('見積書の会社の欄（会社の設定）を読めませんでした：' + e.message, true); })); }
  // 担当＝作った人（2026-12-23 ユーザー「担当者は作成者で」）。前からの見積で作った人が無いときは、今ログインしている人
  function tantoOf() { var me = window.NTSM && window.NTSM.me && window.NTSM.me(); return (G.M && G.M.sakusei && G.M.sakusei.name) || (me && me.name) || ''; }
  function hiJ(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? m[1] + '年' + Number(m[2]) + '月' + Number(m[3]) + '日' : String(s || ''); }
  function kyo() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  // 見積書に出す中身。左の欄に入れた物が先、空なら物件情報から
  function naka() {
    var s = G.M.sho, i = S.proj.info || {}, v = function (k, d) { return s[k] == null ? d : s[k]; };
    var r = { to: v('to', i.client ? i.client + '　御中' : ''), mei: v('mei', S.proj.name || ''), no: v('no', i.no || ''), hi: v('hi', kyo()), basho: v('basho', i.place || ''), kouki: v('kouki', i.kStart || i.kEnd ? hiJ(i.kStart) + ' ～ ' + hiJ(i.kEnd) : ''), kigen: i.kigen ? i.kigen : v('kigen', ''), harai: v('harai', ''), biko: v('biko', '見積金額は税別です。'), tokki: v('tokki', ''), nebiki: v('nebiki', ''), pH: v('pH', true), pU: v('pU', true), pM: v('pM', true), wkb: v('wkb', true), wsys: v('wsys', true), shiki: v('shiki', ''), tanto: tantoOf(), osu: K ? ST.osuOf(K, s) : {} }, o = r.osu;
    r.inK = o.kaku; r.in0 = o[0]; r.in1 = o[1]; r.in2 = o[2]; return r;   // 左の欄のチェック（data-s）と同じ名前でも持つ
  }
  var RAN = [['to', '宛先', 'text'], ['mei', '物件名', 'text'], ['no', '見積番号', 'text'], ['hi', '見積日', 'date'], ['basho', '工事場所', 'text'], ['kouki', '工期', 'text'], ['kigen', '見積有効期限', 'date'], ['harai', '御支払条件', 'text'], ['nebiki', '出精値引（円）', 'num'], ['biko', '備考・別途工事（表紙）', 'area'], ['tokki', '特記事項（工事内訳書）', 'area']];
  var fKey = null;
  function form() {   // 左の欄は物件ごとに1回だけ作り、あとは中の字だけを替える（作り直すと、打っている欄から外れてしまう）
    var n = naka();
    var fk = G.M.key + '|' + (K ? K.inban.map(function (b) { return ST.tsukau(b) ? 1 : 0; }).join('') + (K.kaku ? 'k' : '') : 'x');
    if (fKey === fk) {
      Array.prototype.forEach.call($('hjForm').querySelectorAll('[data-s]'), function (t) { var v = n[t.getAttribute('data-s')]; if (t === document.activeElement) return; if (t.type === 'checkbox') t.checked = !!v; else if (t.value !== String(v)) t.value = v; });
      return;
    }
    fKey = fk;
    $('hjForm').innerHTML = (K ? '<label>書式<select data-s="shiki"><option value="">会社の設定のまま（' + ST.shikiOf(K.shiki).na + '）</option>' + ST.SHIKI.map(function (s) { return '<option value="' + s.k + '"' + (n.shiki === s.k ? ' selected' : '') + '>' + s.na + '</option>'; }).join('') + '</select></label>' : '') + '<h2>見積書に出す内容</h2>' + RAN.map(function (r) {
      var v = n[r[0]], a = ' data-s="' + r[0] + '"'; return '<label>' + r[1] + (r[2] === 'area' ? '<textarea' + a + ' rows="4">' + esc(v) + '</textarea>' : '<input' + a + (r[2] === 'date' ? ' type="date"' : r[2] === 'num' ? ' inputmode="numeric"' : '') + ' value="' + esc(v) + '">') + '</label>';
    }).join('') + '<p class="hint">特記事項は1行に1つ。行の頭に「！」を付けると赤い字になります。</p><h2>出すページ</h2>' + [['pH', '表紙'], ['pU', '工事内訳書'], ['pM', '内訳明細書']].map(function (p) { return '<label class="ck"><input type="checkbox" data-s="' + p[0] + '"' + (n[p[0]] ? ' checked' : '') + '>' + p[1] + '</label>'; }).join('') + inForm(n);
  }
  // 押す印（見積書ごと。2026-12-23 ユーザー決定「作成者が見積書ごとに選ぶ」）。印の枠と角印は「会社の設定」で登録する
  function inForm(n) {
    if (!K) return '';
    var l = K.inban.map(function (b, i) { return ST.tsukau(b) ? '<label class="ck"><input type="checkbox" data-s="in' + i + '"' + (n.osu[i] ? ' checked' : '') + '>' + esc(b.label || '印' + (i + 1)) + (b.name ? '（' + esc(b.name) + '）' : '') + (b.img ? '' : '<small class="hint"> 印の画像なし</small>') + '</label>' : ''; }).join('');
    return '<h2>押す印</h2>' + (K.kaku ? '<label class="ck"><input type="checkbox" data-s="inK"' + (n.osu.kaku ? ' checked' : '') + '>角印</label>' : '') + l +
      (!K.kaku && !l ? '<p class="hint">角印・印鑑はまだ登録されていません。</p>' : '') + '<p class="hint">担当（作った人）：' + esc(n.tanto || '—') + '</p><button type="button" class="b" data-b="settei">会社の設定を開く</button>';
  }

  // ---------------- ページを作る ----------------
  // 紙の始まり：書式の印と色を付ける（会社の設定、見積書ごとに選んだ物が先）
  function kamiA(n, Kd, cls) { var k = ST.kami(Kd || K, n.shiki); return '<div class="pg ' + (cls ? cls + ' ' : '') + k.cls + '" style="' + k.st + '">'; }
  function atama(t, n) { return '<div class="hd"><h1>' + t + '</h1><div class="r num">' + esc(n.mei) + '<br>見積番号 ' + esc(n.no) + '　' + esc(hiJ(n.hi)) + '</div></div>'; }
  function ashi(p) { return '<div class="ft"><span>' + esc(K.name) + '</span><span class="num">P.' + p + '</span></div><div class="fl"></div>'; }
  function hyoshi(n, kei, Kd, o) {
    Kd = Kd || K; o = o || { tanto: n.tanto, osu: n.osu };
    var rows = [['物件名', n.mei], ['工事場所', n.basho], ['工期', n.kouki], ['見積有効期限', hiJ(n.kigen)], ['御支払条件', n.harai]].filter(function (r) { return r[1]; });
    return kamiA(n, Kd, 'hy') + '<div class="band"><h1>御見積書</h1><div class="r num">見積番号 ' + esc(n.no) + '<br>' + esc(hiJ(n.hi)) + '</div></div><div class="hb"><div class="top"><div><div class="to">' + esc(n.to) + '</div><div class="lead">下記の通り御見積申し上げます。<br>何卒御用命賜りますようお願い申し上げます。</div></div>' +
      '<div class="coSp"></div></div>' +   // 会社の欄は紙の上に重ねる層（ST.sou。配置は会社の設定で決める）
      '<div class="amt"><div class="l">御見積金額</div><div class="v num">¥' + yen(kei) + '-<small>（消費税別）</small></div></div>' +
      '<table class="info">' + rows.map(function (r) { return '<tr><th>' + r[0] + '</th><td class="num">' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>' +
      (n.biko.trim() ? '<div class="note"><b>備考・別途工事</b>' + esc(n.biko.trim()).replace(/\n/g, '<br>') + '</div>' : '') + '</div><div class="hf"></div>' + ST.sou(Kd, o) + '</div>';
  }
  // 行に出す [単価, 金額]。製作（材料）がある行は製作、取付だけの行（ダンパー取付・器具・機器など）は取付の単価と金額をその行に出す
  function tk(x) { return x.moji || x.shi ? [null, null] : x.jido && x.jido.how === 'tsugi' ? [null, x.kSei] : x.sei ? [x.sei, x.kSei] : x.mono ? [null, null] : x.tori ? [x.tori, x.kTori] : [null, null]; }   // メーカー品で物が空白：行の単価・金額は空白（取付は同上取付費）
  // 「同上取付費」＝製作のある行と、御社支給の行の取付の合計（見本の機器類工事と同じ）
  function doujou(s) { return s.rows.reduce(function (a, x) { return a + (x.sei || x.shi || x.mono ? x.kTori : 0); }, 0); }
  function dai(x) { return x.jido && x.jido.how === 'dai'; }   // 運賃（台数×1台いくら）だけは、経費でも単価を出す
  // 1つの工事の内訳の行（見本と同じ並び：工事の種類ごとに 品名…→同上取付費→小計。経費は1行ずつ）
  function gyoList(g) {
    var l = [], no = 0;
    g.secs.forEach(function (s) {
      if (s.name === '経費') { s.rows.forEach(function (x) { if (!x.off) l.push(row('e' + mt(x), ++no, x.name, x.spec, kazu(x.qty), x.unit, dai(x) ? yen(x.sei) : '', kingaku(x, x.kin))); }); return; }
      l.push('<tr class="g"><td class="c">' + (++no) + '</td><td colspan="6">' + esc(s.name) + '</td></tr>'); var mae = null;
      // 同上継手類・同上取付費は規格の欄の右寄せ（らくらくの見積書と同じ。2026-12-21 ユーザー「インデント直ってないよね？」）。品名は工事の見出しから1文字下げ、付帯品はもう1文字下げる（2026-12-21 ユーザー）
      s.rows.forEach(function (x) { var nm = x.name === mae && x.spec ? '' : x.name, t = tk(x), ts = x.jido && x.jido.how === 'tsugi'; mae = x.name; l.push(row((ts ? 'k' : 'i' + (x.fz ? ' fz' : '')) + mt(x), '', ts ? '' : nm, ts ? x.name : x.spec, kazu(x.qty), x.unit, t[0] == null ? '' : yen(t[0]), kingaku(x, t[1])));
        if (x.kino) l.push(row('i kn', '', '', x.kino, '', '', '', '')); });   // 機器の機能（定価表の性能）は次の行の規格に（住友の明細と同じ。2026-12-20 ユーザー）
      var dj = doujou(s); if (dj) l.push(row('k', '', '', '同上取付費', '1', '式', '', yen(dj)));
      l.push('<tr class="s"><td></td><td class="nm"></td><td class="r sp lb">小計</td><td></td><td></td><td></td><td class="r num">' + yen(s.kei) + '</td></tr>');   // 小計は規格の欄の右寄せ（らくらくの見積書と同じ。2026-12-21 ユーザー「小計も見本と同じ位置にして」）
    });
    l.push('<tr class="tot"><td></td><td colspan="5" class="lb2">合計</td><td class="r num">' + yen(g.kei) + '</td></tr>'); return l;
  }
  function mt(x) { return !x.moji && x.status !== 'ok' ? ' mt' : ''; }   // 未定の行：画面では少し色を付ける（印刷・PDFには出さない。2026-12-17 ユーザー「赤文字未定のみではなく、白地から少しハイライト」）
  function kingaku(x, v) { return x.moji ? '<span class="sh">' + esc(x.moji) + '</span>' : x.status !== 'ok' ? '<span class="mi">未定</span>' : x.shi ? '<span class="sh">' + Mi.SHI + '</span>' : v == null ? '' : yen(v); }
  function row(k, no, nm, sp, q, u, p, a) { return '<tr class="' + k + '"><td class="c">' + no + '</td><td class="nm"' + (sp ? '' : ' colspan="2"') + '>' + esc(nm) + '</td>' + (sp ? '<td class="r sp">' + esc(sp) + '</td>' : '') + '<td class="r num">' + q + '</td><td class="c">' + esc(u) + '</td><td class="r num">' + p + '</td><td class="r num">' + a + '</td></tr>'; }
  var HEAD = '<tr><th style="width:34px">No.</th><th>品名</th><th style="width:150px">規格</th><th style="width:50px">数量</th><th style="width:40px">単位</th><th style="width:84px">単価</th><th style="width:100px">金額</th></tr>';
  function meisai(n, g, no, p0) {   // 高さを測りながらページに分ける
    var out = [], l = gyoList(g), tb, bd, pg;
    function atarashii(cont) {
      host.innerHTML = kamiA(n) + atama('内訳明細書', n) + '<div class="bd"><div class="sec"><div class="n">' + no + '　' + esc(g.name) + '<small>' + esc(g.sub) + (cont ? '（つづき）' : '') + '</small></div><div class="a">この工事の金額<b class="num">' + yen(g.kei) + '</b></div></div><table class="t"><thead>' + HEAD + '</thead><tbody></tbody></table><div class="cont"></div></div>' + ashi(p0 + out.length) + '</div>';
      pg = host.firstChild; tb = pg.querySelector('tbody'); bd = pg.querySelector('.bd');
    }
    function shimau() { Array.prototype.forEach.call(pg.querySelectorAll('td.nm,td.sp'), function (td) { var z = 12; while (td.scrollWidth > td.clientWidth && z > 8) { z -= .5; td.style.fontSize = z + 'px'; } }); out.push(pg.outerHTML); }
    atarashii(false);
    for (var i = 0; i < l.length; i++) {
      tb.insertAdjacentHTML('beforeend', l[i]);
      if (tb.children.length < 2 || tb.parentNode.getBoundingClientRect().bottom <= bd.getBoundingClientRect().bottom - 24) continue;
      tb.lastElementChild.remove(); var back = 0, c = function (k) { var e = tb.children[k]; return e ? e.className : ''; };
      if (/class="s"/.test(l[i]) && c(tb.children.length - 1) !== 'g') { tb.lastElementChild.remove(); back++; }   // 小計だけが次のページに行かないように
      var gi = -1; for (var j = tb.children.length - 1; j >= 0; j--) { if (c(j) === 'g') { gi = j; break; } if (c(j) === 's' || c(j) === 'e') break; }
      if (gi > 0 && tb.children.length - gi <= 3) while (tb.children.length > gi) { tb.lastElementChild.remove(); back++; }   // 見出しだけがページの最後に残らないように
      pg.querySelector('.cont').textContent = '次のページへつづく'; shimau(); atarashii(true); i -= back + 1;
    }
    shimau(); host.innerHTML = ''; return out;
  }
  function uchiwake(n, R, ps, kei) {
    var nb = num(n.nebiki) || 0, tk = n.tokki.split('\n').map(function (t) { return t.trim(); }).filter(Boolean);
    return kamiA(n) + atama('工事内訳書', n) + '<div class="bd"><div class="leadU"><div class="to">' + esc(n.mei) + '</div><div class="tot">御見積金額（消費税別）<b class="num">¥' + yen(kei) + '-</b></div></div>' +
      '<table class="t u"><tr><th style="width:34px">No.</th><th class="l">工事名</th><th class="l" style="width:150px">場所・区分</th><th style="width:46px">数量</th><th style="width:44px">単位</th><th style="width:120px">金額</th><th style="width:78px">明細</th></tr>' +
      R.groups.map(function (g, i) { var p = ps[i]; return '<tr><td class="c">' + (i + 1) + '</td><td>' + esc(g.name) + '</td><td>' + esc(g.sub) + '</td><td class="r">1</td><td class="c">式</td><td class="r num">' + yen(g.kei) + '</td><td class="c num">' + (p ? 'P.' + p[0] + (p[1] > p[0] ? '〜' + p[1] : '') : '') + '</td></tr>'; }).join('') +
      (nb ? '<tr><td></td><td>出精値引</td><td></td><td class="r">1</td><td class="c">式</td><td class="r num">▲' + yen(nb) + '</td><td></td></tr>' : '') +
      '<tr class="tot"><td></td><td class="lb2">合計</td><td></td><td></td><td></td><td class="r num">' + yen(kei) + '</td><td></td></tr></table>' +
      (tk.length ? '<div class="notes"><h3>特記事項</h3><ul>' + tk.map(function (t) { var em = /^[！!]/.test(t); return '<li' + (em ? ' class="em"' : '') + '>' + esc(t.replace(/^[！!]\s*/, '')) + '</li>'; }).join('') + '</ul></div>' : '') + '</div>' + ashi(n.pH ? 2 : 1) + '</div>';
  }
  // 見積書の区分け：「区分ごとに分ける」「系統ごとに分ける」を外すと、その分をまとめる（2026-12-17 ユーザー。初めは両方分ける＝前と同じ）
  function shoR(n) { return Mi.matome(G.R, n.wkb, n.wsys, G.M.jun); }
  function tsukuru() {
    var n = naka(), R = shoR(n), kei = R.kei - (num(n.nebiki) || 0), p = (n.pH ? 1 : 0) + (n.pU ? 1 : 0) + 1, m = [], ps = [];
    if (n.pM) R.groups.forEach(function (g, i) { var l = meisai(n, g, i + 1, p); ps.push([p, p + l.length - 1]); p += l.length; m = m.concat(l); });
    PG = (n.pH ? [hyoshi(n, kei)] : []).concat(n.pU ? [uchiwake(n, R, ps, kei)] : [], m); return { n: n, kei: kei };
  }

  function dasu() {
    if (G.tab !== 'sho' || !G.M) return; var R = H.keisan(), ms = [];
    form();
    if (!K && !window.NTSM_NET.off) kaisha();
    var ch = H.chui(); if (ch) ms.push(ch);
    if (G.kari) ; else if (!K && window.NTSM_NET.off) ms.push('見積書の会社の欄を読めていないので、見積書はまだ出せません。つながると自動で出ます。'); else if (G.err) ms.push('<span class="na">' + esc(G.err) + '</span>'); else if (!G.tk || !K) ms.push('読んでいます…');
    if (R && !R.groups.length) ms.push('まだ何もありません。「拾い」か「見積」で入れてください。');
    if (!R || !K || !R.groups.length) { $('hjMsg2').innerHTML = ms.map(function (m) { return '<div>' + m + '</div>'; }).join(''); $('hjPages').innerHTML = ''; $('hjTot2').innerHTML = ''; return; }
    if (R.nokori) ms.push('<span class="na">決まっていない行が ' + R.nokori + ' つあります。</span>その行の金額は合計に入っていません（「未定」と出ます）。 <button type="button" data-b="mitsu">見積にもどって決める</button>');
    var x = tsukuru(), sc = $('hjPages').scrollTop;
    $('hjMsg2').innerHTML = ms.map(function (m) { return '<div>' + m + '</div>'; }).join('');
    $('hjPages').innerHTML = PG.map(function (p) { return '<div class="pw">' + p + '</div>'; }).join(''); $('hjPages').scrollTop = sc;
    $('hjTot2').innerHTML = '<span>' + PG.length + 'ページ</span><span class="big">御見積金額（税別）<b>' + yen(x.kei) + '</b></span><span class="hjZm"><button type="button" data-b="zo" title="見積書を小さく（Ctrl＋ホイールでも）">－</button><span id="hjZv">' + Math.round(ZM[ZI] * 100) + '%</span><button type="button" data-b="zi" title="見積書を大きく（Ctrl＋ホイールでも）">＋</button></span><span class="hjSp"></span>' + [['wkb', '区分ごとに分ける'], ['wsys', '系統ごとに分ける']].map(function (w) { var on = x.n[w[0]]; return '<button type="button" data-b="' + w[0] + '"' + (on ? ' class="hjOn"' : '') + ' title="押すと、分ける／まとめるが切り替わります">' + (on ? '✓ ' : '') + w[1] + '</button>'; }).join('') + '<button type="button" data-b="xlsx">Excel で保存</button><button type="button" class="go" data-b="insatsu">印刷・PDFで保存</button>';
  }
  // 見積書の大きさ：下の帯の －・＋（Ctrl＋ホイールも、見積書の上では見積書だけを大きく・小さくする）。大きさは次に開いたときも同じ
  var ZM = [.35, .45, .55, .72, .85, 1, 1.2, 1.5, 2], ZI = (function () { var n = Number(localStorage.getItem('hjZoom')); return n >= 0 && n < ZM.length && localStorage.getItem('hjZoom') !== null ? n : matchMedia('(max-width: 900px)').matches ? 1 : 3; })();
  function zoom(d) { var n = Math.max(0, Math.min(ZM.length - 1, ZI + d)); if (d && n === ZI) return UI.toast(d > 0 ? 'これ以上は大きくできません' : 'これ以上は小さくできません'); ZI = n; if (d) localStorage.setItem('hjZoom', ZI); $('hjPages').style.setProperty('--hjZ', ZM[ZI]); var t = $('hjZv'); if (t) t.textContent = Math.round(ZM[ZI] * 100) + '%'; }
  function namae() { var n = naka(); return ('見積書_' + n.no + '_' + n.mei).replace(/[\\\/:*?"<>|]/g, '_'); }
  function insatsu() {
    var go = function () {
      var t = document.title; document.title = namae(); style.textContent = '@page{size:A4 portrait;margin:0}'; document.body.classList.add('hj-print');   // 題名がPDFのファイル名になる
      var end = function () { window.removeEventListener('afterprint', end); document.title = t; style.textContent = ''; document.body.classList.remove('hj-print'); };
      window.addEventListener('afterprint', end); window.print();
    };
    if (G.R.nokori) { UI.modal('<p>決まっていない行が <b>' + G.R.nokori + '</b> つあります。その行は「未定」と出て、合計にも入りません。<br>このまま印刷しますか？</p>', function () { setTimeout(go, 50); }, 'このまま印刷'); return; }
    go();
  }
  // Excel：見積書と同じ並びの値だけ（表紙・工事内訳・工事ごとの内訳）
  function excel() {
    var n = naka(), R = shoR(n), kei = R.kei - (num(n.nebiki) || 0), wb = XLSX.utils.book_new(), na = {};
    var ire = function (aoa, w, t) { var s = XLSX.utils.aoa_to_sheet(aoa); s['!cols'] = w.map(function (x) { return { wch: x }; }); t = t.replace(/[\\\/?*\[\]:]/g, '_').slice(0, 28); if (na[t]) t += '_' + (++na[t]); else na[t] = 1; XLSX.utils.book_append_sheet(wb, s, t); };
    ire([['御見積書'], [], ['宛先', n.to], ['見積番号', n.no], ['見積日', hiJ(n.hi)], ['御見積金額（税別）', kei], ['物件名', n.mei], ['工事場所', n.basho], ['工期', n.kouki], ['見積有効期限', hiJ(n.kigen)], ['御支払条件', n.harai], ['備考', n.biko], [], [K.name]].concat(ST.gyo(K).map(function (t) { return [t]; }), [['担当 ' + n.tanto]]), [20, 60], '表紙');
    var nb = num(n.nebiki) || 0; ire([['No.', '工事名', '場所・区分', '数量', '単位', '金額']].concat(R.groups.map(function (g, i) { return [i + 1, g.name, g.sub, 1, '式', g.kei]; }), nb ? [['', '出精値引', '', 1, '式', -nb]] : [], [['', '合計', '', '', '', kei]], n.tokki.trim() ? [[], ['', '特記事項']].concat(n.tokki.trim().split('\n').map(function (t) { return ['', t.replace(/^[！!]/, '')]; })) : []), [5, 36, 24, 6, 6, 14], '工事内訳');
    R.groups.forEach(function (g, i) {
      var a = [['No.', '品名', '規格', '数量', '単位', '単価', '金額']], no = 0;
      g.secs.forEach(function (s) {
        var kin = function (x, v) { return x.moji || (x.status !== 'ok' ? '未定' : x.shi ? Mi.SHI : v == null ? '' : v); };
        if (s.name === '経費') { s.rows.forEach(function (x) { if (!x.off) a.push([++no, x.name, x.spec, x.qty, x.unit, dai(x) ? x.sei : '', kin(x, x.kin)]); }); return; }
        a.push([++no, s.name]); s.rows.forEach(function (x) { var t = tk(x), ts = x.jido && x.jido.how === 'tsugi'; a.push(['', ts ? '' : (x.fz ? '　' : '') + x.name, ts ? x.name : x.spec, x.qty, x.unit, t[0] == null ? '' : t[0], kin(x, t[1])]); if (x.kino) a.push(['', '', x.kino]); });   // 同上継手類・同上取付費は規格の列、付帯品は1文字下げる（見積書と同じ）
        var dj = doujou(s); if (dj) a.push(['', '', '同上取付費', 1, '式', '', dj]); a.push(['', '', '小計', '', '', '', s.kei]);
      });
      a.push(['', '合計', '', '', '', '', g.kei]); ire(a, [5, 34, 20, 8, 6, 12, 14], (i + 1) + '_' + g.name + (g.sub ? '_' + g.sub : ''));
    });
    UI.saveBlob(new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), namae() + '.xlsx', 'Excel（見積書）', { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] });
  }
  box.addEventListener('click', function (e) { var b = e.target.closest('[data-b]'); if (!b) return; b = b.getAttribute('data-b'); if (b === 'mitsu') { G.filter = 'all'; H.tab('mitsu'); } if (b === 'insatsu') H.netKiku(insatsu); if (b === 'xlsx') H.netKiku(excel); if (b === 'settei') ST.hiraku(); if (b === 'zi' || b === 'zo') zoom(b === 'zi' ? 1 : -1);
    if (b === 'wkb' || b === 'wsys') { var on = naka()[b]; H.naosu(function (M) { M.sho = Object.assign({}, M.sho); M.sho[b] = !on; }); UI.toast((b === 'wkb' ? '区分' : '系統') + (on ? 'をまとめました' : 'ごとに分けました') + '（見積書だけ。もう一度押すと戻ります）'); }
  });
  zoom(0); $('hjPages').addEventListener('wheel', function (e) { if (!e.ctrlKey) return; e.preventDefault(); zoom(e.deltaY < 0 ? 1 : -1); }, { passive: false });
  $('hjForm').addEventListener('change', function (e) {
    var t = e.target, k = t.getAttribute('data-s'); if (!k || (t.type === 'date' && t.validity.badInput)) return; var v = t.type === 'checkbox' ? t.checked : t.value; if (k === 'nebiki' && v !== '' && num(v) == null) { UI.toast('値引きは数字で入れてください', true); return; }
    if (k === 'kigen') {   // 見積有効期限は物件情報に入れる（物件情報と見積書のどちらで直しても同じ。2026-12-17 フィードバック「物件情報にも記入できるようにし、見積書内でも相互編集」）
      S.proj.info = Object.assign({}, S.proj.info || {}, { kigen: String(v).trim() }); if (UI.changed) UI.changed();
      H.ato(function () { H.naosu(function (M) { M.sho = Object.assign({}, M.sho); delete M.sho.kigen; if (M.sho.hi == null) M.sho.hi = kyo(); }); }); return;
    }
    H.ato(function () { H.naosu(function (M) { M.sho = Object.assign({}, M.sho); M.sho[k] = v; if (M.sho.hi == null) M.sho.hi = kyo(); }); });   // 見積日は、最初に見積書を直した日で止める
  });
  // 会社の設定の見本：今の見積の表紙に、直している会社の欄を重ねる（物件が無いときは見本の字）
  function hyoshiMihon(Kd, o) {
    var n, kei = 0; try { n = naka(); if (G.R) { var R = shoR(n); kei = R.kei - (num(n.nebiki) || 0); } } catch (e) { n = null; }
    if (!n || !n.to) n = Object.assign({}, n || {}, { to: '株式会社○○　御中', mei: (n && n.mei) || '○○ダクト工事', no: (n && n.no) || '00-00-00-000', hi: (n && n.hi) || kyo(), biko: (n && n.biko) || '' });
    n = Object.assign({}, n, { shiki: '' });   // 設定の見本は、いつも会社の設定の書式で
    return hyoshi(n, kei, Kd, Object.assign({ osu: { kaku: true, 0: true, 1: true, 2: true } }, o));
  }
  // 会社の設定の見本の2枚目・3枚目（書式と色を見るための見本の中身）
  function nakaMihon(Kd) {
    var g = function (sec, l) { return { name: sec, kei: l.reduce(function (a, x) { return a + x.kSei + x.kTori; }, 0), rows: l }; }, r = function (nm, sp, q, u, s, t) { return { name: nm, spec: sp, qty: q, unit: u, sei: s, kSei: q * s, tori: t, kTori: q * t, status: 'ok' }; };
    var secs = [g('角ダクト工事', [r('亜鉛鉄板ダクト', '0.5t', 80, '㎡', 1000, 1000), r('亜鉛鉄板ダクト', '0.6t', 120, '㎡', 1100, 1000)]), g('ダンパー工事', [r('ダンパー ＶＤ', '400×300', 6, '個', 0, 1000), r('ダンパー ＦＤ', '500×350', 4, '個', 0, 1000)])];
    var gr = { name: '見本の工事', sub: '1F', secs: secs, kei: secs[0].kei + secs[1].kei }, n = { mei: '○○ダクト工事', no: '00-00-00-000', hi: kyo(), nebiki: '', tokki: '見本の特記事項です。', shiki: '', pH: true }, moto = K;
    K = Kd; try { return [uchiwake(n, { groups: [gr] }, [[3, 3]], gr.kei), meisai(n, gr, 1, 3)[0]]; } finally { K = moto; }
  }
  window.HAJIITE_SHO = { hyoshiMihon: hyoshiMihon, nakaMihon: nakaMihon, kaishaKawatta: function (d) { K = d; fKey = null; dasu(); }, dasu: dasu, pages: function () { return PG; }, naka: naka, print: function (on) { style.textContent = on ? '@page{size:A4 portrait;margin:0}' : ''; document.body.classList.toggle('hj-print', !!on); } };
})();

;(window.HJ_HAN = window.HJ_HAN || {})['sho.js'] = 'hk20261228-02t12281241';
