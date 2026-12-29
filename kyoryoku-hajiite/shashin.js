/* なぞって君：図面の写真を、まっすぐな紙の図面に直して入れる窓（2026-12-29 ユーザー「写真を撮影し図面として挿入したい」）
   ・四隅を「紙の端」か「図面の枠線」に合わせる → 紙の大きさに伸び縮み → 影を消して白く
   ・大きな図面は何枚かに分けて撮り、「続きの写真をつなげる」。同じ絵の所を自動で重ねる。だめなら左右で同じ所を1か所押すか、手で重ねる
   計算は shashin_calc.js。naosu(file, 残りの写真) → { bytes, scale, tsukatta } （やめたら yame:true） */
(function (root) {
  'use strict';
  var C = root.NTSM_SHACALC, Z = null, KAMI = [['A4', 297, 210], ['A3', 420, 297], ['A2', 594, 420], ['A1', 841, 594]], OBO = 'sh_' + (location.pathname.split('/').filter(Boolean)[0] || 'n'), CHI = 1800, FUCHI = 10;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function gazoka(f) { return root.NTSM_ZUMEN.shurui(f.name, f.type) === 'gazo'; }
  function matsu(ms) { return new Promise(function (r) { setTimeout(r, ms || 30); }); }

  // ---------------- 写真を読む ----------------
  async function shashin(file) {   // 画面と計算に使う小さい写真だけ持つ。大きい写真は、最後に1枚ずつ開く（iPad のメモリを使いすぎない）
    var bl = await root.NTSM_ZUMEN.gazoBlob(file), cv = await root.NTSM_ZUMEN.gazoCanvas(bl), k = Math.min(1, CHI / Math.max(cv.width, cv.height)), c = document.createElement('canvas');
    c.width = Math.round(cv.width * k); c.height = Math.round(cv.height * k); var x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(cv, 0, 0, c.width, c.height);
    var o = { file: file, bl: bl, W: cv.width, H: cv.height, cv: c, im: x.getImageData(0, 0, c.width, c.height), G: [1, 0, 0, 0, 1, 0, 0, 0, 1] }; cv.width = cv.height = 0; o.dan = [o.im]; for (var i = 0; i < 2; i++) { var d = document.createElement('canvas'); d.width = c.width >> 1; d.height = c.height >> 1; x = d.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, d.width, d.height); o.dan.push(x.getImageData(0, 0, d.width, d.height)); c = d; } return o;   // dan＝半分・4分の1の絵（小さく見せるときに、細い線がとぎれないように）
  }
  // つないだ写真を1枚の絵に。Z.box＝その絵が、1枚目の写真の点でどこにあたるか
  async function matomeru() {
    var L = Z.L; if (L.length === 1) { Z.cv = L[0].cv; Z.im = L[0].im; Z.box = { x: 0, y: 0, k: 1 }; return; }
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; L.forEach(function (p) { [[0, 0], [p.im.width, 0], [p.im.width, p.im.height], [0, p.im.height]].forEach(function (q) { q = C.kake(p.G, q[0], q[1]); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }); });
    var k = Math.min(2, 2200 / Math.max(x1 - x0, y1 - y0)), W = Math.round((x1 - x0) * k), H = Math.round((y1 - y0) * k), M = [1 / k, 0, x0, 0, 1 / k, y0, 0, 0, 1];
    Z.im = await C.egaku(kasane(M, W, H, false), W, H, 'moto', null, 70); Z.box = { x: x0, y: y0, k: k };
    var c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(new ImageData(Z.im.data, W, H), 0, 0); Z.cv = c;
  }
  // できあがりの点→1枚目の写真の点 M から、写真ごとの変換を作る。細かく写っている写真を上に重ねる
  function kasane(M, W, H, oki) {
    return Z.L.map(function (p) { var A = C.kakeru(C.gyaku(p.G), M), s = oki ? p.W / p.im.width : 1; if (oki) A = C.kakeru([s, 0, 0, 0, p.H / p.im.height, 0, 0, 0, 1], A); var t = mitsudo(A, W, H), im = p.im; if (!oki) { im = p.dan[t > 2.6 ? 2 : t > 1.35 ? 1 : 0]; if (im !== p.im) A = C.kakeru([im.width / p.im.width, 0, 0, 0, im.height / p.im.height, 0, 0, 0, 1], A); } return { p: p, im: im, H: A, mitsu: t }; }).sort(function (a, b) { return a.mitsu - b.mitsu; });
  }
  function mitsudo(A, W, H) { var x = W / 2, y = H / 2, a = C.kake(A, x, y), b = C.kake(A, x + W / 50, y), c = C.kake(A, x, y + W / 50); return Math.sqrt(Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]))) / (W / 50); }
  function eNi(p) { return [(p[0] - Z.box.x) * Z.box.k, (p[1] - Z.box.y) * Z.box.k]; }   // 1枚目の写真の点 → まとめた絵の点
  function eKara(p) { return [p[0] / Z.box.k + Z.box.x, p[1] / Z.box.k + Z.box.y]; }

  // ---------------- 紙の大きさ・四隅 ----------------
  function KK() { return Z.mode === 'waku' ? Z.Kw : Z.K; }
  function mawasu(K) { return [0, 1, 2, 3].map(function (i) { return K[(i + 4 - Z.rot) % 4]; }); }
  function ritsu(K) { return C.hiritsu(mawasu(K), Z.L[0].im.width, Z.L[0].im.height); }
  function kamiMm() { if (Z.kami === 'ta') return Z.ta[0] > 0 && Z.ta[1] > 0 ? Z.ta : null; var k = KAMI.find(function (x) { return x[0] === Z.kami; }); return ritsu(Z.K) >= 1 ? [k[1], k[2]] : [k[2], k[1]]; }
  function sunpo() {   // 枠の寸法。紙の四隅が分かっていれば計算、打ち込みがあればそれ
    if (Z.wt) return Z.wt[0] > 0 && Z.wt[1] > 0 ? Z.wt : null; var m = Z.kamiOk && kamiMm(); if (!m) return null;
    var H = C.homo(mawasu(Z.K), [[0, 0], [m[0], 0], [m[0], m[1]], [0, m[1]]]), q = mawasu(Z.Kw).map(function (p) { return C.kake(H, p[0], p[1]); }), d = function (a, b) { return Math.hypot(q[a][0] - q[b][0], q[a][1] - q[b][1]); };
    return [(d(0, 1) + d(3, 2)) / 2, (d(1, 2) + d(0, 3)) / 2].map(function (v) { return Math.round(v * 10) / 10; });
  }
  function kekka() {   // できあがりの紙 mm と、その上の四隅
    var K = KK(); if (!C.totsu(K)) return null; if (Z.mode === 'kami') { var m = kamiMm(); return m && { w: m[0], h: m[1], f: 0, K: mawasu(K) }; }
    var s = sunpo(); return s && { w: s[0] + FUCHI * 2, h: s[1] + FUCHI * 2, f: FUCHI, K: mawasu(K) };
  }
  function henkan(r, m) { var a = r.f * m, w = (r.w - r.f) * m, h = (r.h - r.f) * m; return C.homo([[a, a], [w, a], [w, h], [a, h]], r.K); }   // できあがりの点 → 1枚目の写真の点
  function sagasu() {
    var r = C.kamiSagasu(Z.im), w = Z.im.width, h = Z.im.height; Z.kire = 0; Z.kamiOk = !!r;
    if (r) { Z.K = r.K.map(eKara); Z.kire = r.kire; } else if (!Z.K || !Z.sawaru) Z.K = [[.08, .08], [.92, .08], [.92, .92], [.08, .92]].map(function (p) { return eKara([p[0] * w, p[1] * h]); });
    Z.Kw = null; Z.sawaru = false;
  }
  function wakuSaga() {
    var m = Z.kamiOk && kamiMm(), r = m && C.wakuSagasu(Z.im, mawasu(Z.K).map(eNi), m[0], m[1]); Z.wakuOk = !!r;
    if (r) { var K = r.K.map(eKara); Z.Kw = [0, 1, 2, 3].map(function (i) { return K[(i + Z.rot) % 4]; }); return; }
    var x = 0, y = 0; Z.K.forEach(function (p) { x += p[0] / 4; y += p[1] / 4; }); Z.Kw = Z.K.map(function (p) { return Z.kamiOk ? [x + (p[0] - x) * .95, y + (p[1] - y) * .95] : p.slice(); });
  }

  // ---------------- 窓 ----------------
  function tsukuru() {
    var d = document.createElement('div'); d.id = 'syaWin';
    d.innerHTML = '<div class="syaT"><b>写真をまっすぐにして図面に</b><span class="sp"></span><button type="button" data-s="yame">やめる</button><button type="button" data-s="mama" title="四隅も色も直さずに、写真のまま図面にします">直さずそのまま入れる</button><button type="button" class="go" data-s="ireru">この形で図面に入れる</button></div>' +
      '<div class="syaB" id="syaB"></div><div class="syaM" id="syaM"></div>' +
      '<div class="syaP"><section><h4 id="syaH1"></h4><div class="e"><canvas id="syaC1"></canvas></div></section><section><h4 id="syaH2"></h4><div class="e"><canvas id="syaC2"></canvas></div></section></div><input id="syaF" type="file" accept="image/*,.heic,.heif" multiple hidden>';
    document.body.appendChild(d);
    d.addEventListener('click', function (e) { var b = e.target.closest('[data-s]'); if (b && !b.disabled) osu(b.dataset.s, b.dataset.v); });
    d.addEventListener('change', function (e) { if (e.target.id === 'syaF') { var l = Array.prototype.slice.call(e.target.files); e.target.value = ''; tsunagu(l); } });
    d.addEventListener('input', function (e) { var k = e.target.dataset.i; if (!k) return; var a = k[0] === 't' ? Z.ta : Z.wt || (Z.wt = (sunpo() || [0, 0]).slice()); a[+k[1]] = +String(e.target.value).replace(/[０-９．]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xfee0); }) || 0; shirase(); migi(); });
    d.addEventListener('dragover', function (e) { e.preventDefault(); }); d.addEventListener('drop', function (e) { e.preventDefault(); tsunagu(Array.prototype.slice.call(e.dataTransfer.files || [])); });
    ['syaC1', 'syaC2'].forEach(function (id) { yubi($(id)); }); okiYubi($('syaC1'));
    root.addEventListener('resize', hirogari);
  }
  // この窓が出ている間は、下の図面のキー（Delete・スペースなど）を動かさない
  root.addEventListener('keydown', function (e) {
    if (!Z) return; e.stopImmediatePropagation(); var inp = /INPUT/.test(e.target.tagName), v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (e.key === 'Escape') { e.preventDefault(); osu(Z.te ? 'tsuNai' : 'yame'); } else if (e.key === 'Enter' && !/BUTTON/.test(e.target.tagName)) { e.preventDefault(); osu('ireru'); }
    else if (v && !inp && !Z.te && Z.era >= 0) { e.preventDefault(); var p = KK()[Z.era], s = (e.shiftKey ? 8 : 1) / Z.v1.k; p[0] += v[0] * s; p[1] += v[1] * s; sawatta(); kaku(); migi(); }
    else if ((e.ctrlKey || e.metaKey) && !inp) e.preventDefault();
  }, true);

  function seg(s, l, v) { return '<span class="syaS">' + l.map(function (x) { return '<button type="button" data-s="' + s + '" data-v="' + x[0] + '"' + (x[0] === v ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</span>'; }
  function ran(k, v) { return '<input data-i="' + k + '" inputmode="decimal" autocomplete="off" value="' + (v || '') + '">'; }
  function obi() {   // 上の帯
    var h; if (Z.te && Z.te.oki) h = '<span class="g"><button type="button" class="go" data-s="okiTsunagu">ここでつなぐ</button></span><span class="g"><i>大きさ</i><button type="button" data-s="okiK" data-v="-1">小さく</button><button type="button" data-s="okiK" data-v="1">大きく</button></span><span class="g"><i>向き</i><button type="button" data-s="okiR" data-v="-1">左へ</button><button type="button" data-s="okiR" data-v="1">右へ</button><button type="button" data-s="okiR" data-v="90">90°</button></span><span class="g"><button type="button" data-s="tsuNai">この写真はつなげない</button></span>';
    else if (Z.te) h = '<span class="g"><button type="button" data-s="okiHajime">手で重ねる</button><button type="button" data-s="tsuModosu"' + (Z.te.a.length + Z.te.b.length ? '' : ' disabled') + '>1つ消す</button><button type="button" data-s="tsuNai">この写真はつなげない</button></span>';
    else {
      var w = Z.mode === 'waku', s = w && sunpo();
      h = '<span class="g"><i>合わせる所</i>' + seg('mode', [['kami', '紙の端'], ['waku', '図面の枠線']], Z.mode) + '</span>';
      if (!w || Z.kamiOk) h += '<span class="g"><i>紙の大きさ</i>' + seg('kami', KAMI.map(function (k) { return [k[0], k[0]]; }).concat([['ta', 'その他']]), Z.kami) + (Z.kami === 'ta' ? '<i>横</i>' + ran('t0', Z.ta[0]) + '<i>縦</i>' + ran('t1', Z.ta[1]) + '<i>mm</i>' : '') + '</span>';
      if (w) h += '<span class="g"><i>枠の寸法　横</i>' + ran('w0', s && s[0]) + '<i>縦</i>' + ran('w1', s && s[1]) + '<i>mm</i></span>';
      h += '<span class="g"><i>色</i>' + seg('iro', [['shiro', '影を消して白く'], ['moto', '元の色']], Z.iro) + '</span><span class="g"><button type="button" data-s="mawasu">90°回す</button></span><span class="g">' + (Z.nokori.length ? '<button type="button" data-s="nokori">一緒に選んだ残り' + Z.nokori.length + '枚をつなげる</button>' : '') + '<button type="button" data-s="tsunagu">＋ 続きの写真をつなげる</button>' + (Z.L.length > 1 ? '<button type="button" data-s="okiNaoshi">手で重ね直す</button><button type="button" data-s="hazusu">最後の写真を外す</button>' : '') + '</span>';
    }
    $('syaB').innerHTML = h;
    ['ireru', 'mama'].forEach(function (k) { $('syaWin').querySelector('.syaT [data-s=' + k + ']').hidden = !!Z.te || (k === 'mama' && Z.L.length > 1); });
    $('syaH1').textContent = Z.te && Z.te.oki ? '手で重ねる' : Z.te ? '今までの写真' : Z.L.length > 1 ? '写真（' + Z.L.length + '枚をつなげたもの）' : '写真'; $('syaH2').textContent = Z.te ? 'つなげる写真' : 'できあがり'; shirase();
  }
  function shirase(m, ng) {
    var o = [], b = false; if (m) { o.push(esc(m)); b = ng; }
    else if (Z.te) o.push(Z.te.oki ? esc(Z.te.kotoba || '') + '<b>赤い枠の写真を動かして、だいたい重ねてください</b>。2本の指で大きさと向き（マウスはホイールで大きさ、Shift＋ホイールで向き）' : '<b>左と右で、同じ所を1か所ずつ押してください</b>（部屋の名前の字や、柱の角など）。あとは自動で重ねます。押しにくいときは「手で重ねる」');
    else {
      if (Z.kotoba) o.push(esc(Z.kotoba));
      var K = KK(); if (!C.totsu(K)) { o.push('<b>四隅の印がねじれています。角の順に合わせてください</b>'); b = true; }
      else if (Z.mode === 'kami') {
        if (!Z.kamiOk && !Z.sawaru) { o.push('<b>紙のふちを見つけられませんでした。4つの丸い印を、紙の角に合わせてください</b>'); b = true; }
        else o.push((Z.sawaru ? '' : '紙のふちを見つけました。') + '丸い印がずれていたら、動かして合わせてください' + (Z.kire && !Z.sawaru ? '。写真に入っていない角は、見えている辺を延ばした所に置きました' : ''));
        var m2 = kamiMm(), q = ritsu(K), z = m2 && Math.abs(Math.log(q / (m2[0] / m2[1]))); if (!m2) { o.push('<b>紙の横と縦の寸法（mm）を入れてください</b>'); b = true; } else if (z > .07) { o.push('<b>四隅の形が ' + (Z.kami === 'ta' ? '入れた寸法' : 'A判の紙') + ' と合っていません。印の場所と紙の大きさを確かめてください</b>'); b = true; }
      } else {
        if (!sunpo()) { o.push('<b>4つの丸い印を枠線の角に合わせて、枠の寸法（紙の上で測った mm）を入れてください</b>'); b = true; }
        else o.push((Z.wakuOk && !Z.sawaruW ? '枠線を見つけました。' : '丸い印を、枠線の角に合わせてください。') + (Z.wt ? '' : '枠の寸法は、紙の大きさから計算しました（測った寸法があれば書きかえてください）'));
      }
    }
    var e = $('syaM'); e.innerHTML = o.join('　'); e.classList.toggle('ng', !!b);
  }
  function sawatta() { if (Z.mode === 'waku') { Z.sawaruW = true; if (!Z.wt) { var s = sunpo(); if (s) ['w0', 'w1'].forEach(function (k, i) { var e = document.querySelector('#syaWin [data-i=' + k + ']'); if (e) e.value = s[i]; }); } } else { Z.sawaru = true; Z.kamiOk = true; Z.Kw = null; } Z.kotoba = ''; shirase(); }

  // ---------------- 絵 ----------------
  function junbi(c) { var r = c.parentNode.getBoundingClientRect(), d = Math.min(2, root.devicePixelRatio || 1), w = Math.max(10, Math.round(r.width)), h = Math.max(10, Math.round(r.height)); if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } c.style.width = w + 'px'; c.style.height = h + 'px'; var x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); return { x: x, w: w, h: h }; }
  function hirogari() { if (Z && Z.te) Z.te.v = null; kaku(); }
  function kaku() {
    if (!Z || !Z.cv) return; if (Z.te && Z.te.oki) return okiKaku(); var j = junbi($('syaC1')), x = j.x, b = Z.box, w = Z.cv.width / b.k, h = Z.cv.height / b.k;
    if (!Z.hiku) {   // 動かしている間は、絵の大きさを変えない
      var x0 = b.x, y0 = b.y, x1 = b.x + w, y1 = b.y + h; if (!Z.te) KK().forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
      var m = 24, k = Math.min((j.w - m * 2) / (x1 - x0), (j.h - m * 2) / (y1 - y0)); Z.v1 = { k: k, x: (j.w - (x1 - x0) * k) / 2 - x0 * k, y: (j.h - (y1 - y0) * k) / 2 - y0 * k };
    }
    var v = Z.v1; x.imageSmoothingQuality = 'high'; x.drawImage(Z.cv, b.x * v.k + v.x, b.y * v.k + v.y, w * v.k, h * v.k);
    if (Z.te) { tenKaku(x, Z.te.a, v, eMi); var t = junbi($('syaC2')), c = Z.te.p.cv, k2 = Math.min((t.w - 48) / c.width, (t.h - 48) / c.height); if (!Z.hiku) Z.v2 = { k: k2, x: (t.w - c.width * k2) / 2, y: (t.h - c.height * k2) / 2 }; t.x.drawImage(c, Z.v2.x, Z.v2.y, c.width * Z.v2.k, c.height * Z.v2.k); tenKaku(t.x, Z.te.b, Z.v2, function (p) { return p; }); }
    else {
      var P = KK().map(function (p) { return [p[0] * v.k + v.x, p[1] * v.k + v.y]; }); x.beginPath(); x.rect(0, 0, j.w, j.h); P.forEach(function (p, i) { x[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); x.closePath(); x.fillStyle = 'rgba(0,0,0,.38)'; x.fill('evenodd');
      x.beginPath(); P.forEach(function (p, i) { x[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); x.closePath(); x.strokeStyle = '#fff'; x.lineWidth = 4; x.stroke(); x.strokeStyle = '#dc2626'; x.lineWidth = 2; x.stroke();
      P.forEach(function (p, i) { x.beginPath(); x.arc(p[0], p[1], 13, 0, 7); x.fillStyle = i === Z.era ? 'rgba(220,38,38,.35)' : 'rgba(255,255,255,.35)'; x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 6; x.stroke(); x.strokeStyle = '#dc2626'; x.lineWidth = 3; x.stroke(); x.fillStyle = '#dc2626'; x.fillRect(p[0] - 1.5, p[1] - 1.5, 3, 3); });
    }
    if (Z.hiku) megane();
  }
  function eMi(p) { return p; }
  function tenKaku(x, L, v, f) { L.forEach(function (p, i) { p = f(p); var a = p[0] * v.k + v.x, b = p[1] * v.k + v.y; x.beginPath(); x.moveTo(a - 9, b); x.lineTo(a + 9, b); x.moveTo(a, b - 9); x.lineTo(a, b + 9); x.strokeStyle = '#fff'; x.lineWidth = 5; x.stroke(); x.strokeStyle = '#dc2626'; x.lineWidth = 2; x.stroke(); x.font = 'bold 17px sans-serif'; x.lineWidth = 4; x.strokeStyle = '#fff'; x.strokeText(i + 1, a + 9, b - 9); x.fillStyle = '#dc2626'; x.fillText(i + 1, a + 9, b - 9); }); }
  function megane() {   // 動かしている所を大きく見せる。指で隠れないように、反対がわの上のすみに出す
    var h = Z.hiku, c = h.c, x = c.getContext('2d'), v = h.c.id === 'syaC2' ? Z.v2 : Z.v1, p = h.p, R = 82, W = c.clientWidth, sx = p[0] * v.k + v.x, cx = sx < W / 2 ? W - R - 10 : R + 10, cy = R + 10, im = h.c.id === 'syaC2' ? Z.te.p.cv : Z.cv, b = h.c.id === 'syaC2' ? { x: 0, y: 0, k: 1 } : Z.box, k = Math.max(v.k * 3.5, 1.6);
    x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fillStyle = '#334155'; x.fill(); x.clip(); x.drawImage(im, cx + (b.x - p[0]) * k, cy + (b.y - p[1]) * k, im.width / b.k * k, im.height / b.k * k);
    if (!Z.te) { var K = KK(), i = Z.era; x.beginPath(); [K[(i + 3) % 4], K[i], K[(i + 1) % 4]].forEach(function (q, j) { x[j ? 'lineTo' : 'moveTo'](cx + (q[0] - p[0]) * k, cy + (q[1] - p[1]) * k); }); x.strokeStyle = 'rgba(220,38,38,.9)'; x.lineWidth = 1.5; x.stroke(); }
    x.beginPath(); x.moveTo(cx - 14, cy); x.lineTo(cx + 14, cy); x.moveTo(cx, cy - 14); x.lineTo(cx, cy + 14); x.strokeStyle = '#1d4ed8'; x.lineWidth = 1.5; x.stroke(); x.restore(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.strokeStyle = '#fff'; x.lineWidth = 4; x.stroke();
  }
  // 右の「できあがり」。軽く動くように小さく描く
  async function migi() {
    if (!Z || Z.te) return; var no = ++Z.no, c = $('syaC2'), r = kekka(), j = junbi(c), arai = !!Z.hiku; if (!r) return;
    await matsu(arai ? 0 : 20); if (!Z || no !== Z.no) return;
    var d = Math.min(2, root.devicePixelRatio || 1), k = Math.min((j.w - 24) / r.w, (j.h - 24) / r.h), m = k * (arai ? .5 : d); m = Math.min(m, 1500 / Math.max(r.w, r.h)); var W = Math.max(2, Math.round(r.w * m)), H = Math.max(2, Math.round(r.h * m)), T = henkan(r, m); if (!T) return;
    var o = await C.egaku(kasane(T, W, H), W, H, Z.iro); if (!Z || no !== Z.no || Z.te) return; var t = document.createElement('canvas'); t.width = W; t.height = H; t.getContext('2d').putImageData(new ImageData(o.data, W, H), 0, 0);
    j = junbi(c); j.x.imageSmoothingQuality = 'high'; j.x.drawImage(t, (j.w - r.w * k) / 2, (j.h - r.h * k) / 2, r.w * k, r.h * k); Z.migiOk = no;
  }

  // ---------------- 指・マウス ----------------
  function yubi(c) {
    var pt = function (e) { var r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, migiC = c.id === 'syaC2', V = function () { return migiC ? Z.v2 : Z.v1; };
    c.addEventListener('pointerdown', function (e) {
      if (!Z || Z.isogi || Z.hiku || e.button || (migiC && !Z.te) || (Z.te && Z.te.oki)) return; if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); var q = pt(e), v = V(), L = Z.te ? (migiC ? Z.te.b : Z.te.a) : KK(), n = -1, d = e.pointerType === 'mouse' ? 26 : 44; if (Z.te) d *= .6;
      L.forEach(function (p, i) { var l = Math.hypot(p[0] * v.k + v.x - q[0], p[1] * v.k + v.y - q[1]); if (l < d) { d = l; n = i; } });
      if (n < 0) { if (!Z.te || L.length) return; var z = [(q[0] - v.x) / v.k, (q[1] - v.y) / v.k], im = migiC ? { x: 0, y: 0, w: Z.te.p.cv.width, h: Z.te.p.cv.height } : { x: Z.box.x, y: Z.box.y, w: Z.cv.width / Z.box.k, h: Z.cv.height / Z.box.k }; if (z[0] < im.x || z[1] < im.y || z[0] > im.x + im.w || z[1] > im.y + im.h) return; L.push(z); n = L.length - 1; }
      e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (x) { } if (!Z.te) Z.era = n; Z.hiku = { c: c, id: e.pointerId, p: L[n], q: q, o: L[n].slice(), ugoku: false }; kaku();
    });
    c.addEventListener('pointermove', function (e) {
      var h = Z && Z.hiku; if (!h || h.id !== e.pointerId || h.c !== c) { if (Z && !migiC && !Z.te && Z.v1 && e.pointerType === 'mouse') { var w = pt(e); c.style.cursor = KK().some(function (p) { return Math.hypot(p[0] * Z.v1.k + Z.v1.x - w[0], p[1] * Z.v1.k + Z.v1.y - w[1]) < 26; }) ? 'grab' : ''; } return; }
      var q = pt(e), v = V(), dx = q[0] - h.q[0], dy = q[1] - h.q[1]; if (!h.ugoku && Math.hypot(dx, dy) < 2) return; h.ugoku = true;
      h.p[0] = h.o[0] + dx / v.k; h.p[1] = h.o[1] + dy / v.k; if (!h.raf) h.raf = requestAnimationFrame(function () { h.raf = 0; if (!Z || Z.hiku !== h) return; if (!Z.te) sawatta(); kaku(); if (!Z.te) migi(); });
    });
    var owari = function (e) { var h = Z && Z.hiku; if (!h || h.id !== e.pointerId) return; Z.hiku = null; if (h.raf) cancelAnimationFrame(h.raf); if (Z.te) { obi(); kaku(); if (Z.te.a.length && Z.te.b.length) ichiAwase(); return; } if (h.ugoku) sawatta(); kaku(); migi(); };
    c.addEventListener('pointerup', owari); c.addEventListener('pointercancel', owari);
  }

  // ---------------- つなげる ----------------
  function isogi(m) { Z.isogi = m || ''; $('syaWin').classList.toggle('isogi', !!m); if (m) shirase(m); }
  function tsunagu(l) {
    if (!Z || Z.isogi || Z.te) return; var g = l.filter(gazoka); if (!g.length) { if (l.length) shirase('つなげられるのは写真だけです', true); return; } Z.retsu = Z.retsu.concat(g); tsugi();
  }
  async function tsugi() {
    var z = Z, f; while (Z === z && (f = z.retsu.shift())) {
      isogi('写真を重ねています…（同じ絵の所を探しています）'); await matsu(); var p, r = null;
      try { p = await shashin(f); if (Z !== z) return; r = await C.awaseru(Z.im, p.im); } catch (e) { if (Z !== z) return; isogi(); z.kotoba = (f.name || '写真') + '：' + e.message; obi(); continue; }
      if (Z !== z) return; if (r) { await kuwaeru(p, r.H); if (Z !== z) return; z.kotoba = '写真をつなげました。'; continue; }
      isogi(); z.te = { p: p, a: [], b: [] }; z.no++; obi(); kaku(); return;   // 自動では合わない：同じ所を押してもらう
    }
    if (Z !== z) return; isogi(); obi(); kaku(); migi();
  }
  async function kuwaeru(p, H) {   // H＝足す写真の点 → まとめた絵の点
    var b = Z.box, K = Z.K, sawa = Z.sawaru && Z.kamiOk; p.G = C.kakeru([1 / b.k, 0, b.x, 0, 1 / b.k, b.y, 0, 0, 1], H); Z.L.push(p); await matomeru();
    var uch = sawa && K.every(function (q) { q = eNi(q); return q[0] > -9 && q[1] > -9 && q[0] < Z.im.width + 9 && q[1] < Z.im.height + 9; }); if (!uch) { sagasu(); if (!Z.kamiOk && sawa) { Z.K = K; } if (Z.mode === 'waku') wakuSaga(); }
  }
  async function ichiAwase() {   // 1か所だけ押してもらい、それに合う重ね方を自動でさがす（同じ形が並ぶ図面は、これでどのマスかが決まる）
    var z = Z, t = z.te; isogi('押した所をもとに、写真を重ねています…'); await matsu(); var r = null; try { r = await C.awaseru(z.im, t.p.im, [{ a: eNi(t.a[0]), b: t.b[0] }]); } catch (e) { } if (Z !== z) return;
    if (!r) { isogi(); t.kotoba = '自動では重なりませんでした。'; return okiHajime(t.a[0], t.b[0]); }
    z.te = null; await kuwaeru(t.p, r.H); if (Z !== z) return; z.kotoba = '写真をつなげました。つなぎ目がずれていないか見てください。'; tsugi();
  }
  /* 手で重ねる（2026-12-29 ユーザー「つなぎ目は結構おおざっぱでいい」「大体重ねてから使ってる」）：続きの写真を半透明で上に出し、動かす・大きさ・向きを人が合わせる。
     oki＝続きの写真のまん中が、1枚目の写真の点でどこか（x・y）、大きさ k、向き r。離した後、近くにぴったりの所があれば寄せ、無ければ置いた所のままつなぐ */
  function okiHajime(pa, pb, k, r) {
    var c = Z.te.p.cv, b = Z.box, w = Z.cv.width / b.k; Z.te.oki = { k: k || 1, r: r || 0, x: b.x + w * .95, y: b.y + Z.cv.height / b.k / 2 };
    if (pa) { var q = okiTen([pb[0], pb[1]]); Z.te.oki.x += pa[0] - q[0]; Z.te.oki.y += pa[1] - q[1]; } $('syaWin').classList.add('oki'); Z.te.v = null; obi(); kaku();
  }
  function okiTen(p) { var o = Z.te.oki, c = Z.te.p.cv, x = (p[0] - c.width / 2) * o.k, y = (p[1] - c.height / 2) * o.k, s = Math.sin(o.r), t = Math.cos(o.r); return [o.x + x * t - y * s, o.y + x * s + y * t]; }
  function okiGyaku(p) { var o = Z.te.oki, c = Z.te.p.cv, x = (p[0] - o.x) / o.k, y = (p[1] - o.y) / o.k, s = Math.sin(o.r), t = Math.cos(o.r); return [x * t + y * s + c.width / 2, -x * s + y * t + c.height / 2]; }
  function okiKaku() {
    var j = junbi($('syaC1')), x = j.x, b = Z.box, w = Z.cv.width / b.k, h = Z.cv.height / b.k, c = Z.te.p.cv, o = Z.te.oki;
    if (!Z.te.v) { var L = [[0, 0], [c.width, 0], [c.width, c.height], [0, c.height]].map(okiTen).concat([[b.x, b.y], [b.x + w, b.y + h]]), X = L.map(function (p) { return p[0]; }), Y = L.map(function (p) { return p[1]; }), x0 = Math.min.apply(null, X), x1 = Math.max.apply(null, X), y0 = Math.min.apply(null, Y), y1 = Math.max.apply(null, Y), k = Math.min((j.w - 40) / (x1 - x0), (j.h - 40) / (y1 - y0)); Z.te.v = { k: k, x: (j.w - (x1 + x0) * k) / 2, y: (j.h - (y1 + y0) * k) / 2 }; }
    var v = Z.te.v; x.imageSmoothingQuality = 'high'; x.drawImage(Z.cv, b.x * v.k + v.x, b.y * v.k + v.y, w * v.k, h * v.k);
    x.save(); x.translate(o.x * v.k + v.x, o.y * v.k + v.y); x.rotate(o.r); x.scale(o.k * v.k, o.k * v.k); x.globalAlpha = .55; x.drawImage(c, -c.width / 2, -c.height / 2); x.globalAlpha = 1; x.strokeStyle = '#dc2626'; x.lineWidth = 2.5 / (o.k * v.k); x.strokeRect(-c.width / 2, -c.height / 2, c.width, c.height); x.restore();
  }
  function okiKaeru(k, r, m) {   // m（1枚目の写真の点）をその場に置いたまま、大きさと向きを変える
    var o = Z.te.oki, s = Math.sin(r), t = Math.cos(r), n = Math.max(.1, Math.min(10, o.k * k)); k = n / o.k; var x = (o.x - m[0]) * k, y = (o.y - m[1]) * k; o.x = m[0] + x * t - y * s; o.y = m[1] + x * s + y * t; o.k = n; o.r += r;
  }
  function okiKasanari() {   // 重なっている所の四隅（続きの写真の点）。重なっていなければ null
    var c = Z.te.p.cv, b = Z.box, w = Z.cv.width / b.k, h = Z.cv.height / b.k, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, n = 0; for (var i = 0; i <= 24; i++) for (var j = 0; j <= 24; j++) { var q = [c.width * i / 24, c.height * j / 24], p = okiTen(q); if (p[0] < b.x || p[1] < b.y || p[0] > b.x + w || p[1] > b.y + h) continue; n++; x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    if (!n) return null; var d = c.width * .1; if (x1 - x0 < d) { x0 -= d; x1 += d; } if (y1 - y0 < d) { y0 -= d; y1 += d; } return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  }
  async function okiTsunagu() {
    var z = Z, t = z.te, B = okiKasanari(); if (!B) return shirase('2枚が重なっていません。同じ所が重なるように、赤い枠の写真を動かしてください', true); var A = B.map(okiTen).map(eNi);
    isogi('写真を重ねています…'); await matsu(); var r = null; if (!t.jibun) try { r = await C.awaseruTe(z.im, t.p.im, A, B); } catch (e) { } if (Z !== z) return; var H = r ? r.H : C.homo(B, A), pita = r && r.zure != null;
    z.te = null; $('syaWin').classList.remove('oki'); await kuwaeru(t.p, H); if (Z !== z) return; z.kotoba = pita ? '近くの同じ絵に合わせて、つなげました。' : '置いた所のまま、つなげました。'; tsugi();
  }
  async function okiNaoshi() {   // つないだ最後の写真を、手で重ね直す。人が決めた場所を優先して、自動では寄せない
    var z = Z, p = z.L.pop(), c = C.kake(p.G, p.im.width / 2, p.im.height / 2), u = C.kake(p.G, p.im.width / 2 + 20, p.im.height / 2); isogi('写真を外しています…'); await matomeru(); if (Z !== z) return; sagasu(); isogi(); z.kotoba = '';
    z.te = { p: p, a: [], b: [], jibun: true, kotoba: '' }; z.no++; okiHajime([c[0], c[1]], [p.cv.width / 2, p.cv.height / 2], Math.hypot(u[0] - c[0], u[1] - c[1]) / 20, Math.atan2(u[1] - c[1], u[0] - c[0]));
  }
  function okiYubi(c) {
    var P = {}, mae = null, pt = function (e) { var r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, ari = function () { return Z && Z.te && Z.te.oki && Z.te.v && !Z.isogi; }, moto = function (q) { var v = Z.te.v; return [(q[0] - v.x) / v.k, (q[1] - v.y) / v.k]; };
    var ima = function () { var L = Object.keys(P).slice(0, 2).map(function (i) { return P[i]; }); if (!L.length) return null; if (L.length === 1) return { m: L[0], n: 1 }; return { m: [(L[0][0] + L[1][0]) / 2, (L[0][1] + L[1][1]) / 2], d: Math.hypot(L[1][0] - L[0][0], L[1][1] - L[0][1]) || 1, r: Math.atan2(L[1][1] - L[0][1], L[1][0] - L[0][0]), n: 2 }; };
    c.addEventListener('pointerdown', function (e) { if (!ari() || e.button) return; e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (x) { } P[e.pointerId] = pt(e); mae = ima(); });
    c.addEventListener('pointermove', function (e) { if (!P[e.pointerId]) return; if (!ari()) { P = {}; return; } P[e.pointerId] = pt(e); var n = ima(), v = Z.te.v, o = Z.te.oki; if (mae && n.n === mae.n) { o.x += (n.m[0] - mae.m[0]) / v.k; o.y += (n.m[1] - mae.m[1]) / v.k; if (n.n === 2) okiKaeru(n.d / mae.d, n.r - mae.r, moto(n.m)); } mae = n; if (!P.raf) { Object.defineProperty(P, 'raf', { value: 1, configurable: true, enumerable: false }); requestAnimationFrame(function () { delete P.raf; if (ari()) okiKaku(); }); } });
    var owari = function (e) { if (!P[e.pointerId]) return; delete P[e.pointerId]; mae = ima(); if (mae || !ari()) return; var o = Z.te.oki, v = Z.te.v, x = o.x * v.k + v.x, y = o.y * v.k + v.y; if (x < 0 || y < 0 || x > c.clientWidth || y > c.clientHeight) Z.te.v = null; okiKaku(); shirase(); };
    c.addEventListener('pointerup', owari); c.addEventListener('pointercancel', owari);
    c.addEventListener('wheel', function (e) { if (!ari()) return; e.preventDefault(); var d = (e.deltaY || e.deltaX) < 0 ? 1 : -1; okiKaeru(e.shiftKey ? 1 : Math.pow(1.02, d), e.shiftKey ? d * Math.PI / 360 : 0, moto(pt(e))); okiKaku(); }, { passive: false });
  }

  // ---------------- ボタン ----------------
  async function osu(s, v) {
    if (s === 'yame') return owaru(null); if (!Z || Z.isogi) return;
    if (s === 'mama') { isogi('図面にしています…'); await matsu(); try { return owaru(await root.NTSM_ZUMEN.pdfNi(Z.L[0].file)); } catch (e) { isogi(); return shirase(e.message, true); } }
    if (s === 'ireru') return Z.te ? 0 : ireru();
    if (s === 'mode') { Z.mode = v; Z.era = -1; if (v === 'waku' && !Z.Kw) { Z.sawaruW = false; wakuSaga(); } }
    else if (s === 'kami') { if (v === 'ta' && !(Z.ta[0] > 0)) { var m = kamiMm(); Z.ta = m ? m.slice() : [0, 0]; } Z.kami = v; try { if (v !== 'ta') localStorage.setItem(OBO, v); } catch (e) { } }
    else if (s === 'iro') Z.iro = v;
    else if (s === 'mawasu') { Z.rot = (Z.rot + 1) % 4; Z.ta.reverse(); if (Z.wt) Z.wt.reverse(); }
    else if (s === 'tsunagu') return $('syaF').click();
    else if (s === 'nokori') { var l = Z.nokori; Z.nokori = []; Z.tsukatta = Z.tsukatta.concat(l); return tsunagu(l); }
    else if (s === 'hazusu') { Z.L.pop(); isogi('写真を外しています…'); await matomeru(); if (!Z) return; sagasu(); if (Z.mode === 'waku') wakuSaga(); Z.kotoba = ''; isogi(); }
    else if (s === 'tsuModosu') { var a = Z.te.a, b = Z.te.b; (b.length >= a.length ? b : a).pop(); obi(); return kaku(); }
    else if (s === 'okiHajime') return okiHajime(); else if (s === 'okiTsunagu') return okiTsunagu(); else if (s === 'okiNaoshi') return okiNaoshi();
    else if (s === 'okiK' || s === 'okiR') { var m0 = Z.te.oki, m1 = [m0.x, m0.y]; okiKaeru(s === 'okiK' ? Math.pow(1.02, +v) : 1, s === 'okiR' ? +v * Math.PI / (v === '90' ? 180 : 360) : 0, m1); return okiKaku(); }
    else if (s === 'tsuNai') { $('syaWin').classList.remove('oki'); Z.te = null; Z.kotoba = ''; return tsugi(); }
    obi(); kaku(); migi(); if (s === 'kami' && v === 'ta') { var i = document.querySelector('#syaWin [data-i=t0]'); if (i) { i.focus(); i.select(); } }
  }
  async function ireru() {
    var z = Z, r = kekka(); if (!r) { shirase(); var i = document.querySelector('#syaWin [data-i=' + (z.mode === 'waku' ? 'w0' : 't0') + ']'); if (i && C.totsu(KK())) i.focus(); return; }
    z.no++; isogi('図面にしています…'); await matsu();
    try {
      // 細かさは写真に合わせる（写っている分より細かくしない）。iPad は1枚 約1600万画素まで
      var L = kasane(henkan(r, 1), r.w, r.h, true), m = Math.max.apply(null, L.map(function (l) { return l.mitsu; })); m = Math.min(m, 6000 / Math.max(r.w, r.h), Math.sqrt(16e6 / (r.w * r.h)));
      var W = Math.round(r.w * m), H = Math.round(r.h * m); L = kasane(henkan(r, m), W, H, true); var o = null;
      for (var n = 0; n < L.length; n++) {   // 大きい写真は1枚ずつ開いて、重ねたら閉じる
        var c = await root.NTSM_ZUMEN.gazoCanvas(L[n].p.bl), im = c.getContext('2d').getImageData(0, 0, c.width, c.height); c.width = c.height = 0;
        o = await C.egaku([{ im: im, H: L[n].H }], W, H, z.iro, function (f) { if (Z === z) shirase('図面にしています… ' + Math.round((n + f) / L.length * 90) + '%'); }, null, o); if (Z !== z) return;
      }
      c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(new ImageData(o.data, W, H), 0, 0); o = im = null;
      var b = await root.NTSM_ZUMEN.gazoKami(c, r.w, r.h); c.width = c.height = 0; if (Z === z) owaru({ bytes: b, scale: null, shashin: [r.w, r.h, z.L.length] });
    } catch (e) { if (Z === z) { isogi(); shirase('図面にできませんでした（' + e.message + '）', true); } }
  }
  function owaru(r) { if (!Z) return; var z = Z; Z = null; $('syaWin').remove(); root.removeEventListener('resize', hirogari); r = r || { yame: true }; r.tsukatta = z.tsukatta; z.owari(r); }

  async function naosu(file, nokori) {
    var p = await shashin(file); if (C.masshiro(p.im)) return root.NTSM_ZUMEN.pdfNi(file);   // スキャンした物・画面の写しは、直す所がないので今までどおり
    var k = ''; try { k = localStorage.getItem(OBO) || ''; } catch (e) { }
    return new Promise(function (ok) {
      Z = { owari: ok, L: [p], mode: 'kami', kami: KAMI.some(function (x) { return x[0] === k; }) ? k : 'A3', ta: [0, 0], wt: null, rot: 0, iro: 'shiro', era: -1, no: 0, retsu: [], nokori: (nokori || []).filter(gazoka), tsukatta: [], kotoba: '' };
      tsukuru(); matomeru().then(function () { sagasu(); obi(); kaku(); migi(); });
    });
  }
  root.NTSM_SHASHIN = { naosu: naosu, ima: function () { return Z; } };
})(window);
