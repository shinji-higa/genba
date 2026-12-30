/* ============================================================================
 * はじいて君（見積アプリ） — 指定フォルダ（協力会社用。2026-12-27 ユーザー決定「指定フォルダは同じ物を書く形で」）
 * Copyright (c) 2026 エクスケアダクト. All rights reserved.
 * 社外秘。許可なく複製・改変・再配布・解析・他システムへの流用を禁じます。
 *
 *  - 元はサーバーのその会社のフォルダ。PC の指定したフォルダに、同じ形で書く（中に「はじいて君_会社名」を作る）。単価表と客先は Excel も書く
 *  - 書くのは、アプリで保存したあとと、開いたとき（iPad・ほかの人が保存した分もここで追いつく）。変わった物だけ
 *  - 自動で読み込まない。人が「読み込む」を押したときだけ、変わる所を見せてから入れる
 *  - 手で直したファイルは、黙って上書きしない（読み込むか、書き直すかを人が決める）。いらなくなった物は消さずに「古い物」へ移す
 *  - 共有ドライブで何人も使える：だれのPCが何を書いたかを、フォルダの「アプリの記録.json」に置く（ほかの社員のPCが書いた物を、手で直した物とまちがえない・古い中身で上書きしない）
 *  - フォルダを指定できるのは PC の Chrome・Edge だけ
 * ========================================================================== */
(function (root) {
  'use strict';
  if (!root.HJ_KAI) return;
  var H = root.HAJIITE, UI = root.NTSM_UI, T = root.NTSM_TAN, Xl = root.HajiiteKaiXl, esc = UI.esc, $ = function (i) { return document.getElementById(i); };
  var DEKIRU = !!root.showDirectoryPicker && !!root.indexedDB, FURUI = '古い物', XT = '単価/単価表.xlsx', XK = '単価/客先.xlsx', JT = '単価/単価表.json', JK = '単価/客先.json';
  var Z = { dir: null, rec: {}, kyoka: '', hold: {}, shippai: [], ima: '', last: 0, kyo: {}, kesita: [], timer: 0, hashiru: null, mata: 0, miru: null, sv: {}, hozon: [], mati: 0, timer2: 0 };
  // フォルダの名前は決まっている（2026-12-27 ユーザー「名前は固定」）。[サーバーの場所の頭, PC のフォルダの頭]。上から順に当てる
  var KIROKU = 'アプリの記録.json', OKI = [['単価/客先', '客先情報/客先'], ['単価/拾いのひな形', '仕様と部材/拾いのひな形'], ['設定/', '会社の設定/'], ['拾い/', '物件/'], ['物件/', '見積/']];
  function kae(p, a, b) { for (var i = 0; i < OKI.length; i++) if (p.indexOf(OKI[i][a]) === 0) return OKI[i][b] + p.slice(OKI[i][a].length); return p; }
  function L(p) { return p.indexOf(FURUI + '/') === 0 ? FURUI + '/' + L(p.slice(FURUI.length + 1)) : kae(p, 0, 1); }   // サーバー → PC
  function G(q) { return kae(q, 1, 0); }   // PC → サーバー
  // 「／」の名前：物の名前。読み込める物だけ
  var NA = { '単価/単価表.xlsx': '自社の単価表（Excel）', '単価/客先.xlsx': '客先（Excel）', '単価/単価表.json': '自社の単価表', '単価/客先.json': '客先', '単価/客先の掛率.json': '客先ごとの掛率', '単価/経費の率.json': '経費の率', '単価/機器の掛率.json': '機器の掛率', '単価/拾いのひな形.json': '仕様と部材（拾いのひな形）', '設定/会社.json': '会社の設定' };

  // ---------------- 覚えておく場所（この端末の中。人ごと） ----------------
  var DB = null;
  function db() { return DB || (DB = new Promise(function (ok, ng) { var q = indexedDB.open((/-test\//.test(location.pathname) ? 'hajiitek-test' : 'hajiitek') + '-shitei' + (root.NTSM_NUSHI ? root.NTSM_NUSHI.s : ''), 1); q.onupgradeneeded = function () { q.result.createObjectStore('kv'); }; q.onsuccess = function () { ok(q.result); }; q.onerror = function () { ng(q.error); }; })); }
  async function kv(k, v) { var d = await db(); return new Promise(function (ok, ng) { var s = d.transaction('kv', v === undefined ? 'readonly' : 'readwrite').objectStore('kv'), q = v === undefined ? s.get(k) : s.put(v, k); q.onsuccess = function () { ok(q.result); }; q.onerror = function () { ng(q.error); }; }); }

  // ---------------- PC のフォルダ ----------------
  async function sha(b) { return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', b))).map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  // Windows で使えない名前（最後の点・空白、CON など）を直す
  function winNa(n) { n = n.replace(/[\\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/[. ]+$/, '_'); return /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(n) ? '_' + n : n || '_'; }
  async function oya(p, tsukuru) { var d = Z.dir, l = L(p).split('/').map(winNa); for (var i = 0; i < l.length - 1; i++) d = await d.getDirectoryHandle(l[i], { create: !!tsukuru }); return { d: d, n: l[l.length - 1] }; }
  async function aru(p) { try { var o = await oya(p); return await (await o.d.getFileHandle(o.n)).getFile(); } catch (e) { if (e.name === 'NotFoundError' || e.name === 'TypeMismatchError') return null; throw e; } }
  function matsu(n) { return new Promise(function (r) { setTimeout(r, (root.HJ_SHI_MATSU || 400) * n * (0.5 + Math.random())); }); }
  // ほかのPCとぴったり同時に書くと、Chrome が途中で止める。少し待って、もう一度書く
  async function kaku(p, b, src, at) {
    for (var kai = 1, f, g; ; kai++) {
      try {
        var o = await oya(p, true), w; f = await o.d.getFileHandle(o.n, { create: true }); w = await f.createWritable();
        try { await w.write(b); await w.close(); } catch (e) { try { await w.abort(); } catch (z) { /* もう閉じている */ } throw e; }
        if (src !== undefined) g = await f.getFile(); break;
      } catch (e) { if (kai > 8 || !/NotFound|Abort|NoModification|InvalidState|NotReadable/.test(e.name) || (kai > 2 && e.name === 'NotFoundError' && !(await ikiru()))) throw e; await matsu(Math.min(kai, 5)); }
    }
    if (src === undefined) return; Z.rec[p] = { h: await sha(b), src: src, lm: g.size === b.byteLength ? g.lastModified : 0, sz: g.size }; delete Z.hold[p]; Z.kyo[p] = { h: Z.rec[p].h, src: src, at: at || 0, t: Date.now(), m: mukashi(Z.kyo[p], Z.rec[p].h) }; Z.kyoNao = true; await kv('rec', Z.rec);
  }
  // 前に書いた中身の印（頭の12字）。はじめの3つと新しい7つ。2重の片付けで、アプリが書いた物かを見分ける
  function mukashi(k, h) { var m = (k && k.m || []).slice(); if (k && k.h !== h && m.indexOf(k.h.slice(0, 12)) < 0) m.push(k.h.slice(0, 12)); return m.length > 10 ? m.slice(0, 3).concat(m.slice(-7)) : m; }
  // みんなの記録（フォルダの中）。ほかのPCの分と合わせて書く。こわれていたら空から
  async function kyoYomu() { try { var f = await aru(KIROKU), o = f ? JSON.parse(await f.text()) : null; return o && o.l || {}; } catch (e) { return {}; } }
  async function kyoKaku() {
    if (!Z.kyoNao) return; var o = await kyoYomu(); Object.keys(Z.kyo).forEach(function (p) { if (!o[p] || o[p].t < Z.kyo[p].t) o[p] = Z.kyo[p]; }); Z.kesita.forEach(function (p) { delete o[p]; delete Z.kyo[p]; });
    // 同時に書いたほかのPCに消されていないか、読み直して確かめる
    for (var kai = 1; ; kai++) {
      await kaku(KIROKU, new TextEncoder().encode(JSON.stringify({ app: 'hajiite-shitei', l: o }))); await matsu(0.5); var ima = await kyoYomu(), nai = Object.keys(o).filter(function (p) { return !ima[p] || ima[p].t < o[p].t; });
      if (!nai.length || kai > 4) break; Object.keys(ima).forEach(function (p) { if (!o[p] || o[p].t < ima[p].t) o[p] = ima[p]; }); await matsu(kai);
    }
    Z.kyo = o; Z.kesita = []; Z.kyoNao = false;
  }
  async function kesu(p) { var o = await oya(p); await o.d.removeEntry(o.n); }
  async function furui(p, f) { await kaku(FURUI + '/' + p, await f.arrayBuffer()); }
  // 人が直したか。自分のPCが書いた物・サーバーと同じ物・ほかの社員のPCが書いた物（みんなの記録）なら直していない
  async function naoshita(p, f, h) {
    var r = Z.rec[p], k = Z.kyo[p]; if (r && r.lm === f.lastModified && r.sz === f.size) return false; var s = await sha(await f.arrayBuffer()), src = r && s === r.h ? r.src : s === h ? h : k && s === k.h ? k.src : null; if (src === null) return s;
    Z.rec[p] = { h: s, src: src, lm: f.lastModified, sz: f.size }; return false;
  }
  // 今ほかのPCが書いている途中かもしれない物（20秒以内・空のファイル）は、少し待って見直してから「直した」と決める
  async function naoshitaka(p, f, h) {
    for (var kai = 1; ; kai++) {
      var s = null, e0 = null; try { s = await naoshita(p, f, h); if (!s) return false; } catch (e) { e0 = e; }
      if (kai > 5 || (!e0 && f.size && Math.abs(Date.now() - f.lastModified) > 20000)) { if (e0) throw e0; if (f.size) return s; Z.rec[p] = { h: s, src: '', lm: 0, sz: 0 }; return false; }
      await matsu(kai); var k = await kyoYomu(); Object.keys(k).forEach(function (q) { if (!Z.kyo[q] || Z.kyo[q].t < k[q].t) Z.kyo[q] = k[q]; }); f = await aru(p) || f;
    }
  }

  // みんなの記録だけ先に届いて、ファイルはまだ前の中身のことがある（2026-12-27 Mac と2台で確かめた）。10分は、手直しとも、もう書いてあるとも決めずに待つ
  function todoku(p) { var k = Z.kyo[p]; return !!k && Date.now() - k.t < (root.HJ_SHI_TODOKU || 600000); }
  // 反対に、ファイルが先に届いて記録がまだのこともある。ほかの人の保存を見てから10分は、知らない中身でも「手で直した」と決めずに待つ（上書きはしない。「フォルダから読み込む」にはすぐ出る）
  function maeNo(p, s) { return Date.now() - (Z.hokaT || 0) < (root.HJ_SHI_TODOKU || 600000) || todoku(p) && (Z.kyo[p].m || []).indexOf(s.slice(0, 12)) >= 0; }
  // ほかのPCが、この一覧より新しい物を書いたか。1＝書いてある、2＝記録だけ届いた（待つ）、0＝書いてよい
  function hokaShin(p, at) { var k = Z.kyo[p]; return !k || !(k.at > at) ? 0 : Z.rec[p] && Z.rec[p].h === k.h ? 1 : todoku(p) ? 2 : 0; }

  // ---------------- 書く ----------------
  function yoyaku(ms) { if (!Z.dir || Z.kyoka !== 'granted') return; clearTimeout(Z.timer); Z.timer = setTimeout(function () { kakidasu(false); }, ms == null ? root.HJ_SHI_MS || 5000 : ms); }
  // 保存のあとに動かす。サーバーへ送るのは全部 NTSM_TAN.call を通る
  var moto = T.call; T.call = async function (a, d) { var t = Date.now(), x = await moto(a, d); if (/(Save|Put|Modosu)$/.test(a)) { Z.hozon.push([t, Date.now()]); if (Z.hozon.length > 200) Z.hozon.shift(); yoyaku(); } return x; };
  // 共有ドライブは、ほかのPCに届くまで少しかかる。その間に2台が同じ新しい物を書くと「名前 (1)」の2重ができる（2026-12-27 このPCと Mac で確かめた）。
  // ほかの人が保存したばかりの物は待つ。待つ長さはPCごとにばらす。このPCで保存した物は、すぐ書く
  function matsuMono(at) { var h = root.HJ_SHI_HOKA || 120000, d = Date.now() - at; if (d > h || d < -600000 || Z.hozon.some(function (t) { return at > t[0] - 3000 && at < t[1] + 3000; })) return false; Z.mati++; Z.hokaT = Date.now(); return true; }
  // zenbu＝全部見る、atara＝Excel も作り直す（「今すぐ書く」のとき）
  function kakidasu(zenbu, atara) {
    if (atara) Z.atara = true; if (Z.hashiru) { Z.mata = Math.max(Z.mata, zenbu ? 2 : 1); return Z.hashiru; }
    var naka = function () { return naka1(zenbu); };
    Z.hashiru = (navigator.locks ? navigator.locks.request('hajiite-shitei' + (root.NTSM_NUSHI ? root.NTSM_NUSHI.s : ''), naka) : naka()).catch(function (e) { Z.ima = 'ng'; Z.err = e.message; }).then(function () { Z.hashiru = null; hyoji(); if (Z.mata) { var m = Z.mata; Z.mata = 0; return kakidasu(m === 2); } });
    return Z.hashiru;
  }
  function wake(e) { return e.name === 'NotAllowedError' ? 'フォルダに書く許可がありません' : /NotFound|Abort|NotReadable|NoModification|InvalidState/.test(e.name) ? 'だれかが Excel などで開いているか、ほかのPCと同時に書いたので、書けませんでした。Excel は閉じてください。少したつと、もう一度書きます' : e.name === 'QuotaExceededError' ? 'PCの空きがありません' : e.message; }
  async function naka1(zenbu) {
    if (!Z.dir) return; Z.kyoka = await Z.dir.queryPermission({ mode: 'readwrite' }); if (Z.kyoka !== 'granted') return;
    Z.rec = await kv('rec') || {}; Z.ima = 'ugoku'; Z.kazu = [0, 0]; hyoji(); Z.shippai = Z.shippai.filter(function (s) { return !zenbu && s.p; }); Z.kesita = []; Z.kyoNao = false;
    // 2台の記録がドライブでぶつかると、あとから届いた方だけが残る。このPCが知っている新しい記録が消えていたら、足して書き直す
    var kf = await kyoYomu(); Object.keys(Z.kyo).forEach(function (p) { if (!kf[p] || kf[p].t < Z.kyo[p].t) { kf[p] = Z.kyo[p]; Z.kyoNao = true; } }); Z.kyo = kf; var atara = Z.atara, hajime = Date.now(); Z.atara = false; Z.mati = 0; clearTimeout(Z.timer2);
    var LI = (await H.srv('shiteiList')).l, S = Z.sv = {}; LI.forEach(function (f) { if (!S[f.p] || S[f.p].at < f.at) S[f.p] = f; });
    // 前に書けなかった物（Excel で開いていたなど）は、もう一度
    var mae = {}; Z.shippai.forEach(function (s) { mae[s.p] = 1; }); Z.shippai = [];
    var l = Object.keys(S).filter(function (p) { return zenbu || mae[p] || Z.hold[p] || !Z.rec[p] || Z.rec[p].src !== S[p].h; }), i = 0; Z.kazu[1] = l.length; var maeH = Object.keys(Z.hold).length; if (zenbu) Z.hold = {};
    async function hito() {
      while (i < l.length) {
        var p = l[i++], f = S[p];
        try {
          var g = await aru(p); if (g) { var te = await naoshitaka(p, g, f.h); if (te) { if (!atara && maeNo(p, te)) Z.mati++; else Z.hold[p] = 1; Z.kazu[0]++; continue; } delete Z.hold[p]; var hs = Z.rec[p].src === f.h ? 1 : hokaShin(p, f.at); if (hs) { if (hs === 2) Z.mati++; Z.kazu[0]++; continue; } }
          if (!atara && matsuMono(f.at)) { Z.kazu[0]++; continue; }
          var b = Uint8Array.from(atob((await H.srv('shiteiGet', { id: f.id })).b64), function (c) { return c.charCodeAt(0); }); await kaku(p, b, f.h, f.at);
        } catch (e) { if (e.name === 'NotFoundError' && !(await ikiru())) throw new Error('指定したフォルダが見つかりません。動かしたか、名前を変えていないか確かめてください'); Z.shippai.push({ p: p, m: wake(e) }); }
        Z.kazu[0]++; hyoji();
      }
    }
    try { await Promise.all([hito(), hito(), hito()]); } finally { await kyoKaku().catch(function () { }); }
    // サーバーで名前や場所が変わって、無くなった物は「古い物」へ（サーバーが1つも返さないときは何もしない）
    // ほかのPCが今書いたばかりの物（一覧を読んだあとに増えた物件）は、次のときに見る
    if (LI.length) for (var p of Object.keys(Object.assign({}, Z.kyo, Z.rec))) {
      if (S[p] || p === XT || p === XK || (Z.kyo[p] && Z.kyo[p].t > hajime - 600000)) continue; var g = await aru(p); try { if (g && await naoshita(p, g, '')) { Z.kesita.push(p); Z.kyoNao = true; delete Z.rec[p]; delete Z.hold[p]; continue; } if (g) { await furui(p, g); await kesu(p); } Z.kesita.push(p); Z.kyoNao = true; delete Z.rec[p]; delete Z.hold[p]; var d = p.split('/'); while (d.pop() && d.length > 1) { var o = await oya(d.join('/')); await o.d.removeEntry(o.n); } } catch (e) { /* 中に物が残っているフォルダは、そのまま */ }
    }
    for (var x of [[XT, JT, async function () { return Xl.tankaKaku(await H.srv('tanka')); }], [XK, JK, async function () { return Xl.kyakuKaku((await H.srv('kyakuGet')).l); }]]) {
      var src = S[x[1]] ? S[x[1]].h : '-', sat = S[x[1]] ? S[x[1]].at : 0; if (!zenbu && !mae[x[0]] && !Z.hold[x[0]] && Z.rec[x[0]] && Z.rec[x[0]].src === src) continue;
      try {
        var g2 = await aru(x[0]), shiri = Z.rec[x[0]] || Z.kyo[x[0]], n = g2 && await naoshitaka(x[0], g2), r = Z.rec[x[0]]; if (n && !atara && maeNo(x[0], n)) { Z.mati++; continue; } if (n) g2 = await aru(x[0]) || g2;
        if (g2 && !n) { delete Z.hold[x[0]]; if (r.src === src && !atara) continue; var hx = hokaShin(x[0], sat); if (hx) { if (hx === 2) Z.mati++; continue; } }
        if (!atara && matsuMono(sat)) continue;
        var nb = await x[2](), nh = await sha(nb); if (n && n !== nh && (shiri || await chigai(x[0], g2))) { Z.hold[x[0]] = 1; continue; } if (g2 && !n && r.h === nh) { r.src = src; continue; }
        await kaku(x[0], nb, src, sat);
      } catch (e) { Z.shippai.push({ p: x[0], m: wake(e) }); }
    }
    if (zenbu) await kataduke().catch(function () { });
    if (Z.mati) Z.timer2 = setTimeout(function () { kakidasu(false); }, (root.HJ_SHI_HOKA || 120000) * (1 + 1.5 * Math.random()));
    await kyoKaku().catch(function () { }); await kv('rec', Z.rec); Z.last = Date.now(); await kv('last', Z.last); Z.ima = Z.shippai.length ? 'ng' : 'ok'; Z.err = Z.shippai.length ? Z.shippai[0].m : '';
    var n1 = Object.keys(Z.hold).length; if (n1 > maeH && $('shPane').hidden) UI.toast('指定フォルダに、手で直したファイルが ' + n1 + ' つあります。「設定」→「指定フォルダ」で読み込めます', true);
    // 書けなかった物は、30秒後にもう一度（3回まで）。それでも書けないときに知らせる
    if (!Z.shippai.length) Z.yari = 0; else if ((Z.yari = (Z.yari || 0) + 1) <= 3) { yoyaku(root.HJ_SHI_MATA || 30000); return; }
    if (Z.shippai.length && $('shPane').hidden) UI.toast('指定フォルダに書けない物があります：' + Z.shippai[0].m, true);
  }
  // 2重の片付け：「名前 (1)」（Windows）・「名前 2」（Mac）の物で、元の物もあり、中身がアプリの書いた物だけを「古い物」へ移す。人が直した物・もともと (1) の付く名前の物はさわらない
  async function kataduke() {
    var l = [], moto = {}, nk = / (?:\(\d+\)|\d{1,2})(?=\/|\.[^.\/]+$|$)/g; Object.keys(Z.sv).concat(XT, XK, KIROKU).forEach(function (p) { moto[L(p).split('/').map(winNa).join('/')] = p; });
    async function aruku(d, q0) { for await (var e of d.values()) { var q = q0 + e.name; if (e.kind === 'directory') { if (q !== FURUI) await aruku(e, q + '/'); } else if (!moto[q] && q.replace(nk, '') !== q && moto[q.replace(nk, '')]) l.push(q); } } await aruku(Z.dir, '');
    for (var q of l) try {
      var p = G(q), p0 = moto[q.replace(nk, '')], f = await aru(p), g = await aru(p0); if (!f || !g || !g.size || Date.now() - f.lastModified < (root.HJ_SHI_FURUI || 600000)) continue;
      if (p0 === KIROKU) { var o = JSON.parse(await f.text()).l; Object.keys(o).forEach(function (x) { if (!Z.kyo[x] || Z.kyo[x].t < o[x].t) { Z.kyo[x] = o[x]; Z.kyoNao = true; } }); }
      else { var h = await sha(await f.arrayBuffer()), k = Z.kyo[p0] || {}; if (h !== await sha(await g.arrayBuffer()) && h !== k.h && h !== (Z.sv[p0] || {}).h && (k.m || []).indexOf(h.slice(0, 12)) < 0) continue; }
      await furui(p, f); await kesu(p); var d = q.split('/'); while (d.pop() && d.length > 1 && / (\(\d+\)|\d{1,2})$/.test(d.join('/').replace(/\/図面$/, ''))) { var c = Z.dir; for (var i = 0; i < d.length - 1; i++) c = await c.getDirectoryHandle(d[i]); await c.removeEntry(d[d.length - 1]); }
    } catch (e) { /* 使っている途中の物・中に物が残っているフォルダは、そのまま */ }
  }
  async function ikiru() { try { for await (var e of Z.dir.values()) return !!e || true; return true; } catch (e) { return false; } }
  async function chigai(p, f) { try { var c = await kuraberu(p, await f.arrayBuffer()); return c.n + c.ng.length > 0; } catch (e) { return true; } }

  // ---------------- 読み込む（押したときだけ） ----------------
  // Excel の中身とアプリのちがい { n：ちがう所の数, … }
  async function kuraberu(p, b) {
    if (p === XT) { var x = await H.srv('tanka'), r = Xl.tankaYomu(root.XLSX, b, x); return { x: x, r: r, n: r.kawari.length + r.kara.length + r.jk.length + r.jn.length, ng: r.ng }; }
    var l = (await H.srv('kyakuGet')).l, y = Xl.kyakuYomu(root.XLSX, b, l); return { y: y, n: y.l.length, ng: y.ng };
  }
  // 手で直した物・アプリに無い物の一覧。拾いは物件ごとに1つ
  async function sagasu() {
    var l = [], bk = {}; async function aruku(d, p) { for await (var e of d.values()) { var q = p + e.name; if (e.kind === 'directory') { if (q !== FURUI) await aruku(e, q + '/'); } else if (q !== KIROKU && !/^(~\$|\.|desktop\.ini$|thumbs\.db$)/i.test(e.name)) l.push(q); } } await aruku(Z.dir, '');
    var gyaku = {}; Object.keys(Z.sv).concat(XT, XK).forEach(function (p) { gyaku[L(p).split('/').map(winNa).join('/')] = p; }); Z.kyo = await kyoYomu();
    var out = [], hoka = 0;
    for (var q of l) {
      var p = gyaku[q] || G(q), f = await aru(p); if (!f) continue; var nai = !Z.sv[p] && p !== XT && p !== XK; if (!nai && !Z.hold[p] && !(await naoshita(p, f, Z.sv[p] ? Z.sv[p].h : ''))) continue; if (!nai) Z.hold[p] = 1;
      var m = p.match(/^拾い\/([^/]+)\/([^/]+)\/(拾い\.json|物件情報\.json|図面\/.+)$/), t = p.match(/^物件\/([^/]+)\/([^/]+)\/見積_(.*)\.json$/), o = { p: p, nai: nai, at: f.lastModified };
      if (m) { var k = m[1] + '/' + m[2]; if (!bk[k]) { bk[k] = Object.assign(o, { s: 'bk', k: k, na: '物件　' + m[1] + '／' + m[2], ps: [] }); out.push(bk[k]); } bk[k].ps.push(p); bk[k].yomeru = bk[k].yomeru || !/^図面/.test(m[3]); bk[k].nai = bk[k].nai && nai; continue; }
      if (t) { out.push(Object.assign(o, { s: 'mi', na: '見積　' + t[1] + '／' + t[2] + '／' + t[3], t: t, ps: [p], yomeru: true })); continue; }
      if (NA[p]) { out.push(Object.assign(o, { s: p === XT || p === XK ? 'xl' : 'js', na: NA[p], ps: [p], yomeru: true })); continue; } hoka++;
    }
    return { l: out, hoka: hoka };
  }
  async function json(p) { var f = await aru(p); if (!f) throw new Error('「' + p.replace(/\//g, '／') + '」がありません'); try { return JSON.parse(await f.text()); } catch (e) { throw new Error('「' + p.replace(/\//g, '／') + '」の中身がこわれています'); } }
  function b64(b) { var s = '', a = new Uint8Array(b); for (var i = 0; i < a.length; i += 32768) s += String.fromCharCode.apply(null, a.subarray(i, i + 32768)); return btoa(s); }
  // アプリへ入れる。ふだんの保存と同じ操作だけを使う
  async function ireruJson(o) {
    var p = o.p, x, i, n;
    if (o.s === 'bk') {
      var info = await json('拾い/' + o.k + '/物件情報.json'), hi = await (await aru('拾い/' + o.k + '/拾い.json') || { text: function () { throw new Error('この物件には、拾いのファイル（拾い.json）がありません'); } }).text(); JSON.parse(hi);
      var li = (await H.srv('bukkenList')).list, e = li.filter(function (b) { return b.client + '/' + b.folder === o.k; })[0], r = await H.srv('bukkenSave', { id: e ? e.id : '', info: info, hiroi: hi }), d = null; try { d = await (await oya('拾い/' + o.k + '/図面/x')).d; } catch (z) { /* 図面の無い物件 */ }
      if (d) for await (var f of d.values()) { n = f.name.indexOf('__'); if (f.kind === 'file' && n > 0 && r.pdfKeys.indexOf(f.name.slice(0, n)) < 0) await H.srv('bukkenPdfPut', { id: r.id, key: f.name.slice(0, n), name: f.name.slice(n + 2), b64: b64(await (await f.getFile()).arrayBuffer()) }); } return;
    }
    x = await json(p);
    if (o.s === 'mi') { if (!x.key) throw new Error('見積のファイルではありません'); var kn = function (v, k) { return v === k ? '' : v; }; await H.srv('mitsuSave', { key: x.key, info: { no: kn(o.t[3].replace(new RegExp('_' + x.key + '$'), ''), '番号なし'), client: kn(o.t[1], '客先なし'), name: kn(o.t[2], '物件名なし') }, text: JSON.stringify(x) }); return; }
    if (p === JT) { if (!x.v) throw new Error('単価表のファイルではありません'); await H.srv('tankaSave', { v: x.v, j: x.j || [], o: x.o || {}, at: (await H.srv('tanka')).at, tori: 1 }); return tankaAto(); }
    if (p === '単価/客先の掛率.json') { for (i = 0; i < (x.l || []).length; i++) await H.srv('kakeSave', x.l[i]); return; }
    if (p === '単価/機器の掛率.json') { H.G.kikiKake = (await H.srv('kikiKakeSave', { d: x.d })).d; return; }
    if (p === '単価/経費の率.json') { await H.srv('keihiSave', { d: x.d }); return; }
    if (p === '単価/拾いのひな形.json') { await H.srv('hinaSave', { hina: x.master }); return; }
    if (p === '設定/会社.json') { await H.srv('kaishaSave', { d: x.d, at: (await H.srv('kaishaGet')).at }); return; }
    if (p === JK) { var ima = (await H.srv('kyakuGet')).l; for (i = 0; i < (x.l || []).length; i++) { var c = x.l[i], g = ima.filter(function (y) { return y.id === c.id; })[0], nao = {}; Xl.KY.slice(1).forEach(function (k) { if (String(c[k[0]] || '') !== String(g && g[k[0]] || '')) nao[k[0]] = String(c[k[0]] || ''); }); if (Object.keys(nao).length) await H.srv('kyakuSave', { c: g ? { id: g.id, updatedAt: g.updatedAt } : {}, nao: nao }); } return; }
    throw new Error('読み込めないファイルです');
  }
  async function tankaAto() { await H.yomu(true); if (root.HajiiteTankaGamen) root.HajiiteTankaGamen.yominaoshi(); }
  // 読み込んだあと・書き直すとき：直したファイルを「古い物」に写してから、アプリの中身で書けるようにする
  async function yurusu(ps) { for (var p of ps) { var f = await aru(p); if (f) { await furui(p, f); if (Z.sv[p] || p === XT || p === XK) Z.rec[p] = { h: await sha(await f.arrayBuffer()), src: '', lm: f.lastModified, sz: f.size }; else await kesu(p); } delete Z.hold[p]; } await kv('rec', Z.rec); }

  // ---------------- 画面 ----------------
  var bt = document.createElement('button'); bt.id = 'btnShitei'; bt.type = 'button'; bt.textContent = '指定フォルダ'; bt.title = '自分のPCのフォルダにも、単価・客先・拾い・見積と同じ物を書く'; $('btnKikiKake').after(bt);
  var P = document.createElement('div'); P.id = 'shPane'; P.hidden = true; document.body.appendChild(P); P.innerHTML = '<div class="kyH"><b>指定フォルダ</b><span id="shIma"></span><button type="button" id="shNo">閉じる</button></div><div id="shM"></div>';
  var B = document.createElement('div'); B.id = 'shBar'; B.hidden = true; B.innerHTML = '<span>指定フォルダに書くには、許可が要ります</span><button type="button" id="shYes" class="go">許可する</button><button type="button" id="shAto">あとで</button>'; document.body.appendChild(B);
  function toki(t) { var d = new Date(t), p = function (x) { return ('0' + x).slice(-2); }; return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); }
  function hyoji() {
    if (P.hidden) return; $('shIma').textContent = !Z.dir ? '' : Z.kyoka !== 'granted' ? '許可がまだです' : Z.ima === 'ugoku' ? '書いています… ' + (Z.kazu[1] ? Z.kazu[0] + '／' + Z.kazu[1] : '') : Z.last ? '最後に書いた：' + toki(Z.last) : '';
    var s = $('shS'); if (s) s.innerHTML = Z.ima === 'ng' ? '<p class="na">書けない物があります：' + esc(Z.err || '') + '</p>' + Z.shippai.map(function (x) { return '<p>' + esc(L(x.p).replace(/\//g, '／')) + '</p>'; }).slice(0, 10).join('') : Z.ima === 'ok' && Z.mati ? '<p>ほかの人が保存したばかりの物が ' + Z.mati + ' つあります。数分後に確かめて、無ければ書きます。</p>' : Z.ima === 'ok' && !Object.keys(Z.hold).length ? '<p>アプリの中身と、フォルダの中身は同じです。</p>' : '';
    ['shKaku', 'shYomu'].forEach(function (i) { if ($(i)) $(i).disabled = Z.ima === 'ugoku' || !!Z.machi; });
  }
  // 保存先の図。dir＝選んだフォルダの名前（まだなら空）
  var FI = '<svg viewBox="0 0 24 20" aria-hidden="true"><path d="M1 3a2 2 0 0 1 2-2h6l2.5 3H21a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2z" fill="#f2b632" stroke="#b67d0c"/></svg>';
  function zu() {
    var g = function (na, t, k) { return '<li' + (k ? ' class="' + k + '"' : '') + '><span class="shF">' + FI + '<b>' + esc(na) + '</b></span><span class="shT1">' + t + '</span></li>'; }, dai = 'はじいて君_' + (H.G.co || '会社名'), soto = !Z.dir;
    return '<div class="shZ">' + (soto ? '<div class="shF shE">' + FI + '<b>選んだフォルダ</b><span class="shT1">共有ドライブ・デスクトップなど、好きな所</span></div>' : '') + '<div class="shF' + (soto ? ' shD' : '') + '">' + FI + '<b>' + esc(dai) + '</b><span class="shT1">' + (soto ? 'アプリが自動で作ります。中の名前は決まっています' : 'ここが保存先です') + '</span></div><ul' + (soto ? ' class="shD2"' : '') + '>' +
      g('客先情報', '客先（<i>Excel</i>）・客先ごとの掛率') + g('単価', '自社の単価表（<i>Excel</i>）・機器の掛率・経費の率') + g('物件', '客先 → 物件ごとに、拾い・物件情報・図面（PDF）') + g('見積', '客先 → 物件ごとの見積') + g('仕様と部材', '拾いで使う仕様・部材の登録') + g('会社の設定', '見積書の会社名・住所・印など') + g('古い物', '直す前のファイル・名前が変わった物件の控え', 'u') + '</ul></div>';
  }
  function kaku0() {
    var h = '<div class="kyC"><h3>PCに保存先を指定</h3><p>' + (Z.kiku ? '<b>はじめに、保存先のフォルダを選んでください。</b>あとから「設定」→「指定フォルダ」で変えられます。<br>' : '') + 'アプリで保存すると、選んだフォルダにも同じ物を自動で書きます。iPad で保存した分は、次にPCで開いたときに書きます。</p>' + (DEKIRU ? zu() : '') +
      '<p><b>社員みんなで使うとき：</b>共有ドライブの同じフォルダを、1人ずつ自分のPCで1回選びます。だれが保存しても同じ所に書きます。そのフォルダを見られる人は、だれでも単価を見られます。</p><p><b>ファイルを直したとき：</b>直しただけではアプリは変わりません。「フォルダから読み込む」を押して、変わる所を確かめてから入ります。</p>';
    if (!DEKIRU) h += '<p class="na"><b>この端末では使えません。PC の Chrome か Edge で開いてください。</b></p>';
    else if (!Z.dir) h += '<p class="shB"><button type="button" class="go" id="shErabu">保存先のフォルダを選ぶ</button>' + (Z.kiku ? '<button type="button" id="shAtode">あとで決める</button><button type="button" id="shNashi">このPCでは使わない</button>' : '') + '</p>';
    else h += '<p>今の保存先：<b>' + esc((Z.oyaNa ? Z.oyaNa + ' ／ ' : '') + Z.dir.name) + '</b></p><p class="shB">' + (Z.kyoka === 'granted' ? '<button type="button" class="go" id="shYomu">フォルダから読み込む</button><button type="button" id="shKaku">今すぐ書く</button>' : '<button type="button" class="go" id="shYuru">許可する</button>') + '<button type="button" id="shErabu">保存先を変える</button><button type="button" id="shYame">書くのをやめる</button></p><div id="shS"></div>';
    $('shM').innerHTML = h + '</div><div id="shL"></div>'; hyoji();
  }
  function hiraku() { P.hidden = false; kaku0(); if (Z.dir && Z.kyoka === 'granted' && Object.keys(Z.hold).length) yomuGamen(); }
  async function erabu() {
    var d; try { d = await root.showDirectoryPicker({ id: 'hajiite-shitei', mode: 'readwrite' }); } catch (e) { if (e.name !== 'AbortError') UI.toast('フォルダを選べませんでした：' + e.message, true); return; }
    try {
      if (!H.G.co) throw new Error('会社の名前を読めていません。少し待ってからもう一度押してください');
      if (await d.requestPermission({ mode: 'readwrite' }) !== 'granted') throw new Error('書く許可がありません'); if (Z.hashiru) await Z.hashiru;
      var na = winNa('はじいて君_' + H.G.co), n = d.name === na ? d : await d.getDirectoryHandle(na, { create: true }), onaji = Z.dir && await Z.dir.isSameEntry(n); Z.oyaNa = n === d ? '' : d.name; await kv('oyaNa', Z.oyaNa); await kv('nashi', false); Z.kiku = false; await kv('dir', n); if (!onaji) { Z.rec = {}; await kv('rec', {}); Z.hold = {}; Z.shippai = []; Z.kyo = {}; } Z.dir = n; Z.kyoka = 'granted'; B.hidden = true; T.shirusu('出力', '指定フォルダ：' + na);
    } catch (e) { return UI.toast('このフォルダは使えません：' + e.message, true); }
    kaku0(); await kakidasu(true); if (Z.ima === 'ok') UI.toast('「' + Z.dir.name + '」に書きました'); if (!P.hidden && Object.keys(Z.hold).length) yomuGamen();
  }
  async function yurushi() { try { Z.kyoka = await Z.dir.requestPermission({ mode: 'readwrite' }); } catch (e) { Z.kyoka = 'denied'; } B.hidden = true; if (!P.hidden) kaku0(); if (Z.kyoka === 'granted') await kakidasu(true); else UI.toast('許可が無いので、フォルダには書きません。アプリはそのまま使えます', true); }
  async function yomuGamen() {
    if (Z.machi) return; Z.machi = true; hyoji(); $('shL').innerHTML = '<p>フォルダの中を見ています…</p>'; var r;
    try { if (Z.hashiru) await Z.hashiru; Z.sv = {}; (await H.srv('shiteiList')).l.forEach(function (f) { Z.sv[f.p] = f; }); r = await sagasu(); } catch (e) { Z.machi = false; hyoji(); $('shL').innerHTML = '<p class="na">読めませんでした：' + esc(wake(e)) + '</p>'; return; } Z.machi = false; hyoji(); Z.miru = r.l;
    $('shL').innerHTML = '<div class="kyC"><h3>アプリとちがうファイル</h3>' + (r.l.length ? '<table class="shT"><thead><tr><th>ファイル</th><th>わけ</th><th>直した日</th><th>どうする</th></tr></thead><tbody>' + r.l.map(function (o, i) { return '<tr><td>' + esc(o.na) + '</td><td>' + (o.nai ? 'アプリに無い' : '手で直してある') + '</td><td>' + toki(o.at) + '</td><td>' + (o.yomeru ? '<button type="button" class="go" data-y="' + i + '">読み込む</button>' : '図面だけなので読み込めません') + (o.nai ? '' : '<button type="button" data-k="' + i + '">アプリの中身で書き直す</button>') + '</td></tr>'; }).join('') + '</tbody></table>' : '<p>ありません。アプリの中身と同じです。</p>') + (r.hoka ? '<p>ほかに、アプリの物でないファイルが ' + r.hoka + ' つあります（さわりません）。</p>' : '') + '</div>';
  }
  function yen(v) { return v == null ? '（空）' : Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 }); }
  async function yomikomu(o) {
    if (o.s !== 'xl') return UI.modal('<p>「' + esc(o.na) + '」をフォルダから読み込みます。</p><p>' + (o.nai ? 'アプリに足します。' : '<b>アプリの今の中身は、フォルダの中身に入れ替わります。</b>') + (o.s === 'bk' || o.s === 'mi' ? '<br>この物件を開いているときは、読み込んだあとに開き直してください。' : '') + '</p>', function () { ireru(o, function () { return ireruJson(o); }); }, '読み込む');
    Z.machi = true; hyoji(); $('shL').innerHTML = '<p>「' + esc(o.na) + '」を読んでいます…</p>'; var c; try { c = await kuraberu(o.p, await (await aru(o.p)).arrayBuffer()); } catch (e) { Z.machi = false; hyoji(); $('shL').innerHTML = '<p class="na">読めませんでした：' + esc(wake(e)) + '</p>'; return; } Z.machi = false; hyoji();
    var g = [], kr = 0;   // [何, 前, 新しい]
    if (c.r) { c.r.kawari.forEach(function (e) { g.push([e.na, yen(e.mae), yen(e.ato)]); }); c.r.jk.forEach(function (e) { e.ato.forEach(function (v, i) { if (v === e.mae[i]) return; if (v == null) kr++; else g.push([e.na, yen(e.mae[i]), yen(v)]); }); }); c.r.jn.forEach(function (j) { g.push(['新しい品物　' + [j.n, j.z, j.h, j.s].filter(Boolean).join('　'), '', j.v.map(yen).join('・') + '／' + j.u]); }); kr += c.r.kara.length; }
    else c.y.l.forEach(function (e) { Object.keys(e.nao).forEach(function (k) { g.push([(e.c ? '' : '新しい客先　') + e.na + '　' + Xl.KY.filter(function (r) { return r[0] === k; })[0][1], e.mae[k] || '（空）', e.nao[k] || '（空）']); }); });
    var ng = c.ng;
    $('shL').innerHTML = '<div class="kyC"><h3>' + esc(o.na) + '：変わる所 ' + g.length.toLocaleString() + ' か所</h3>' + ((c.r || c.y).furui ? '<p class="na" id="shFuru"><b>この Excel は、アプリの' + (c.r ? '単価' : '客先') + 'を直す前に開いた物です。</b>あとからアプリで直した所が、前の中身に戻ることがあります。下の表を1つずつ確かめてください。</p>' : '') + (ng.length ? '<p class="na"><b>読めない所が ' + ng.length + ' つあります（そこは変わりません）</b></p>' + ng.slice(0, 30).map(function (t) { return '<p class="na">' + esc(t) + '</p>'; }).join('') + (ng.length > 30 ? '<p>ほか ' + (ng.length - 30) + ' つ</p>' : '') : '') + (kr ? '<p><label><input type="checkbox" id="shKara"> 空にしたマス ' + kr.toLocaleString() + ' か所は、アプリの単価も消す（付けなければ、前の金額のまま）</label></p>' : '') +
      '<p class="shB"><button type="button" class="go" id="shIre"' + (g.length ? '' : ' disabled') + '>アプリに入れる</button><button type="button" id="shModoru">入れないで戻る</button></p>' + (g.length ? '<table class="shT"><thead><tr><th>所</th><th>今のアプリ</th><th>新しい中身</th></tr></thead><tbody>' + g.slice(0, 300).map(function (l) { return '<tr>' + l.map(function (t) { return '<td>' + esc(t) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>' + (g.length > 300 ? '<p>はじめの 300 か所を出しています</p>' : '') : '') + '</div>';
    if ($('shKara')) $('shKara').onchange = function () { $('shIre').disabled = !g.length && !this.checked; }; $('shModoru').onclick = yomuGamen;
    $('shIre').onclick = function () {
      var kara = !!($('shKara') && $('shKara').checked);
      ireru(o, async function () {
        if (c.r) { await H.srv('tankaSave', Object.assign(Xl.tankaIre(c.x, c.r, kara), { at: c.x.at, tori: 1 })); return tankaAto(); }
        for (var e of c.y.l) await H.srv('kyakuSave', { c: e.c ? { id: e.c.id, updatedAt: e.c.updatedAt } : {}, nao: e.nao });
      });
    };
  }
  async function ireru(o, f) {
    if (Z.machi) return; if (o.p === XT || o.p === JT) { var K = root.HajiiteTankaGamen && root.HajiiteTankaGamen.K; if (K && (K.nao || K.D)) return UI.toast('「自社の単価表」に保存していない所があります。先に保存してください', true); }
    Z.machi = true; hyoji(); $('shL').innerHTML = '<p>アプリに入れています…</p>';
    try { await f(); clearTimeout(Z.timer); if (Z.hashiru) await Z.hashiru; await yurusu(o.ps); UI.toast('「' + o.na + '」を読み込みました' + (o.p === XT || o.p === JT ? '。作ってある見積に入れるときは、見積の「単価を読み直す」を押してください' : '')); }
    catch (e) { Z.machi = false; UI.toast('読み込めませんでした：' + e.message, true); $('shL').innerHTML = '<p class="na">読み込めませんでした：' + esc(e.message) + '</p>'; return; }
    Z.machi = false; await kakidasu(false); if (!P.hidden) yomuGamen();
  }
  P.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var i = b.id;
    if (i === 'shNo' || i === 'shAtode') { P.hidden = true; Z.kiku = false; } if (i === 'shNashi') { P.hidden = true; Z.kiku = false; kv('nashi', true); UI.toast('このPCには書きません。使うときは「設定」→「指定フォルダ」で選べます'); } if (i === 'shErabu') erabu(); if (i === 'shYuru') yurushi(); if (i === 'shYomu') yomuGamen(); if (i === 'shKaku') { $('shL').innerHTML = ''; kakidasu(true, true).then(function () { if (!P.hidden && Object.keys(Z.hold).length) yomuGamen(); }); }
    if (i === 'shYame') UI.modal('<p>これからは、このフォルダに書きません。<br>フォルダの中のファイルは、そのまま残ります。</p>', function () { clearTimeout(Z.timer); Z.dir = null; Z.rec = {}; Z.hold = {}; Z.shippai = []; Z.ima = ''; kv('dir', null); kv('rec', {}); kv('nashi', true); kaku0(); }, '書くのをやめる');
    if (b.dataset.y) yomikomu(Z.miru[b.dataset.y]); if (b.dataset.k) { var o = Z.miru[b.dataset.k]; UI.modal('<p>「' + esc(o.na) + '」を、アプリの今の中身で書き直します。<br>手で直したファイルは「' + FURUI + '」のフォルダに残します。</p>', function () { Z.machi = true; hyoji(); yurusu(o.ps).then(function () { Z.machi = false; return kakidasu(false); }, function (x) { Z.machi = false; UI.toast('書き直せませんでした：' + wake(x), true); }).then(function () { if (!P.hidden) yomuGamen(); }); }, '書き直す'); }
  });
  $('shYes').onclick = yurushi; $('shAto').onclick = function () { B.hidden = true; }; bt.onclick = hiraku;
  // 開いたとき：前に選んだフォルダに、ほかの端末で保存した分を書く
  (async function () {
    if (!DEKIRU) return; try { Z.dir = await kv('dir') || null; Z.rec = await kv('rec') || {}; Z.last = await kv('last') || 0; Z.oyaNa = await kv('oyaNa') || ''; Z.nashi = await kv('nashi'); } catch (e) { return; }
    for (var i = 0; i < 600 && !H.G.co; i++) await new Promise(function (r) { setTimeout(r, 500); }); if (!H.G.co) return;
    if (Z.dir && Z.dir.name !== winNa('はじいて君_' + H.G.co)) Z.dir = null;   // 会社が変わった人。前の会社のフォルダには書かない
    if (!Z.dir) {   // 初めて開いたPC：保存先を聞く（2026-12-27 ユーザー「最初に起動したときにどこに保存するか聞いた方がよくない？」）。登録やパスワードの窓が出ている間は待つ
      if (Z.nashi || root.HJ_SHI_KIKANAI) return; while ($('tanW') || $('tanH') || !$('modal').hidden || Array.prototype.some.call(document.querySelectorAll('[id$=Pane]'), function (p) { return p !== P && p.id !== 'sumPane' && p.getClientRects().length; })) await new Promise(function (r) { setTimeout(r, 500); }); if (Z.dir || !P.hidden) return; Z.kiku = true; hiraku(); return;
    }
    Z.kyoka = await Z.dir.queryPermission({ mode: 'readwrite' }); if (Z.kyoka === 'granted') setTimeout(function () { kakidasu(true); }, 3000); else B.hidden = false; if (!P.hidden) kaku0();
  })();
  root.HajiiteShitei = { Z: Z, kakidasu: kakidasu, hiraku: hiraku, erabu: erabu };
})(typeof window !== 'undefined' ? window : this);

;(window.HJ_HAN = window.HJ_HAN || {})['shitei.js'] = 'hk20261230-07t12301341';
