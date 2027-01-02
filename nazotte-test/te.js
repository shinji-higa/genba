/* なぞって君：画面の切り替え（拾い・手入力・集計）と「手入力」の画面（2026-12-23 ユーザー「なぞって君も同じ見た目にして。なぞって君も拾い・手入力・集計まで使えるようにね」）
   手入力＝はじいて君の「手拾い入力」の画面から、単価表・型番・掛率の所を抜いた物（ユーザー決定「はじいて君の画面から単価を抜く」）。
   打ち込んだ物は拾いファイルの proj.te に入る（保存・開く・戻す は拾いと一緒）。集計（shukei.js）に足す。はじいて君では使わない（ユーザー決定）。
   はじいて君には入れない（はじいて君の公開.js が外す。はじいて君は gamen.js が自分の切り替えと手拾い入力を作る） */
(function () {
  'use strict';
  var S = window.__hiroi, C = window.HiroiCalc, UI = window.NTSM_UI, NS = window.NtShukei, $ = function (i) { return document.getElementById(i); };
  if (!S || !C || !UI || !NS || $('hjNav')) return;
  var esc = UI.esc, G = { tab: 'hiroi', kd: 'rect', ed: null, sel: {}, nw: null };
  function num(v) { if (v == null || String(v).trim() === '') return null; var n = Number(String(v).normalize('NFKC').replace(/[,\s]/g, '')); return isFinite(n) ? n : null; }
  function kazu(v) { v = Number(v) || 0; return Math.round(v * 100) / 100 + ''; }
  function teL() { if (!Array.isArray(S.proj.te)) S.proj.te = []; return S.proj.te; }
  document.body.classList.add('ntApp');

  // ---------------- 切り替え（左の帯に入る。ui.js が #hjNav を帯へ動かす） ----------------
  var nav = document.createElement('div'); nav.id = 'hjNav';
  nav.innerHTML = [['hiroi', '拾い'], ['te', '手入力'], ['sum', '集計']].map(function (x) { return '<button type="button" data-t="' + x[0] + '">' + x[1] + '</button>'; }).join('');
  ($('topMid') || document.body).appendChild(nav); nav.onclick = function (e) { var b = e.target.closest('[data-t]'); if (b) tab(b.getAttribute('data-t')); };
  var mainH = document.querySelector('main'), te = document.createElement('section'); te.id = 'hjTe'; te.hidden = true; mainH.after(te);
  var sm = document.createElement('section'); sm.id = 'hjSum'; sm.hidden = true; te.after(sm);
  NS.teZen = teL; NS.na = '手入力'; NS.dake = '手入力だけ'; NS.gamen(sm);
  function tab(t) {
    G.tab = t; mainH.style.display = t === 'hiroi' ? '' : 'none'; te.hidden = t !== 'te'; sm.hidden = t !== 'sum'; if ($('sumPane')) $('sumPane').hidden = t !== 'sum';
    document.body.classList.toggle('hj-on', t !== 'hiroi'); document.body.setAttribute('data-hj-tab', t);
    Array.prototype.forEach.call(nav.children, function (b) { b.classList.toggle('on', b.getAttribute('data-t') === t); });
    if (t === 'hiroi') window.dispatchEvent(new Event('resize')); else if (t === 'sum') NS.dasu(); else { KB = null; ent(); byoga(); saisho(); }
  }
  // 拾いのキー（Delete・U・D など）は、手入力・集計では動かさない。Ctrl+S（保存）は通す。Ctrl+Z・Ctrl+Y は手入力の物も戻す
  document.addEventListener('keydown', function (e) {
    if (G.tab === 'hiroi') return;
    var inp = /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName), md = $('modal') && !$('modal').hidden;
    if (e.ctrlKey && /^s$/i.test(e.key)) { if (inp) document.activeElement.blur(); return; }
    e.stopPropagation();
    if (e.ctrlKey && /^[zy]$/i.test(e.key) && !inp && !md) { e.preventDefault(); if (/^z$/i.test(e.key)) UI.undo(); else UI.redo(); G.ed = null; ent(); byoga(); }
  });
  var kt = 0; window.NT_KAWATTA = function () { if (G.tab === 'hiroi') return; clearTimeout(kt); kt = setTimeout(function () { if (G.tab === 'te') byoga(); else if (G.tab === 'sum') NS.dasu(); }, 60); };   // 物件を開いた・戻したなど（app.js の renderLists から）

  // ---------------- 手入力の画面 ----------------
  te.innerHTML = '<div class="hjTeIn"><div class="hjTeHd"><h2>手入力</h2><p>図面に無い物や、なぞらずに数える物を、ここで打ち込みます。打ち込んだ物は「集計」に入ります（拾いファイルに一緒に保存）。</p></div><div id="hjEnt"></div><h3>手で足した物 <span id="hjTeN"></span> <small class="hjTeH">行を押すと、上の欄で直せます</small></h3><div id="hjTeList"></div></div>';
  var KD = [['rect', '角ダクト'], ['round', '丸ダクト'], ['flex', 'フレキ'], ['damper', 'ダンパー'], ['kigu', '器具'], ['dother', 'ダクトのその他'], ['kiki', '機器'], ['haikan', '配管'], ['hoon', '保温'], ['other', 'その他'], ['free', '品名を打つ']];
  var DUCT = ['rect', 'round', 'flex', 'damper', 'kigu', 'dother'], HOKA = ['kiki', 'haikan', 'hoon', 'other', 'free'];   // カテゴリ「ダクト」の種類と、種類が1つだけのカテゴリ
  // 先にカテゴリ（ダクト・機器…）を選ぶ。選ぶまで種類と欄は出さず、選んだらほかのカテゴリを押すまで、そのカテゴリの種類を出し続ける（2027-01-02 ユーザー「カテゴリ押してからでるほうがいい」「カテゴリ選んだらそのカテゴリのモードになって種類が出続ける」）
  var YASUMI = { haikan: 1, hoon: 1, other: 1 }, ductKd = 'rect';   // YASUMI：今は押せない（同じ日のユーザー「配管・保温・その他は今はグレーアウト」）。前に足した物は、一覧の行を押せば直せる
  function catOn() { return !!(G.catAke || (G.ed != null)); }
  function catRan() {   // カテゴリの帯と、ダクトの種類
    if (!(G.ed != null) && YASUMI[G.kd]) { G.kd = 'rect'; G.catAke = false; }
    var on = catOn(), duct = DUCT.indexOf(G.kd) >= 0, mei = function (id) { return KD.find(function (x) { return x[0] === id; })[1]; }; if (on && duct) ductKd = G.kd;
    return '<div class="kc"><button type="button" data-kc="duct"' + (on && duct ? ' class="on"' : '') + '>ダクト</button>' + HOKA.map(function (id) { return '<button type="button" data-kd="' + id + '"' + (on && G.kd === id ? ' class="on"' : '') + (YASUMI[id] ? ' disabled title="今は使えません"' : '') + '>' + mei(id) + '</button>'; }).join('') + '</div>' +
      (on && duct ? '<div class="kd">' + DUCT.map(function (id) { return '<button type="button" data-kd="' + id + '"' + (G.kd === id ? ' class="on"' : '') + '>' + mei(id) + '</button>'; }).join('') + '</div>' : '') + (on ? '' : '<p class="hint kcH">上のカテゴリを押すと、種類と入れる欄が出ます</p>');
  }
  var ZAI = ['亜鉛鉄板', 'ガルバリウム鋼板', 'ステンレス鋼板'], FX = ['アルミ二重フレキ', '保温フレキ'].concat(C.FLEX || []);
  var E = { rect: {}, round: { kj: '直管' }, flex: {}, damper: {}, kigu: {}, dother: {}, kiki: {}, haikan: {}, hoon: {}, other: {}, free: { qty: '1', unit: '式' } }, KB = null;
  var HT = { rect: 'rect', round: 'round', damper: 'damper', kigu: 'kigu', dother: 'dother', kiki: 'kiki', haikan: 'haikan', hoon: 'hoon', other: 'other' };
  function specs(k) { return (S.proj.master && S.proj.master.specs && S.proj.master.specs[k]) || C.SPECS[k]; }
  function sname(n) { return String(n).replace(/（(要領書|消防予).*?）/, ''); }
  function hinL(tab) { var m = S.proj && S.proj.master; return ((m && m.hin) || []).filter(function (h) { return C.hinCat(h) === tab; }); }
  function hinOf(v) { if (!/^h:/.test(String(v || ''))) return null; var id = String(v).slice(2); return ((S.proj.master && S.proj.master.hin) || []).find(function (h) { return h.id === id; }) || null; }
  function RI(lb, k, w, o) {   // 入れる欄
    o = o || {}; var v = E[G.kd][k];
    return '<label>' + lb + '<input data-e="' + k + '" style="width:' + w + 'px" value="' + esc(v == null ? '' : v) + '"' + (o.text ? '' : ' inputmode="decimal"') + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.hd ? ' data-hd="1"' : '') + '></label>';
  }
  function RS(lb, k, l, re) {   // 選ぶ欄。種類（kj）の欄には、その種類の登録の品目と「＋ 品目を足す…」も出す（拾いの登録と同じ物）
    var d = E[G.kd], ht = k === 'kj' && HT[G.kd], g = ht ? hinL(ht).map(function (h) { return ['h:' + h.id, h.name]; }) : [], all = l.concat(g);
    if (d[k] == null || !all.some(function (x) { return String(x[0]) === String(d[k]); })) d[k] = all.length ? String(all[0][0]) : '';
    var op = function (x) { return '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(d[k]) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; };
    return '<label>' + lb + '<select data-e="' + k + '"' + (re ? ' data-re="1"' : '') + '>' + l.map(op).join('') + (ht ? (l.length ? '<optgroup label="登録の品目（拾いと同じ）">' : '') + g.map(op).join('') + '<option value="\u0001hin">＋ 品目を足す…</option>' + (l.length ? '</optgroup>' : '') : '') + '</select></label>';
  }
  function kjMoto() {   // 種類の欄の、登録の品目より前に出す物
    if (G.kd === 'rect') return [['', '角ダクト']];
    if (G.kd === 'round') return [['直管', '直管']];
    return hinL(HT[G.kd]).length ? [] : [['', '（登録の品目がありません）']];
  }
  function hinKazu(hm) { return hm.calc === 'count' ? (hm.unit === '台' ? '台数' : '個数') : '数量（' + (hm.unit || '') + '）'; }
  function hinRan(hm) {   // 登録の品目のサイズ（拾いと同じ入れ方）と数
    var l = C.dims({ sizeType: hm.sizeType }), h = '', o = function (i) { return i ? {} : { hd: 1 }; };
    if (l.length) l.forEach(function (p, i) { h += RI(p[1] + (p[2] ? '（無くても）' : ''), 'z' + p[0], 64, o(i)); });
    else if (hm.sizeType !== 'none') h += RI(hm.sizeType === 'NO' ? '番手 #' : 'サイズ', 'zsz', 110, { text: 1, hd: 1 });
    if (/^(BL|CL)$/.test(hm.sizeType)) h += RI(hm.sizeType === 'CL' ? '本数' : '型', 'zsz', 70, { text: 1 });
    return h + RI(hinKazu(hm), 'n', 66, h ? {} : { hd: 1 });
  }
  function hinTasu(tab) {   // 「＋ 品目を足す…」：拾いの「＋ 足す」と同じ。この物件の登録に入る（拾いにも出る）
    var t = C.tabById(tab), op = function (o, sel, no) { return Object.keys(o).filter(function (k) { return !(no && no[k]); }).map(function (k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + esc(o[k]) + '</option>'; }).join(''); };
    UI.modal('<p><b>品目を足す</b>（この物件の登録に入ります。拾いにも出ます）</p>' +
      '<p><label>カテゴリ／種類 <select id="hjNhCat">' + KD.filter(function (k) { return HT[k[0]] && !YASUMI[k[0]]; }).map(function (k) { return '<option value="' + k[0] + '"' + (HT[k[0]] === tab ? ' selected' : '') + '>' + (C.tabById(HT[k[0]]).g === 'duct' ? 'ダクト／' + k[1].replace('ダクトの', '') : k[1]) + '</option>'; }).join('') + '</select></label></p>' +
      '<p><label>品目 <input id="hjNhName" type="text" style="width:240px"></label></p>' +
      '<p><label>サイズの入れ方 <select id="hjNhST">' + op(C.SIZE_TYPES, 'text', { FG: 1, WHLD: 1 }) + '</select></label></p>' +
      '<p><label>数え方 <select id="hjNhC">' + op(C.CALCS, 'count') + '</select></label></p>' +
      '<p><label>単位 <input id="hjNhU" type="text" value="' + (tab === 'kiki' ? '台' : '個') + '" style="width:70px"></label></p>' +
      '<p class="hint">次の物件でも使うときは、拾いの「登録」の「ひな形に保存」を押してください。</p>', function () {
      var kd = $('hjNhCat').value; tab = HT[kd]; t = C.tabById(tab); var name = $('hjNhName').value.trim(), unit = $('hjNhU').value.trim();
      if (!name) { UI.toast('品目の名前を入れてください', true); return false; }
      if (hinL(tab).some(function (x) { return x.name === name; })) { UI.toast('「' + name + '」はもうあります', true); return false; }
      var h = { id: 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), cat: tab, name: name, sizeType: $('hjNhST').value, calc: $('hjNhC').value, unit: unit || '個', sizes: '' };
      var e = C.checkHin(h); if (e) { UI.toast(e, true); return false; }
      S.proj.master.hin.push(h); UI.changed(); if (UI.renderForm) UI.renderForm();
      G.kd = kd; E[G.kd].kj = 'h:' + h.id; E[G.kd].n = ''; ent(); saisho(); UI.toast('「' + name + '」を足しました（' + $('hjNhCat').selectedOptions[0].textContent + '）');
    }, '足す');
    setTimeout(function () { var c = $('hjNhC'), n = $('hjNhName'); if (n) n.focus(); if (c) c.onchange = function () { var u = $('hjNhU'); if (c.value === 'length' && /^(個|台|㎡)$/.test(u.value)) u.value = 'm'; if (/^(area|num)$/.test(c.value) && /^(個|台|m)$/.test(u.value)) u.value = '㎡'; if (c.value === 'count' && /^(m|㎡)$/.test(u.value)) u.value = tab === 'kiki' ? '台' : '個'; }; }, 0);
  }
  function pr(l) { return l.map(function (x) { return [x, x]; }); }
  function ent() {   // 打ち込み欄
    if (!KB) KB = [S.proj.sel.kouji || '', S.proj.sel.kubun || '', S.proj.sel.system || ''];
    var d = E[G.kd], h = '', hd = { hd: 1 }, hm = HT[G.kd] ? hinOf(d.kj) : null;
    if (G.kd !== 'rect' && G.kd !== 'round' && HT[G.kd] && !hm) { var f0 = hinL(HT[G.kd])[0]; if (f0 && !/^h:/.test(String(d.kj || ''))) { d.kj = 'h:' + f0.id; hm = f0; } }
    if (hm && hm.calc === 'count' && (d.n == null || d.n === '')) d.n = '1';   // 台数・個数は 1 から（はじいて君と同じ）
    var mei = G.kd === 'round' ? '形' : /^(dother|haikan|hoon|other)$/.test(G.kd) ? '品目' : '種類';
    if (hm) h = RS(mei, 'kj', kjMoto(), true) + hinRan(hm);
    else if (G.kd === 'rect') h = RS('種類', 'kj', kjMoto(), true) + RS('材質', 'zai', pr(ZAI)) + RS('仕様', 'spec', specs('rect').map(function (s) { return [s.id, sname(s.name)]; })) + RI('幅', 'W', 66, hd) + RI('高さ', 'H', 66) + RI('長さ m', 'L', 66) + RI('板厚', 't', 62, { ph: '自動' });
    else if (G.kd === 'round') h = RS('形', 'kj', kjMoto(), true) + RS('材質', 'zai', pr(ZAI)) + RS('仕様', 'spec', specs('round').map(function (s) { return [s.id, sname(s.name)]; })) + RI('径 φ', 'D', 70, hd) + RI('長さ m', 'L', 66);
    else if (G.kd === 'flex') h = RS('種類', 'kj', pr(FX)) + RI('径 φ', 'D', 70, hd) + RI('長さ m', 'L', 66);
    else if (G.kd === 'free') h = RI('品名', 'name', 210, { text: 1, hd: 1 }) + RI('規格', 'spec', 130, { text: 1 }) + RI('数量', 'qty', 60) + RI('単位', 'unit', 50, { text: 1 });
    else h = RS(mei, 'kj', kjMoto(), true);
    var dl = [S.proj.master.kouji || [], S.proj.kubunList || [], S.proj.keitouList || []];
    $('hjEnt').innerHTML = '<div class="hjKbR">' +
      ['工事区分', '区分', '系統'].map(function (n, i) { var l = dl[i].slice(); if (KB[i] && l.indexOf(KB[i]) < 0) l.unshift(KB[i]); return '<label class="hjKbL">' + n + '<select data-kb="' + i + '"><option value="">（なし）</option>' + l.map(function (v) { return '<option value="' + esc(v) + '"' + (v === KB[i] ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join('') + '<option value="\u0001add">＋ ' + n + 'を足す…</option></select></label>'; }).join('') +
      '</div>' + catRan() +
      (G.ed ? '<div class="hjTeEd"><b>手で足した物を直しています</b><button type="button" data-a="edYame">直すのをやめる</button></div>' : '') +
      (catOn() ? '<div class="fl">' + h + '<button type="button" class="go" data-kd="tasu">' + (G.ed ? '直す' : '足す') + '（Enter）</button><span class="pv" id="hjPv"></span></div>' : '');
    pv();
  }
  function saisho() { var i = $('hjEnt') && $('hjEnt').querySelector('[data-hd]'); if (i) { i.focus(); i.select(); } }
  // 打ち込んだ物 → 手で足した物1つ。足りない所があれば err
  function yomiE() {
    var d = E[G.kd], n = function (k) { return num(d[k]); }, x = { kubun: KB.map(function (v) { return String(v || '').trim(); }) }, sp;
    var iru = function (l) { for (var i = 0; i < l.length; i++) if (!(n(l[i][0]) > 0)) return l[i][1] + 'を入れてください'; return ''; };
    var hm = HT[G.kd] ? hinOf(d.kj) : null;
    if (hm) {   // 登録の品目：拾いの品目と同じ形（kind hin）
      var it = { kind: 'hin', sizeType: hm.sizeType }, dl = C.dims(it);
      for (var di = 0; di < dl.length; di++) { var dv = n('z' + dl[di][0]); if (dv > 0) it[dl[di][0]] = dv; else if (!dl[di][2]) { x.err = dl[di][1] + 'を入れてください'; return x; } }
      if ((x.err = iru([['n', hinKazu(hm).replace(/（.*$/, '')]]))) return x;
      var zs = String(d.zsz || '').trim(), sz = !dl.length ? (hm.sizeType === 'NO' && zs ? '#' + zs : zs) : /^(BL|CL)$/.test(hm.sizeType) ? C.sizeText(Object.assign(it, { no: zs })) : C.sizeText(it);
      x.g = { kind: 'hin', tab: C.hinCat(hm), hinId: hm.id, name: hm.name, sizeType: hm.sizeType, calc: hm.calc, size: sz, W: it.W || 0, H: it.H || 0, D: it.D || 0, unit: hm.unit || '個', qty: n('n') }; x.memo = sz;
    } else if (G.kd === 'rect') {
      if ((x.err = iru([['W', '幅'], ['H', '高さ'], ['L', '長さ']]))) return x; sp = specs('rect').find(function (s) { return s.id === d.spec; });
      x.g = { kind: 'rect', spec: sp.name, material: d.zai, thick: n('t') || C.thicknessFor(sp, Math.max(n('W'), n('H'))), unit: '㎡', qty: C.round2(C.rectAreaM2(n('W'), n('H'), C.round1(n('L')))) }; x.memo = n('W') + '×' + n('H') + '　' + C.round1(n('L')) + 'm';
    } else if (G.kd === 'round') {
      if ((x.err = iru([['D', '径'], ['L', '長さ']]))) return x; sp = specs('round').find(function (s) { return s.id === d.spec; });
      x.g = { kind: 'round', spec: sp.name, material: d.zai, thick: C.thicknessFor(sp, n('D')), D: n('D'), unit: 'm', qty: C.round1(n('L')) }; x.memo = n('D') + 'φ　' + C.round1(n('L')) + 'm';
    } else if (G.kd === 'flex') {
      if ((x.err = iru([['D', '径'], ['L', '長さ']]))) return x; var fk = d.kj || FX[0];
      x.g = { kind: 'flex', D: n('D'), insul: fk === '保温フレキ', unit: 'm', qty: C.round1(n('L')) }; if (FX.indexOf(fk) > 1) x.g.fk = fk; x.memo = n('D') + 'φ　' + C.round1(n('L')) + 'm';
    } else if (G.kd === 'free') {
      if (!String(d.name || '').trim()) { x.err = '品名を入れてください'; return x; } if ((x.err = iru([['qty', '数量']]))) return x;
      x.free = { name: String(d.name).trim(), spec: String(d.spec || '').trim(), qty: n('qty'), unit: String(d.unit || '式').trim() };
    } else { x.err = '品目を選んでください（無ければ「＋ 品目を足す…」）'; }
    return x;
  }
  function pv() {
    var p = $('hjPv'); if (!p) return; var x = yomiE(); if (x.err) { p.innerHTML = '<span class="hint">' + esc(x.err) + '</span>'; return; }
    var g = x.g; p.innerHTML = !g ? '' : g.kind === 'rect' ? (g.thick == null ? '板厚が表の外' : g.thick + 't') + '　<b>' + kazu(g.qty) + '㎡</b>' : '<b>' + kazu(g.qty) + (g.unit || '') + '</b>';
  }
  function tasu() { if (!catOn()) return;
    var x = yomiE(); if (x.err) { UI.toast(x.err, true); return; }
    var l = teL(), ed = G.ed != null && l.find(function (o) { return o.id === G.ed; }), id = ed ? ed.id : l.reduce(function (m, t) { return Math.max(m, t.id); }, 0) + 1;
    var t = { id: id, kubun: x.kubun, memo: x.memo || '', nyu: { kd: G.kd, d: JSON.parse(JSON.stringify(E[G.kd])) } }; if (x.free) t.free = x.free; else t.g = x.g;
    UI.snap();
    [S.proj.master.kouji, S.proj.kubunList, S.proj.keitouList].forEach(function (li, i) { var v = x.kubun[i]; if (v && li.indexOf(v) < 0) { li.push(v); UI.renderSelBar(); } });   // 新しい名前は拾いの一覧にも入れる
    if (ed) l[l.indexOf(ed)] = t; else l.push(t);
    UI.changed(); G.nw = id;
    if (ed) { G.ed = null; UI.toast('直しました（Ctrl+Z で戻せます）'); ent(); }
    else { var d = E[G.kd]; (G.kd === 'free' ? ['name', 'spec'] : ['W', 'H', 'L', 'D', 'n', 't', 'zW', 'zH', 'zL', 'zD', 'zD2', 'zD3', 'zF', 'zR', 'zkaku', 'zsz']).forEach(function (k) { d[k] = ''; }); ent(); saisho(); }
    byoga(); var tr = $('hjTeList').querySelector('tr[data-t="' + id + '"]'); if (tr) tr.scrollIntoView({ block: 'nearest' });
  }
  function naosu(id) {   // 足した物を押す → 上の欄で直す
    var t = teL().find(function (o) { return o.id === id; }); if (!t || !t.nyu) return;
    G.ed = id; G.kd = t.nyu.kd; E[G.kd] = JSON.parse(JSON.stringify(t.nyu.d)); KB = (t.kubun || ['', '', '']).slice(); ent(); saisho(); byoga();
    $('hjEnt').scrollIntoView({ block: 'nearest' });
  }
  function nm(t) {   // 一覧の品名・サイズ
    var g = t.g; if (t.free) return [t.free.name, t.free.spec];
    if (!g) return ['', ''];
    if (g.kind === 'rect') return ['角ダクト ' + sname(g.spec) + ' ' + (g.material || '') + (g.thick != null ? ' ' + g.thick + 't' : ''), t.memo];
    if (g.kind === 'round') return ['丸ダクト 直管 ' + sname(g.spec) + ' ' + (g.material || ''), t.memo];
    if (g.kind === 'flex') return [g.fk || (g.insul ? '保温フレキ' : 'アルミ二重フレキ'), t.memo];
    return [g.name || '', g.size || ''];
  }
  function byoga() {   // 手で足した物の一覧（工事区分・区分・系統ごと）
    var l = teL(), by = {}, jun = [], n = l.length, ns = 0, h = '';
    Object.keys(G.sel).forEach(function (k) { if (!l.some(function (t) { return String(t.id) === k; })) delete G.sel[k]; }); ns = Object.keys(G.sel).length;
    l.forEach(function (t) { var k = JSON.stringify(t.kubun || ['', '', '']); if (!by[k]) { by[k] = []; jun.push(k); } by[k].push(t); });
    jun.forEach(function (k) {
      var kb = JSON.parse(k); h += '<tr class="gg"><td colspan="5">' + esc([kb[0] || '（工事区分なし）', kb[1], kb[2]].filter(Boolean).join('　')) + '</td></tr>';
      by[k].forEach(function (t) {
        var a = nm(t), q = t.free ? t.free.qty : t.g && t.g.qty, u = t.free ? t.free.unit : t.g && t.g.unit;
        h += '<tr class="i ed' + (G.sel[t.id] ? ' sel' : '') + (G.nw === t.id || G.ed === t.id ? ' new' : '') + '" data-t="' + t.id + '" title="押すと、上の欄で直せます"><td class="sk"><input type="checkbox" data-tsel="' + t.id + '"' + (G.sel[t.id] ? ' checked' : '') + '></td><td class="nm">' + esc(a[0]) + '</td><td>' + esc(a[1] || '') + '</td><td class="r">' + kazu(q) + '</td><td>' + esc(u || '') + '</td></tr>';
      });
    });
    $('hjTeN').textContent = n ? '（' + n + '行）' : '';
    $('hjTeList').innerHTML = n ? '<div class="hjTeSel"><button type="button" data-a="teSelFuku"' + (ns ? '' : ' disabled') + '>選んだ物を複製' + (ns ? '（' + ns + '）' : '') + '</button><button type="button" class="dng" data-a="teSelKesu"' + (ns ? '' : ' disabled') + '>選んだ物を消す' + (ns ? '（' + ns + '）' : '') + '</button>' + (ns ? '' : '<span class="hint">左のチェックで選ぶと、複製・消すができます</span>') + '</div>' +
      '<table class="hjT hjTeT"><thead><tr><th class="sk"><input type="checkbox" data-tselall="1"' + (ns && ns === n ? ' checked' : '') + '></th><th>品名</th><th>サイズ・規格</th><th class="r wq">数量</th><th class="wu">単位</th></tr></thead><tbody>' + h + '</tbody></table>' : '<p class="hint">まだ手で足した物はありません</p>';
  }
  te.addEventListener('click', function (e) {
    var ck = e.target.closest('#hjTeList td.sk, #hjTeList th.sk');
    if (ck) { var inp = ck.querySelector('input'), l = teL(); if (inp.hasAttribute('data-tselall')) { var all = l.every(function (t) { return G.sel[t.id]; }); G.sel = {}; if (!all) l.forEach(function (t) { G.sel[t.id] = true; }); } else { var sid = inp.getAttribute('data-tsel'); if (G.sel[sid]) delete G.sel[sid]; else G.sel[sid] = true; } byoga(); return; }
    var a = e.target.closest('[data-a]'), ids = Object.keys(G.sel).map(Number);
    if (a && a.getAttribute('data-a') === 'teSelKesu' && ids.length) { UI.snap(); S.proj.te = teL().filter(function (t) { return ids.indexOf(t.id) < 0; }); if (ids.indexOf(G.ed) >= 0) G.ed = null; G.sel = {}; UI.changed(); ent(); byoga(); UI.toast(ids.length + '件消しました（Ctrl+Z で戻せます）'); return; }
    if (a && a.getAttribute('data-a') === 'teSelFuku' && ids.length) {
      UI.snap(); var l2 = teL(), mx = l2.reduce(function (m, t) { return Math.max(m, t.id); }, 0), out = [];
      l2.forEach(function (t) { out.push(t); if (G.sel[t.id]) { var c = JSON.parse(JSON.stringify(t)); c.id = ++mx; out.push(c); G.nw = c.id; } });
      S.proj.te = out; G.sel = {}; UI.changed(); byoga(); UI.toast(ids.length + '件複製しました（Ctrl+Z で戻せます）'); return;
    }
    if (a && a.getAttribute('data-a') === 'edYame') { G.ed = null; ent(); byoga(); return; }
    var b = e.target.closest('#hjEnt [data-kd], #hjEnt [data-kc]'); if (b) { if (b.hasAttribute('data-kc') && b.classList.contains('on')) return; var k = b.getAttribute('data-kd') || ductKd; if (k === 'tasu') return tasu(); if (G.ed != null) G.ed = null; G.catAke = true; G.kd = k; ent(); saisho(); byoga(); return; }
    var tr = e.target.closest('#hjTeList tr.i[data-t]'); if (tr) naosu(Number(tr.getAttribute('data-t')));
  });
  te.addEventListener('keydown', function (e) { if (e.isComposing || e.keyCode === 229) return; if (e.key === 'Enter' && e.target.closest('#hjEnt') && e.target.tagName !== 'BUTTON') { e.preventDefault(); tasu(); } });
  te.addEventListener('input', function (e) {
    var t = e.target, k = t.getAttribute('data-e'), b = t.getAttribute('data-kb'); if (!t.closest('#hjEnt')) return;
    if (b != null) {
      if (t.value === '\u0001add') { var bi = Number(b); t.value = KB[bi] || ''; UI.addName(['kouji', 'kubun', 'system'][bi], ['工事区分', '区分', '系統'][bi], function (nn) { KB[bi] = nn; ent(); }); return; }
      KB[Number(b)] = t.value; return;
    }
    if (!k) return;
    if (k === 'kj' && t.value === '\u0001hin') { t.value = E[G.kd].kj || ''; hinTasu(HT[G.kd]); return; }
    E[G.kd][k] = t.value; if (t.hasAttribute('data-re')) { ent(); var s = $('hjEnt').querySelector('[data-e="' + k + '"]'); if (s) s.focus(); } else pv();
  });
  window.NT_TE = { tab: tab, G: G, byoga: byoga };
  tab('hiroi');
})();
