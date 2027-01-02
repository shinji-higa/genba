/* 集計に「手入力」の物を足す（なぞって君・はじいて君の両方で使う。2026-12-23 ユーザー「なぞって君も拾い・手入力・集計まで使えるようにね」）
   はじいて君の gamen.js にあった物をここに移した（はじいて君は 手拾い入力＝見積の M.tasu、なぞって君は 手入力＝拾いファイルの proj.te）。
   使う側が決める物：NtShukei.teZen（手の物の一覧を返す）・na（「手入力」の呼び名）・dake（「手入力だけ」のボタンの字）・moji（単価表の名前を見せる字に。はじいて君だけ）
   app.js の集計（sumParts・Excel・PDF）は、この部品があればそれを通す。手の物の形：{ id, kubun:[工事区分,区分,系統], g:{ kind:rect|round|flex|hin|…, … } か free:{ name, spec, qty, unit }, nyu:{ kd, d:打ち込んだ欄 } } */
(function (root) {
  'use strict';
  var C = root.HiroiCalc, $ = function (i) { return document.getElementById(i); };
  var N = root.NtShukei = { mode: 'both', teZen: null, na: '手入力', dake: '手入力だけ', moji: function (v) { return String(v == null ? '' : v); } };
  var S = { get proj() { return root.__hiroi && root.__hiroi.proj; } };
  function num(v) { if (v == null || String(v).trim() === '') return null; var n = Number(String(v).normalize('NFKC').replace(/[,\s]/g, '')); return isFinite(n) ? n : null; }
  var TE_CAT = { rect: 'rect', round: 'round', flex: 'flex', hako: 'rect', damper: 'damper', hood: 'kigu', kigu: 'kigu', dother: 'dother', kiki: 'kiki', haikan: 'haikan', hoon: 'hoon', other: 'other', hyo: 'other', free: 'other' };
  function sumKara() { return { rect: [], round: [], flex: [], hin: [], totalArea: 0, warn: [] }; }
  function teNamae(n) {   // 拾いの登録に同じ名前（全角・半角のちがいだけ）の品目があれば、その名前にする（拾いと同じ行に足すため。手拾いのダンパーは「ダンパー ＶＤ」）
    var k = function (v) { return String(v || '').normalize('NFKC').replace(/\s+/g, ' ').trim(); }, kn = k(n), m = S.proj && S.proj.master, h = ((m && m.hin) || []).find(function (x) { return k(x.name) === kn; });
    return h ? h.name : String(n || '');
  }
  function teHin(cat, name, size, unit, qty, calc, x) { return Object.assign({ tk: '', material: '', spec: '', thick: null, cat: cat, name: teNamae(name), size: size || '', unit: unit || '個', calc: calc || 'count', qty: Number(qty) || 0 }, x || {}); }
  function teSumRows(t) {   // 手拾いの1つ → 集計の行（rect・round・flex・hin のどれか）
    var o = [], kd = t.nyu && t.nyu.kd, d = (t.nyu && t.nyu.d) || {}, g = t.g, cat = TE_CAT[kd] || null;
    if (t.free) { o.push(['hin', teHin('other', t.free.name, t.free.spec, t.free.unit || '式', t.free.qty)]); return o; }
    if (!g) return o;
    var q = Number(g.qty) || 0, mo = function (v) { return N.moji(String(v == null ? '' : v).replace(/_/g, ' ')); }, sj = function (l) { return (l || []).filter(function (v) { return v !== '' && v != null; }).join('×'); };
    if (g.kind === 'rect' && !g.tan) o.push(['rect', { tk: '', spec: g.spec || '', material: g.material || '', thick: g.thick == null ? null : g.thick, len: num(d.L) || 0, area: q }]);
    else if (g.kind === 'round') o.push(['round', { tk: '', material: g.material || '', D: Number(g.D) || 0, thick: g.thick == null ? null : g.thick, len: q }]);
    else if (g.kind === 'flex') o.push(['flex', { tk: '', D: Number(g.D) || 0, insul: !!g.insul, name: g.fk || (g.insul ? '保温フレキ' : 'アルミ二重フレキ'), len: q }]);
    else if (g.kind === 'hyo' && g.q && g.q.table === 'フレキ類') o.push(['flex', { tk: '', D: Number((g.q.s || [])[0]) || 0, insul: false, name: mo(g.q.kj), len: q }]);
    else if (g.kind === 'hin') o.push(['hin', teHin(g.tab || cat || 'dother', g.name, g.size, g.unit, q, g.calc)]);
    else if (g.kind === 'jikan') o.push(['hin', teHin('damper', g.name || '実管', g.size, g.unit || '台', q)]);
    else if (g.kind === 'sunpo') o.push(['hin', teHin(cat || 'rect', mo(g.kj), sj(g.s) + (g.kj === '角丸' ? 'φ' : ''), g.unit || '台', q)]);
    else if (g.kind === 'hyo' && g.q) {
      var z = g.q, sz = sj(z.s) + (z.inn ? (sj(z.s) ? ' ' : '') + z.inn + 't' : '');
      if (t.kiki) sz = [t.kiki.kt || t.kiki.nm, t.kiki.kt ? '' : t.kiki.sz].filter(Boolean).join(' ') || sz;
      var js = /^(.+?)／(.+?)／(.+)$/.exec(z.table === '自社の品物' ? z.kj : ''), jo = js && { 'ダクト': 'dother', '配管': 'haikan', '保温': 'hoon', 'その他': 'other' }[js[1]];   // 単価表から選んだ、足した種類の品目
      if (jo) o.push(['hin', teHin(C.shuId(jo, js[2]), mo(js[3]), sz, g.unit, q)]); else
      o.push(['hin', teHin(cat || 'other', (kd === 'hyo' ? mo(z.table) + ' ' : '') + mo(z.kj), sz, g.unit, q)]);
    } else o.push(['hin', teHin(cat || 'dother', g.name || '', g.size || '', g.unit, q, g.calc === 'count' ? 'count' : 'num')]);
    (t.fuzoku || []).forEach(function (f) { o.push(['hin', teHin('kiki', f.kiki ? f.kiki.nm || f.kiki.kt : f.name, f.kiki ? f.kiki.kt || f.kiki.sz : f.spec, f.unit, (Number(f.n) || 0) * q)]); });   // 機器の付帯品（数は機器1台あたり）
    return o;
  }
  function sumMaze(l) {   // 集計をいくつか足す（なぞって君の summarize と同じ決まりで、同じ物は1行に）
    var m = { rect: {}, round: {}, flex: {}, hin: {} }, warn = [];
    var key = { rect: function (r) { return [r.spec, r.material, r.thick, r.tk]; }, round: function (r) { return [r.material, r.D, r.thick, r.tk]; }, flex: function (r) { return [r.D, r.name, r.tk]; }, hin: function (r) { return [r.cat, r.name, r.size, r.unit, r.calc, r.material, r.spec, r.thick, r.tk]; } };
    var ireru = function (k, r) { var kk = key[k](r).join('|'), x = m[k][kk]; if (!x) { m[k][kk] = Object.assign({}, r, { ids: (r.ids || []).slice() }); return; } x.ids = x.ids.concat((r.ids || []).filter(function (i) { return x.ids.indexOf(i) < 0; })); if (k === 'hin') x.qty += r.qty || 0; else { x.len += r.len || 0; if (k === 'rect') x.area += r.area || 0; } };
    l.forEach(function (s) { ['rect', 'round', 'flex', 'hin'].forEach(function (k) { (s[k] || []).forEach(function (r) { ireru(k, r); }); }); warn = warn.concat(s.warn || []); });
    var v = function (o) { return Object.keys(o).map(function (k) { return o[k]; }); };
    var r = v(m.rect).map(function (x) { x.len = C.round1(x.len); x.area = C.round2(x.area); return x; }).sort(function (a, b) { return (a.spec + a.material).localeCompare(b.spec + b.material) || (a.thick || 0) - (b.thick || 0); });
    var o = v(m.round).map(function (x) { x.len = C.round1(x.len); return x; }).sort(function (a, b) { return a.D - b.D; });
    var f = v(m.flex).map(function (x) { x.len = C.round1(x.len); return x; }).sort(function (a, b) { return a.D - b.D || (a.insul - b.insul); });
    var h = v(m.hin).map(function (x) { x.qty = x.calc === 'count' ? C.round2(x.qty) : (x.calc === 'area' || x.calc === 'num' ? C.round2(x.qty) : C.round1(x.qty)); return x; })
      .sort(function (a, b) { return C.tabOrder(a.cat) - C.tabOrder(b.cat) || (a.cat === b.cat ? 0 : a.cat.localeCompare(b.cat)) || (a.name + a.size).localeCompare(b.name + b.size) || (a.thick || 0) - (b.thick || 0); });
    return { rect: r, round: o, flex: f, hin: h, totalArea: C.round2(r.reduce(function (s, x) { return s + x.area; }, 0)), warn: warn };
  }
  function teSum(list) { var s = sumKara(); list.forEach(function (t) { teSumRows(t).forEach(function (p) { s[p[0]].push(p[1]); }); }); return sumMaze([s]); }
  function teZen() { return (N.teZen && N.teZen()) || []; }
  function kbJun(a, b) { for (var i = 0; i < 3; i++) { var c = (a[i] || '').localeCompare(b[i] || '', 'ja', { numeric: true }); if (c) return c; } return 0; }
  function sumMazeru(P, kubunBand) {   // app.js の sumParts の答え P に、手拾い入力の物を足す（N.mode：両方・拾いだけ・手拾いだけ）
    var md = N.mode, tl = teZen(), hi = md !== 'te', tz = md !== 'hiroi';
    if (md === 'hiroi') return P;
    if (!hi) P.noScale = [];
    var ds = P.ds, it = S.proj.items, all = P.parts[0], kb = P.parts[1], zu = P.parts[2];
    all.note = hi ? '全部の図面の拾いと、' + N.na + 'の物を足した数です' : N.na + 'の物を足した数です';
    all.blocks = [{ band: '', sum: hi ? sumMaze([C.summarize(ds, it), teSum(tl)]) : teSum(tl), ceil: false }];
    var g = {}, gk = function (k) { var x = k.join('\u0001'); if (!g[x]) g[x] = { kubun: k, hi: [], te: [] }; return g[x]; };
    if (hi) { var dm = {}; ds.forEach(function (d) { dm[d.id] = d; }); it.forEach(function (i) { if (dm[i.drawingId]) gk(C.kubunOf(i, dm[i.drawingId])).hi.push(i); }); }
    tl.forEach(function (t) { gk([0, 1, 2].map(function (i) { return String((t.kubun || [])[i] || ''); })).te.push(t); });
    var gl = Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return kbJun(a.kubun, b.kubun); }), aru = gl.some(function (x) { return x.kubun.some(Boolean); });
    kb.note = aru ? '工事区分・区分・系統が同じ物を足した数です' + (hi ? '（拾いと' + N.na + '）' : '（' + N.na + '）') : 'この物件の' + (hi ? '拾い・' + N.na : N.na) + 'には、工事区分・区分・系統が入っていません';
    kb.blocks = aru ? gl.map(function (x) { return { band: kubunBand(x.kubun), sum: sumMaze([hi ? C.summarize(ds, x.hi) : sumKara(), teSum(x.te)]), ceil: true }; }) : [];
    if (!hi) zu.blocks = [];
    if (tl.length) zu.blocks = zu.blocks.concat([{ band: N.na + '（図面なし）', sum: teSum(tl), ceil: true }]);
    zu.note = hi ? '図面1枚ずつの数です。' + N.na + 'の物は、最後の「' + N.na + '」にまとめています' : N.na + 'の物の数です';
    return P;
  }
  function sumAru() { return N.mode === 'hiroi' ? S.proj.items.length > 0 : N.mode === 'te' ? teZen().length > 0 : S.proj.items.length > 0 || teZen().length > 0; }
  function sumMeisai(r2) {   // Excel の「明細」：手拾い入力の物は、図面の所を「手拾い入力」にして後ろに足す
    if (N.mode === 'hiroi') return r2; var out = N.mode === 'te' ? [r2[0]] : r2.slice(), w = r2[0].length;
    teZen().forEach(function (t) { var k = [0, 1, 2].map(function (i) { return String((t.kubun || [])[i] || ''); }); teSumRows(t).forEach(function (p) {
      var r = p[1], cn = C.catNames(p[0] === 'hin' ? r.cat : p[0]), row = new Array(w).fill('');
      row[0] = N.na; row[1] = k[0]; row[2] = k[1]; row[3] = k[2]; row[4] = cn[0]; row[5] = cn[1] || ''; row[6] = p[0] === 'hin' ? r.name : ''; row[7] = p[0] === 'hin' ? r.size : p[0] === 'rect' ? String(t.memo || '').split('　')[0] : r.D ? r.D + 'φ' : '';
      row[9] = p[0] === 'rect' ? r.spec : p[0] === 'flex' ? r.name : r.spec || ''; row[10] = r.material || ''; row[11] = r.thick == null ? '' : r.thick;
      row[12] = p[0] === 'hin' ? '' : r.len || ''; row[13] = p[0] === 'rect' ? r.area : ''; row[14] = p[0] === 'hin' ? r.qty : ''; row[15] = p[0] === 'hin' ? r.unit : ''; out.push(row);
    }); });
    return out;
  }
  function sumSize(r3) {   // Excel の「角ダクト サイズ別」：手拾い入力の角ダクトも足す
    if (N.mode === 'hiroi') return r3; var out = N.mode === 'te' ? [r3[0]] : r3.slice();
    teZen().forEach(function (t) { var d = (t.nyu && t.nyu.d) || {}, g = t.g, W = num(d.W), H = num(d.H); if (!g || g.kind !== 'rect' || g.tan || !(W > 0 && H > 0)) return; out.push([N.na, String((t.kubun || [])[2] || ''), W + '×' + H, Math.max(W, H), g.thick == null ? '' : g.thick, C.round1(num(d.L) || 0), C.round2(Number(g.qty) || 0)]); });
    return out;
  }
  function gamen(sm) {   // 集計の画面：なぞって君の集計の窓（#sumPane）を、そのまま sm（画面の入れ物）に置く（窓にしない）
    var sp = $('sumPane'); if (!sp) return; sp.classList.remove('modal'); sp.hidden = true; sm.appendChild(sp);   // なぞって君の集計の窓を、そのまま この画面に置く（窓にしない）
    var mb = document.createElement('div'); mb.id = 'hjSumMode'; mb.className = 'sumTabs';
    var hd = sp.querySelector('.sumHead'), tb = $('sumTabs'), w = document.createElement('span'), lb = document.createElement('span'); w.className = 'hjSumW'; lb.className = 'hjSumL'; lb.textContent = '入れる物';
    w.appendChild(lb); w.appendChild(mb); hd.insertBefore(w, tb.nextSibling);   // 「入れる物」の字とボタンは、狭いときも離さない
    mb.onclick = function (e) { var b = e.target.closest('[data-m]'); if (!b) return; N.mode = b.getAttribute('data-m'); sumDasu(); };
  }
  function sumDasu() {
    var mb = $('hjSumMode'); if (mb) mb.innerHTML = [['both', '両方'], ['hiroi', '拾いだけ'], ['te', N.dake]].map(function (x) { return '<button type="button" data-m="' + x[0] + '"' + (x[0] === N.mode ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('');
    if ($('btnSum').onclick) $('btnSum').onclick();
  }

  N.mazeru = sumMazeru; N.aru = sumAru; N.meisai = sumMeisai; N.size = sumSize; N.gamen = gamen; N.dasu = sumDasu; N.rows = teSumRows;
})(typeof window !== 'undefined' ? window : this);
