/* 図面の読みこみ：画像・JWW・JWC・DXF・DWG を PDF に直す（2026-12-27 ユーザー「画像とCADデータも読み込めるようにして」「DWGも欲しい」「古いのも読めるといい」）
   入れたときに1枚の PDF に直してから使うので、拾い・保存・ドライブ・集計は PDF と同じに動く。元のファイルは変えない・残さない。
   - 全部この端末の中で直す（どこにも送らない）。ほかの人の部品は使っていない（HEIC だけ、ポータルの heic-to.js を使う）
   - NTSM_ZUMEN.pdfNi(file) → { bytes, scale 縮尺の分母（CAD だけ）, msg }。読めないときは日本語の文で throw
   - 図形はいったん「紙の上の mm」に直す：{k:'l' 線,p:[x,y…]} {k:'f' ぬり,p,h 穴あり} {k:'t' 字}
   - DWG の中身を読むのは dwg.js（自分で書いた。人の部品は GPL ばかりで、配るアプリに入れられない） */
(function (root) {
  'use strict';
  var MM = 72 / 25.4, PI = Math.PI;
  function hidoi(s) { throw new Error(s); }
  function f3(n) { var r = Math.round(n * 1000) / 1000; return String(r === 0 ? 0 : r); }
  function habaMoji(ch) { return (ch >= 0x20 && ch < 0x7f) || (ch >= 0xff61 && ch <= 0xff9f) ? 0.5 : 1; }   // 半角は半分
  function haba(s) { var w = 0; for (var i = 0; i < s.length; i++) w += habaMoji(s.charCodeAt(i)); return w; }

  // ---------------- PDF を作る ----------------
  function b(s) { var a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 255; return a; }
  async function chijimu(u8) {   // 圧縮（使えない端末ではそのまま）
    if (typeof CompressionStream === 'undefined') return null;
    try { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); } catch (e) { return null; }
  }
  async function pdfKaku(w, h, nakami, moji, gazo, so) {   // w・h は pt。nakami は中の命令（文字列の並び）。so＝レイヤの名前の並び（中の命令の /L0 /L1 … の順）
    var out = [], at = 0, ichi = [], put = function (x) { var u = typeof x === 'string' ? b(x) : x; out.push(u); at += u.length; };
    var obj = function (n, dic, st) { ichi[n] = at; put(n + ' 0 obj\n'); if (st) { put('<<' + dic + '/Length ' + st.length + '>>\nstream\n'); put(st); put('\nendstream'); } else put(dic); put('\nendobj\n'); };
    var naka = b(nakami.join('\n')), z = await chijimu(naka), cs = Object.keys(moji || {}).map(Number).sort(function (a, c) { return a - c; });
    put('%PDF-1.5\n%\xe2\xe3\xcf\xd3\n');
    so = so || []; var soN = so.map(function (x, i) { return (10 + i) + ' 0 R'; }).join(' ');   // レイヤ（PDF の「層」の決まりで書くので、ほかの PDF のソフトでも層として見える。2026-12-27）
    obj(1, '<</Type/Catalog/Pages 2 0 R' + (so.length ? '/OCProperties<</OCGs[' + soN + ']/D<</Order[' + soN + ']>>>>' : '') + '>>'); obj(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>');
    obj(3, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + f3(w) + ' ' + f3(h) + ']/Contents 4 0 R/Resources<<' + (cs.length ? '/Font<</F1 5 0 R>>' : '') + (gazo ? '/XObject<</G 6 0 R>>' : '') + (so.length ? '/Properties<<' + so.map(function (x, i) { return '/L' + i + ' ' + (10 + i) + ' 0 R'; }).join('') + '>>' : '') + '>>>>');
    obj(4, z ? '/Filter/FlateDecode' : '', z || naka);
    if (cs.length) {   // 字の形は入れない（端末の字で出す）。番号＝文字そのもの
      var hx = function (n) { return ('000' + n.toString(16)).slice(-4); }, map = [];
      for (var i = 0; i < cs.length; i += 100) { var g = cs.slice(i, i + 100); map.push(g.length + ' beginbfchar\n' + g.map(function (c) { return '<' + hx(c) + '><' + hx(c) + '>'; }).join('\n') + '\nendbfchar'); }
      obj(5, '<</Type/Font/Subtype/Type0/BaseFont/NTSM-Gothic/Encoding/Identity-H/DescendantFonts[7 0 R]/ToUnicode 8 0 R>>');
      obj(7, '<</Type/Font/Subtype/CIDFontType2/BaseFont/NTSM-Gothic/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor 9 0 R/DW 1000/W[32 126 500 65377 65439 500]>>');
      obj(8, '', b('/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CMapName /NTSM def\n/CMapType 2 def\n1 begincodespacerange\n<0000><FFFF>\nendcodespacerange\n' + map.join('\n') + '\nendcmap\nend\nend'));
      obj(9, '<</Type/FontDescriptor/FontName/NTSM-Gothic/Flags 4/FontBBox[0 -200 1000 900]/ItalicAngle 0/Ascent 880/Descent -120/CapHeight 700/StemV 80>>');
    }
    if (gazo) obj(6, '/Type/XObject/Subtype/Image/Width ' + gazo.w + '/Height ' + gazo.h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode', gazo.jpg);
    so.forEach(function (na, i) { var t = 'FEFF'; for (var j = 0; j < na.length; j++) t += ('000' + na.charCodeAt(j).toString(16)).slice(-4); obj(10 + i, '<</Type/OCG/Name<' + t + '>>>'); });
    var x = at, n = 10 + so.length; put('xref\n0 ' + n + '\n0000000000 65535 f \n');
    for (var k = 1; k < n; k++) put(ichi[k] == null ? '0000000000 65535 f \n' : ('000000000' + ichi[k]).slice(-10) + ' 00000 n \n');
    put('trailer\n<</Size ' + n + '/Root 1 0 R>>\nstartxref\n' + x + '\n%%EOF\n');
    var r = new Uint8Array(at), p = 0; out.forEach(function (u) { r.set(u, p); p += u.length; }); return r;
  }
  // 線の種類（mm）。0＝実線
  var SEN = [[], [1.2, .8], [2.5, 1], [5, 1.2], [6, 1, 1, 1], [10, 1.2, 1.2, 1.2], [6, 1, 1, 1, 1, 1], [10, 1.2, 1.2, 1.2, 1.2, 1.2], [.3, 1]];
  // 図形（紙の mm。左下が 0,0）→ PDF
  async function zuPdf(l, W, H) {
    var o = [f3(MM) + ' 0 0 ' + f3(MM) + ' 0 0 cm 1 J 1 j'], c = '', ch = '', w = -1, d = '', moji = {}, so = [], sn = {}, ima = null;
    var aru = {}; l.forEach(function (e) { if (e.so) aru[e.so] = 1; }); aru = Object.keys(aru).length > 1;   // 1つしか無いときは、分けても使い道が無い
    l.forEach(function (e) {
      var i, p = e.p, y = aru ? e.so || 'そのほか' : null;
      if (y !== ima) { if (ima != null) o.push('EMC'); if (y != null) { if (!Object.prototype.hasOwnProperty.call(sn, y)) { sn[y] = so.length; so.push(y); } o.push('/OC /L' + sn[y] + ' BDC'); } ima = y; }
      if (e.k === 'l') {
        if (p.length < 4) return;
        if (e.c !== c) o.push((c = e.c) + ' RG');
        if ((e.w || .13) !== w) o.push(f3(w = e.w || .13) + ' w');
        var dd = Array.isArray(e.d) ? e.d : SEN[e.d || 0] || [], ds = dd.map(f3).join(' '); if (ds !== d) o.push('[' + (d = ds) + '] 0 d');
        var s = f3(p[0]) + ' ' + f3(p[1]) + ' m'; for (i = 2; i < p.length; i += 2) s += ' ' + f3(p[i]) + ' ' + f3(p[i + 1]) + ' l'; o.push(s + ' S');
      } else if (e.k === 'f') {
        if (e.c !== ch) o.push((ch = e.c) + ' rg');
        o.push((e.h || [p]).map(function (q) { var s = f3(q[0]) + ' ' + f3(q[1]) + ' m'; for (var j = 2; j < q.length; j += 2) s += ' ' + f3(q[j]) + ' ' + f3(q[j + 1]) + ' l'; return s + ' h'; }).join(' ') + ' f*');
      } else {
        if (!(e.h > 0.05) || !e.t.trim()) return;
        if (e.c !== ch) o.push((ch = e.c) + ' rg');
        var hx = ''; for (i = 0; i < e.t.length; i++) { var u = e.t.charCodeAt(i); if (u < 32) u = 32; moji[u] = 1; hx += ('000' + u.toString(16)).slice(-4); }
        var ca = Math.cos(e.a), sa = Math.sin(e.a), m = e.m ? -1 : 1;
        o.push('BT /F1 ' + f3(e.h) + ' Tf ' + f3(Math.max(5, Math.min(800, 100 * e.r))) + ' Tz ' + [ca * m, sa * m, -sa, ca].map(function (n) { return n.toFixed(5); }).join(' ') + ' ' + f3(e.x) + ' ' + f3(e.y) + ' Tm <' + hx + '> Tj ET');
      }
    });
    if (ima != null) o.push('EMC');
    return pdfKaku(W * MM, H * MM, o, moji, null, so);
  }
  // はみ出しと置き場所：遠くに1つだけ離れた点などで図面が豆つぶにならないよう、ほとんどの図形がある所を紙にする
  function hani(l) {
    var B = l.map(function (e) {
      if (e.k === 't') { var L = haba(e.t) * e.h * e.r, ca = Math.cos(e.a), sa = Math.sin(e.a), X = [0, L * ca, -e.h * sa, L * ca - e.h * sa], Y = [0, L * sa, e.h * ca, L * sa + e.h * ca]; return [e.x + Math.min.apply(null, X), e.y + Math.min.apply(null, Y), e.x + Math.max.apply(null, X), e.y + Math.max.apply(null, Y)]; }
      var r = [1 / 0, 1 / 0, -1 / 0, -1 / 0], p = e.p; for (var i = 0; i < p.length; i += 2) { if (p[i] < r[0]) r[0] = p[i]; if (p[i + 1] < r[1]) r[1] = p[i + 1]; if (p[i] > r[2]) r[2] = p[i]; if (p[i + 1] > r[3]) r[3] = p[i + 1]; } return r;
    });
    var ok = B.map(function (r) { return r.every(isFinite); }), g = B.filter(function (r, i) { return ok[i]; }); if (!g.length) return null;
    var jun = function (f) { return g.map(f).sort(function (a, c) { return a - c; }); }, q = function (a, t) { return a[Math.min(a.length - 1, Math.max(0, t > .5 ? Math.floor((a.length - 1) * t) : Math.ceil((a.length - 1) * t)))]; };
    var xs = jun(function (r) { return (r[0] + r[2]) / 2; }), ys = jun(function (r) { return (r[1] + r[3]) / 2; });
    var x0 = q(xs, .01), x1 = q(xs, .99), y0 = q(ys, .01), y1 = q(ys, .99), s = Math.max(x1 - x0, y1 - y0) * 1.5 + 1e-9, R = [1 / 0, 1 / 0, -1 / 0, -1 / 0], soto = 0;
    B.forEach(function (r, i) {
      if (!ok[i]) { soto++; return; }
      if (g.length > 20 && (r[0] < x0 - s || r[2] > x1 + s || r[1] < y0 - s || r[3] > y1 + s)) { ok[i] = false; soto++; return; }
      R[0] = Math.min(R[0], r[0]); R[1] = Math.min(R[1], r[1]); R[2] = Math.max(R[2], r[2]); R[3] = Math.max(R[3], r[3]);
    });
    return { r: R, l: l.filter(function (e, i) { return ok[i]; }), soto: soto };
  }
  function ugokasu(l, dx, dy, k) {   // 動かして k 倍
    l.forEach(function (e) {
      var f = function (p) { for (var i = 0; i < p.length; i += 2) { p[i] = (p[i] + dx) * k; p[i + 1] = (p[i + 1] + dy) * k; } };
      if (e.k === 't') { e.x = (e.x + dx) * k; e.y = (e.y + dy) * k; e.h *= k; } else if (e.h) e.h.forEach(f); else f(e.p);
      if (Array.isArray(e.d)) e.d = e.d.map(function (n) { return n * k; });
    });
  }
  function mawari(a) { a %= 2 * PI; return a <= 1e-9 ? a + 2 * PI : a; }   // 0〜1回り
  // 円・だ円の弧 → 折れ線。rx・ry は半径、tilt は傾き、a0 から sw だけ回る
  function ko(cx, cy, rx, ry, tilt, a0, sw) {
    var n = Math.max(4, Math.min(96, Math.ceil(Math.abs(sw) / (PI / 24)))), p = [], ct = Math.cos(tilt), st = Math.sin(tilt);
    for (var i = 0; i <= n; i++) { var a = a0 + sw * i / n, x = rx * Math.cos(a), y = ry * Math.sin(a); p.push(cx + x * ct - y * st, cy + x * st + y * ct); }
    return p;
  }

  // ---------------- JWW（Jw_cad） ----------------
  // 紙の大きさ（mm）。番号は Jw_cad の決まり
  var KAMI = { 0: [1189, 841], 1: [841, 594], 2: [594, 420], 3: [420, 297], 4: [297, 210], 8: [1682, 1189], 9: [2378, 1682], 10: [3364, 2378], 11: [4756, 3364], 12: [10000, 7071], 13: [50000, 35355], 14: [100000, 70711] };
  var JIRO = { 1: '0 .5 .65', 2: '0 0 0', 3: '0 .5 0', 4: '.55 .48 0', 5: '.75 0 .75', 6: '0 0 .9', 7: '0 .45 .45', 8: '.85 0 0', 9: '.55 .55 .55' };
  function jww(u8) {
    var dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), at = 8, sj = new TextDecoder('shift_jis'), u16 = new TextDecoder('utf-16le');
    if (String.fromCharCode.apply(null, u8.subarray(0, 8)) !== 'JwwData.') hidoi('Jw_cad のファイルではありません');
    var W = function () { var v = dv.getUint16(at, true); at += 2; return v; }, D = function () { var v = dv.getUint32(at, true); at += 4; return v; }, F = function () { var v = dv.getFloat64(at, true); at += 8; return v; };
    var S = function () {
      var n = u8[at++], uni = false;
      if (n === 255) { n = W(); if (n === 0xfffe) { uni = true; n = u8[at++]; if (n === 255) n = W(); } if (n === 0xffff) n = D(); }
      if (uni) n *= 2; var s = (uni ? u16 : sj).decode(u8.subarray(at, at + n)); at += n; return s.replace(/\0+$/, '');
    };
    var ver = D(); S(); var kami = D(); D(); var gl = [];
    for (var i = 0; i < 16; i++) { var g = { st: D(), wl: D(), s: F(), pr: D(), l: [] }; for (var j = 0; j < 16; j++) { g.l.push(D()); D(); } gl.push(g); }
    // レイヤの名前（16×16）とグループの名前（16）。頭の決まった所の続きにある。形が合わない版では番号だけにする
    var ln = null, a0 = at; try { (function () {
      var na = [], i; at += 14 * 4 + 5 * 4 + 4 + 4 + 16 + 8 + 4 + 4 + 8 + 16 + 16;
      for (i = 0; i < 272; i++) { if (at >= u8.length) throw 0; var t = S(); if (t.length > 80 || /[\u0000-\u001f\ufffd]/.test(t)) throw 0; na.push(t.trim()); }
      ln = na;
    })(); } catch (e) { ln = null; }
    at = a0; var so = function (e) { var g = e.gl & 15, l = e.l & 15, h = function (n) { return n.toString(16).toUpperCase(); }, a = ln && ln[256 + g], b = ln && ln[g * 16 + l]; return h(g) + '-' + h(l) + (a || b ? ' ' + [a, b].filter(Boolean).join(' ') : ''); };
    // 図形の並びの頭：初めて出てくる「CData…」の印。その前に個数がある
    var p = at, end = u8.length - 12;
    for (; p < end; p++) if (u8[p] === 255 && u8[p + 1] === 255 && u8[p + 5] === 0 && u8[p + 4] < 20 && u8[p + 6] === 67 && u8[p + 7] === 68 && u8[p + 8] === 97 && u8[p + 9] === 116 && u8[p + 10] === 97) break;
    if (p >= end) hidoi('図面の中に、線や字がありません');
    var c0 = dv.getUint16(p - 2, true), kosu = c0;
    if (p >= 6 && dv.getUint16(p - 6, true) === 0xffff && c0 < 0x100) kosu = dv.getUint32(p - 4, true);
    at = p;
    var ban = 1, na = {};   // MFC の書き方：型と物に通し番号が付き、2回目からの型は番号で指す
    var moto = function () { var e = { g: D(), st: u8[at++], c: W() }; if (ver >= 351) W(); e.l = W(); e.gl = W(); e.f = W(); return e; };
    var sen = function (e) { e.t = 'sen'; e.v = [F(), F(), F(), F()]; return e; };
    var ten = function (e) { e.t = 'ten'; e.v = [F(), F()]; e.kari = D(); if (e.st === 100) { e.code = D(); e.a = F(); e.b = F(); } return e; };
    var moj = function (e) { e.t = 'moji'; e.v = [F(), F(), F(), F()]; D(); e.sx = F(); e.sy = F(); F(); e.a = F(); S(); e.s = S(); return e; };
    var YOMI = {
      CDataSen: function () { return sen(moto()); },
      CDataEnko: function () { var e = moto(); e.t = 'enko'; e.v = [F(), F(), F(), F(), F(), F(), F()]; e.zen = D(); return e; },
      CDataTen: function () { return ten(moto()); },
      CDataMoji: function () { return moj(moto()); },
      CDataSunpou: function () { var e = moto(); e.t = 'sun'; e.n = [sen(moto()), moj(moto())]; if (ver >= 420) { W(); e.n.push(sen(moto()), sen(moto())); for (var i = 0; i < 4; i++) e.n.push(ten(moto())); } return e; },
      CDataSolid: function () { var e = moto(); e.t = 'sol'; e.v = [F(), F(), F(), F(), F(), F(), F(), F()]; if (e.c === 10) e.rgb = D(); return e; },
      CDataBlock: function () { var e = moto(); e.t = 'blk'; e.v = [F(), F(), F(), F(), F()]; e.no = D(); return e; },
      CDataList: function () { var e = moto(); e.t = 'def'; e.no = D(); D(); D(); e.na = S(); e.n = narabi(); return e; }
    };
    function mono() {
      var t = W(), big = false, k;
      if (t === 0x7fff) { t = D(); big = true; }
      if (t === 0xffff) { W(); var n = W(); k = String.fromCharCode.apply(null, u8.subarray(at, at + n)); at += n; na[ban++] = k; }
      else k = na[big ? t & 0x7fffffff : t & 0x7fff];
      if (!YOMI[k]) hidoi('ファイルの途中のデータがこわれています。Jw_cad で開けるか確かめて、保存し直してから入れてください');
      ban++; return YOMI[k]();
    }
    function narabi(n) { if (n == null) { n = W(); if (n === 0xffff) n = D(); } var l = []; while (n-- > 0) l.push(mono()); return l; }
    var l = narabi(kosu), defs = {};
    try { narabi().forEach(function (d) { defs[d.no] = d; }); } catch (e) { if (l.some(function (x) { return x.t === 'blk'; })) hidoi('まとめた図形（ブロック）を読めませんでした'); }
    // 図形 → 紙の mm（まん中が 0,0）
    var z = [], kazu = {}, V = function (e) { var g = gl[e.gl & 15]; return !(g && (g.st === 0 || g.l[e.l & 15] === 0)); };
    var iro = function (e) { return JIRO[e.c] || '0 0 0'; }, sst = function (e) { return e.st >= 2 && e.st <= 9 ? [0, 0, 8, 1, 2, 4, 5, 6, 7, 1][e.st] || 1 : 0; };
    function dasu(e, M, fuka) {
      if (fuka > 8) return;
      var P = function (x, y) { return [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]]; }, Q = function (p) { var r = []; for (var i = 0; i < p.length; i += 2) { var q = P(p[i], p[i + 1]); r.push(q[0], q[1]); } return r; }, v = e.v;
      if (e.t === 'sen') z.push({ k: 'l', p: Q(v), c: iro(e), d: sst(e) });
      else if (e.t === 'enko') z.push({ k: 'l', p: Q(ko(v[0], v[1], v[2], v[2] * v[6], v[5], e.zen ? 0 : v[3], e.zen ? 2 * PI : v[4])), c: iro(e), d: sst(e) });
      else if (e.t === 'ten') { if (!e.kari && e.st !== 100) { var q = P(v[0], v[1]); z.push({ k: 'f', p: ko(q[0], q[1], .25, .25, 0, 0, 2 * PI), c: iro(e) }); } }
      else if (e.t === 'moji') {
        if (/^\^@BM/.test(e.s)) return;   // はめこんだ画像の名前（画像は別のファイル）
        var s = e.s, a = P(v[0], v[1]), c = P(v[2], v[3]), L = Math.hypot(c[0] - a[0], c[1] - a[1]), k = Math.hypot(M[2], M[3]), w = haba(s), kaku = e.a * PI / 180 + Math.atan2(M[1], M[0]);
        if (w) z.push({ k: 't', x: a[0], y: a[1], h: e.sy * k, r: L > 0.01 ? L / (w * e.sy * k) : e.sx / (e.sy || 1), a: L > 0.01 ? Math.atan2(c[1] - a[1], c[0] - a[0]) : kaku, t: s, c: iro(e) });
      }
      else if (e.t === 'sun') e.n.forEach(function (x) { dasu(x, M, fuka + 1); });
      else if (e.t === 'sol') {
        var cc = e.rgb != null ? [e.rgb & 255, e.rgb >> 8 & 255, e.rgb >> 16 & 255].map(function (n) { return f3(n / 255); }).join(' ') : iro(e);
        if (e.st >= 101) { if (e.st === 101) { var kp = ko(v[0], v[1], v[2], v[2] * (v[3] || 1), v[4], v[7] === 100 ? 0 : v[5], v[7] === 100 ? 2 * PI : v[6]); if (v[7] !== 100 && v[7] !== 5) kp.push(v[0], v[1]); z.push({ k: 'f', p: Q(kp), c: cc }); } }
        else z.push({ k: 'f', p: Q([v[0], v[1], v[4], v[5], v[6], v[7], v[2], v[3]]), c: cc });
      }
      else if (e.t === 'blk') {
        var d = defs[e.no]; if (!d) return; var ca = Math.cos(v[4]), sa = Math.sin(v[4]), o = P(v[0], v[1]), a1 = M[0] * ca + M[2] * sa, b1 = M[1] * ca + M[3] * sa, c1 = -M[0] * sa + M[2] * ca, d1 = -M[1] * sa + M[3] * ca;
        var N = [a1 * v[2], b1 * v[2], c1 * v[3], d1 * v[3], o[0], o[1]]; d.n.forEach(function (x) { dasu(x, N, fuka + 1); });
      }
    }
    l.forEach(function (e) { if (!V(e)) return; var z0 = z.length, y = so(e); dasu(e, [1, 0, 0, 1, 0, 0], 0); for (; z0 < z.length; z0++) z[z0].so = y; if (e.t !== 'moji') { var s = gl[e.gl & 15].s; kazu[s] = (kazu[s] || 0) + 1; } });
    return Object.assign(shakudo(kazu), { l: z, kami: KAMI[kami], ver: ver, n: l.length });
  }
  // ---------------- JWC（古い Jw_cad。DOS のころの形） ----------------
  // 並びの説明は見つからないので、手元の本物88件と、同じ図面の JWW 約40組を突き合わせて調べた（2026-12-27）
  // 頭（字）→ 縮尺の表（0x705）→ 線22バイト・円32バイト・文字24バイト → 文字の中身（0で区切る）→ 点12バイト。長さは「紙の幅＝518」。まん中が 259
  // どのレイヤをかくしていたかの印は分かっていないので、全部のレイヤを出す
  function jwc(u8) {
    if (String.fromCharCode.apply(null, u8.subarray(0, 13)) !== 'jw_cad(c)data') hidoi('古い Jw_cad のファイル（JWC）ではありません');
    var dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), F = function (a) { return dv.getFloat32(a, true); }, sj = new TextDecoder('shift_jis');
    var hd = String.fromCharCode.apply(null, u8.subarray(0xc7, 0x180)).split(',').map(Number), nl = hd[0], na = hd[1], nt = hd[2], np = hd[3], kami = KAMI[hd[11]] || KAMI[1], KOW = 'ファイルがこわれているか、途中で切れています';
    if (![nl, na, nt, np].every(function (n) { return n >= 0 && n < 1e7; })) hidoi(KOW);
    var ten = [0x955, 0x975].map(function (s) {   // 図形の始まりは2通り。円と文字の並びが筋の通る方（ずれた数を数える）
      var a = s + nl * 22, t = a + na * 32, i, m = Math.min(na, 500), n = Math.min(nl, 500), bad = 0; if (t + nt * 24 > u8.length) return 1;
      for (i = 0; i < m; i++, a += 32) if (!(F(a + 8) >= 0 && F(a + 8) < 1e6) || !(Math.abs(F(a)) < 1e6) || Math.abs(dv.getInt32(a + 14, true)) > 361 * 65536 || Math.abs(dv.getInt32(a + 18, true)) > 361 * 65536) bad++;
      for (i = 0; i < n; i++) if (![0, 4, 8, 12].every(function (k) { return Math.abs(F(s + i * 22 + k)) < 1e6; }) || u8[s + i * 22 + 16] > 9) bad++;
      if (nt && dv.getUint16(t + 16, true)) bad += (m + n) / 2 + 1; return bad / (m + n + 1);
    }), at = ten[0] <= ten[1] ? 0x955 : 0x975; if (Math.min(ten[0], ten[1]) > .1) hidoi(KOW);
    var K = kami[0] / 518, cy = 259 * kami[1] / kami[0], X = function (a) { return (F(a) - 259) * K; }, Y = function (a) { return (F(a) - cy) * K; }, z = [], kazu = {}, i, sc = [];
    for (i = 0; i < 16; i++) sc.push(at === 0x975 ? F(0x705 + i * 4) : dv.getUint16(0x705 + i * 2, true));
    var iro = function (a) { return JIRO[u8[a + 1]] || '0 0 0'; }, sen = function (a) { return [0, 0, 8, 1, 2, 4, 5, 6, 7, 1][u8[a]] || 0; }, ys = function (a) { var g = u8[a + 2]; return (g >> 4).toString(16).toUpperCase() + '-' + (g & 15).toString(16).toUpperCase(); }, kazo = function (a) { var s = sc[u8[a + 2] >> 4]; if (s > 0) kazu[s] = (kazu[s] || 0) + 1; };
    for (i = 0; i < nl; i++, at += 22) { z.push({ k: 'l', p: [X(at), Y(at + 4), X(at + 8), Y(at + 12)], c: iro(at + 16), d: sen(at + 16), so: ys(at + 16) }); kazo(at + 16); }
    for (i = 0; i < na; i++, at += 32) {
      var r = F(at + 8) * K, d = PI / 180 / 65536, a0 = dv.getInt32(at + 14, true) * d, a1 = dv.getInt32(at + 18, true) * d - a0; while (a1 <= 1e-6) a1 += 2 * PI;
      z.push({ k: 'l', p: ko(X(at), Y(at + 4), r, r * dv.getUint16(at + 12, true) / 10000, dv.getInt32(at + 22, true) * d, a0, a1), c: iro(at + 26), d: sen(at + 26), so: ys(at + 26) }); kazo(at + 26);
    }
    for (var q = at + nt * 24, i2 = 0; i2 < nt; i2++, at += 24) {
      var e = q; while (e < u8.length && u8[e]) e++; var s = sj.decode(u8.subarray(q, e)), w = haba(s), x = X(at), y = Y(at + 4), dx = X(at + 8) - x, dy = Y(at + 12) - y, L = Math.hypot(dx, dy); q = e + 1;
      var h = dv.getUint16(0x6db + (u8[at + 20] - 1) * 2, true) / 10; if (!(h > .3 && h < 200)) h = w ? L / w : 3;
      if (w) z.push({ k: 't', x: x, y: y, h: h, r: L > .01 ? L / (w * h) : 1, a: L > .01 ? Math.atan2(dy, dx) : 0, t: s, c: '0 0 0', so: ys(at + 19) });
    }
    for (i = 0; i < np && q + 12 <= u8.length; i++, q += 12) z.push({ k: 'f', p: ko(X(q), Y(q + 4), .25, .25, 0, 0, 2 * PI), c: iro(q + 8), so: ys(q + 8) });
    return Object.assign(shakudo(kazu), { l: z, kami: kami, n: z.length });
  }
  function shakudo(kazu) {   // 縮尺：いちばん多く使っている物。図面の枠だけ 1/1 の図面が多いので、ほかの縮尺があれば 1/1 は選ばない
    var ks = Object.keys(kazu).map(Number).filter(function (s) { return s > 0; }).sort(function (a, c) { return kazu[c] - kazu[a]; }), zen = ks.reduce(function (a, s) { return a + kazu[s]; }, 0);
    ks = ks.filter(function (s) { return kazu[s] > zen * .03; }); if (ks.length > 1 && ks.some(function (s) { return s !== 1; })) ks = ks.filter(function (s) { return s !== 1; });
    return { scale: ks[0] || null, hoka: ks.slice(1) };
  }
  async function jwwPdf(u8) { return jwPdf(jww(u8)); }
  async function jwPdf(r) {
    var h = hani(r.l); if (!h) hidoi('図面の中に、出せる線や字がありません（レイヤが全部かくれています）');
    var k = r.kami || [841, 594], R = h.r, x0 = -k[0] / 2, y0 = -k[1] / 2, W = k[0], H = k[1];
    // 紙からはみ出した図形も見えるように広げる。紙よりずっと小さい・無い ときは図形に合わせる
    var a = Math.min(x0, R[0] - 5), c = Math.min(y0, R[1] - 5), e = Math.max(x0 + W, R[2] + 5), g = Math.max(y0 + H, R[3] + 5); if (W > 5000) { a = R[0] - 5; c = R[1] - 5; e = R[2] + 5; g = R[3] + 5; }
    ugokasu(h.l, -a, -c, 1);
    // 紙の外にも図形があるときは、開いたとき・「全体」で紙の所を出す（もう一度「全体」で全部）
    var naka = h.l.filter(function (q) { var x = q.k === 't' ? q.x : q.p[0], y = q.k === 't' ? q.y : q.p[1]; return x >= x0 - a && x <= x0 + W - a && y >= y0 - c && y <= y0 + H - c; }).length;
    var hiro = (e - a) * (g - c) > W * H * 1.15 && naka > h.l.length * .1;
    return { bytes: await zuPdf(h.l, e - a, g - c), scale: r.scale, hoka: r.hoka, soto: h.soto, w: e - a, h: g - c, n: h.l.length, mado: hiro ? [x0 - a, (g - c) - (y0 + H - c), W, H].map(function (v) { return Math.round(v * MM * 10) / 10; }) : null, cad: ['紙', a, g, MM] };
  }

  // ---------------- DXF ----------------
  function iroAci(n) {   // AutoCAD の色番号。白い紙で見えるように、うすい色は濃くする
    var t = { 1: [255, 0, 0], 2: [150, 130, 0], 3: [0, 135, 0], 4: [0, 135, 160], 5: [0, 0, 255], 6: [200, 0, 200], 7: [0, 0, 0], 8: [110, 110, 110], 9: [140, 140, 140] }[n];
    if (!t) {
      if (n >= 250) { var y = Math.min(150, (n - 250) * 32); t = [y, y, y]; }
      else { var hu = (Math.floor(n / 10) - 1) * 15, v = [1, .65, .5, .3, .15][Math.floor(n % 10 / 2)], sa = n % 2 ? .5 : 1, f = function (k) { var x = (k + hu / 60) % 6; return 255 * v * (1 - sa * Math.max(0, Math.min(1, Math.min(x, 4 - x)))); }; t = [f(5), f(3), f(1)]; }
    }
    return koku(t);
  }
  function koku(t) { var y = .3 * t[0] + .59 * t[1] + .11 * t[2]; if (y > 160) t = y > 235 && Math.max.apply(null, t) - Math.min.apply(null, t) < 40 ? [0, 0, 0] : t.map(function (x) { return x * 130 / y; }); return t.map(function (x) { return f3(Math.min(255, x) / 255); }).join(' '); }
  function moKa(s) {   // DXF の字の決まり
    return s.replace(/\\U\+([0-9A-Fa-f]{4})/g, function (m, h) { return String.fromCharCode(parseInt(h, 16)); }).replace(/%%[cC]/g, 'φ').replace(/%%[dD]/g, '°').replace(/%%[pP]/g, '±').replace(/%%[uUoOkK]/g, '').replace(/%%%/g, '%').replace(/%%(\d{3})/g, function (m, n) { return String.fromCharCode(+n); });
  }
  function mtext(s) {
    return moKa(s.replace(/\\\\/g, '\u0001').replace(/\\P|\\X/g, '\n').replace(/\\~/g, ' ').replace(/\\S([^;]*);/g, function (m, x) { return x.replace(/[#^]/g, '/'); }).replace(/\\U\+/g, '\u0002').replace(/\\[ACHQTWFfpc][^;\\]*;/g, '').replace(/\\[LlOoKkN]/g, '').replace(/\\([{}])/g, function (m, x) { return x === '{' ? '\u0003' : '\u0004'; }).replace(/[{}]/g, '').replace(/\u0002/g, '\\U+')).replace(/\u0001/g, '\\').replace(/\u0003/g, '{').replace(/\u0004/g, '}');
  }
  function dxf(u8) { return egaku(dxfYomu(u8)); }
  function dwg(u8) { return egaku((root.NTSM_DWG || require('./dwg.js')).yomu(u8)); }
  function dxfYomu(u8) {
    var head = new TextDecoder('latin1').decode(u8.subarray(0, 40000));
    if (/^AutoCAD Binary DXF/.test(head)) hidoi('字で書かれていない DXF（バイナリ）は読めません。CAD で「ASCII」の DXF にして書き出してください');
    if (!/^\s*(0|999)\r?\n/.test(head)) hidoi('DXF の形になっていません');
    var ac = +((head.match(/\$ACADVER\s+1\s+AC(\d+)/) || [])[1] || 0), cp = (head.match(/\$DWGCODEPAGE\s+3\s+(\S+)/) || [])[1] || '', tx = null;
    if (ac >= 1021 || !ac || /utf/i.test(cp)) try { tx = new TextDecoder('utf-8', { fatal: true }).decode(u8); } catch (e) { }
    if (tx == null) tx = new TextDecoder(/125[0-9]/.test(cp) && !/932/.test(cp) ? 'windows-' + cp.match(/125\d/)[0] : 'shift_jis').decode(u8);
    // 字づら → 図形の並び
    var i = 0, N = tx.length, cd, va;
    function gyo() { var e = tx.indexOf('\n', i), s; if (e < 0) { s = tx.slice(i); i = N + 1; } else { s = tx.slice(i, tx.charCodeAt(e - 1) === 13 ? e - 1 : e); i = e + 1; } return s; }
    var kowa = 0;   // こわれた所（番号の行が番号でない）は、番号の行が出るまで飛ばす
    function tsugi() { for (;;) { if (i >= N) return false; var s = gyo(); if (/^\s*-?\d+\s*$/.test(s)) { cd = parseInt(s, 10); break; } if (s.trim()) kowa++; } va = gyo(); return true; }
    var hen = {}, lay = {}, lt = {}, sty = {}, blk = {}, ent = [], sec = '', cur = null, B = null, hv = '';
    var KOTEI = { SECTION: 1, ENDSEC: 1, TABLE: 1, ENDTAB: 1, EOF: 1 };
    while (tsugi()) {
      if (cd === 0) {
        var t = va.trim(); cur = null;
        if (t === 'SECTION') { tsugi(); sec = va.trim(); continue; }
        if (KOTEI[t]) { if (t === 'ENDSEC') sec = ''; continue; }
        if (sec === 'TABLES' || sec === 'BLOCKS' || sec === 'ENTITIES') cur = { t: t, c: [], v: [] };
        if (sec === 'TABLES') { if (t === 'LAYER' || t === 'LTYPE') (t === 'LAYER' ? lay : lt)['#' + i] = cur; else cur = null; }
        else if (sec === 'BLOCKS') { if (t === 'BLOCK') { B = cur; B.n = []; blk['#' + i] = B; } else if (t === 'ENDBLK') { cur = B = null; } else if (B) B.n.push(cur); }
        else if (sec === 'ENTITIES') ent.push(cur);
      } else if (sec === 'HEADER') { if (cd === 9) hv = va.trim(); else if (!(hv in hen)) hen[hv] = va.trim(); }
      else if (cur) { cur.c.push(cd); cur.v.push(va); }
    }
    return { hen: hen, lay: lay, lt: lt, blk: blk, ent: ent, ver: ac, kowa: kowa };
  }
  // DXF・DWG の部品の並び → 図形（番号は DXF の決まり）
  function egaku(D) {
    var hen = D.hen, lay = D.lay, lt = D.lt, blk = D.blk, ent = D.ent, kowa = D.kowa;
    var G = function (e, c, d) { var k = e.c.indexOf(c); return k < 0 ? d : e.v[k]; }, n = function (e, c, d) { var k = e.c.indexOf(c), x = k < 0 ? NaN : parseFloat(e.v[k]); return isNaN(x) ? d || 0 : x; };
    var na = function (o) { var r = {}; Object.keys(o).forEach(function (k) { r[(G(o[k], 2, '') || '').trim().toUpperCase()] = o[k]; }); return r; };
    lay = na(lay); lt = na(lt); blk = na(blk);
    Object.keys(lay).forEach(function (k) { var e = lay[k], c = n(e, 62, 7), tc = G(e, 420); lay[k] = { off: c < 0 || (n(e, 70) & 1) === 1, c: tc != null ? rgb(+tc) : iroAci(Math.abs(c)), lt: (G(e, 6, '') || '').trim().toUpperCase() }; });
    function rgb(x) { return koku([x >> 16 & 255, x >> 8 & 255, x & 255]); }
    var LTS = parseFloat(hen.$LTSCALE) || 1; Object.keys(lt).forEach(function (k) { lt[k] = lt[k].c.reduce(function (a, c, i) { if (c === 49) a.push(parseFloat(lt[k].v[i]) || 0); return a; }, []); });
    var z = [], nai = {}, kosu = 0;
    function kakeru(M, m) { return [M[0] * m[0] + M[2] * m[1], M[1] * m[0] + M[3] * m[1], M[0] * m[2] + M[2] * m[3], M[1] * m[2] + M[3] * m[3], M[0] * m[4] + M[2] * m[5] + M[4], M[1] * m[4] + M[3] * m[5] + M[5]]; }
    function ten2(e, a, c) { var l = []; for (var i = 0; i < e.c.length; i++) if (e.c[i] === a) l.push([parseFloat(e.v[i]) || 0, 0]); else if (e.c[i] === c && l.length) l[l.length - 1][1] = parseFloat(e.v[i]) || 0; return l; }
    function fukuro(p, q, bu, r) {   // ふくらみ（bulge）のある辺
      if (!bu) { r.push(q[0], q[1]); return; }
      var t = 4 * Math.atan(bu), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); if (L < 1e-12) return; var R = L / 2 / Math.sin(t / 2), h = R * Math.cos(t / 2), cx = (p[0] + q[0]) / 2 - dy / L * h, cy = (p[1] + q[1]) / 2 + dx / L * h;
      var a = ko(cx, cy, Math.abs(R), Math.abs(R), 0, Math.atan2(p[1] - cy, p[0] - cx), t); for (var i = 2; i < a.length; i++) r.push(a[i]);
    }
    function tsunagu(ps, bs, toji) { var r = [ps[0][0], ps[0][1]]; for (var i = 1; i < ps.length; i++) fukuro(ps[i - 1], ps[i], bs[i - 1], r); if (toji && ps.length > 1) fukuro(ps[ps.length - 1], ps[0], bs[ps.length - 1], r); return r; }
    function spline(deg, kn, cp, w) {   // de Boor
      var r = [], m = cp.length; if (kn.length < m + deg + 1 || m < 2) { cp.forEach(function (p) { r.push(p[0], p[1]); }); return r; }
      var a = kn[deg], z1 = kn[m], N = Math.min(400, Math.max(16, m * 6));
      for (var s = 0; s <= N; s++) {
        var u = a + (z1 - a) * s / N, k = deg; while (k < m - 1 && u >= kn[k + 1]) k++;
        var d = []; for (var j = 0; j <= deg; j++) { var q = cp[k - deg + j], ww = w[k - deg + j] || 1; d.push([q[0] * ww, q[1] * ww, ww]); }
        for (var g = 1; g <= deg; g++) for (j = deg; j >= g; j--) { var i0 = k - deg + j, bb = kn[i0 + deg - g + 1] - kn[i0], al = bb ? (u - kn[i0]) / bb : 0; d[j] = d[j].map(function (x, y) { return (1 - al) * d[j - 1][y] + al * x; }); }
        r.push(d[deg][0] / d[deg][2], d[deg][1] / d[deg][2]);
      }
      return r;
    }
    function hatch(e, Q, c) {   // ぬりつぶしだけ出す（模様は出さない）
      if (!n(e, 70)) return; var k = e.c.indexOf(91), C = e.c, V = function () { return parseFloat(e.v[k++]) || 0; }, made = [], np = V.call(null, k); if (k < 1) return;
      var toru = function (c) { while (k < C.length && C[k] !== c) k++; return V(); };
      for (var p = 0; p < np && k < C.length; p++) {
        var fl = toru(92), r = [], i;
        if (fl & 2) { var hb = toru(72); toru(73); var m = toru(93), ps = [], bs = []; for (i = 0; i < m; i++) { ps.push([toru(10), toru(20)]); if (hb && C[k] === 42) bs.push(V()); else bs.push(0); } if (ps.length) r = tsunagu(ps, bs, true); }
        else {
          var ne = toru(93); for (i = 0; i < ne; i++) {
            var ty = toru(72), x = toru(10), y = toru(20), a, bb, ccw;
            if (ty === 1) r.push(x, y, toru(11), toru(21));
            else if (ty === 2) { var ra = toru(40); a = toru(50) * PI / 180; bb = toru(51) * PI / 180; ccw = toru(73); var sw = bb - a; if (sw <= 0) sw += 2 * PI; r.push.apply(r, ko(x, y, ra, ra, 0, ccw ? a : -a, ccw ? sw : -sw)); }
            else if (ty === 3) { var mx = toru(11), my = toru(21), ri = toru(40); a = toru(50) * PI / 180; bb = toru(51) * PI / 180; ccw = toru(73); var se = bb - a; if (se <= 0) se += 2 * PI; var ma = Math.hypot(mx, my); r.push.apply(r, ko(x, y, ma, ma * ri, Math.atan2(my, mx), ccw ? a : -a, ccw ? se : -se)); }
            else return;
          }
        }
        if (r.length >= 6) made.push(Q(r));
      }
      if (made.length) z.push({ k: 'f', p: [].concat.apply([], made), h: made, c: c });
    }
    function moji(e, M, c, x, y, h, wf, a, t, ha, va2, L2) {   // 1行の字。ha 0左1中2右、va2 0下 1中 2上
      if (!t.trim() || !(h > 0)) return;
      var hh = h * 1.2, w = haba(t) * hh * wf, r = wf; if (L2 > 0 && w > 0) { r = wf * L2 / w; w = L2; }
      var dx = -w * [0, .5, 1][ha], dy = -h * [0, .45, 1][va2], ca = Math.cos(a), sa = Math.sin(a), X = x + dx * ca - dy * sa, Y = y + dx * sa + dy * ca;
      var ux = M[0] * ca + M[2] * sa, uy = M[1] * ca + M[3] * sa, vx = -M[0] * sa + M[2] * ca, vy = -M[1] * sa + M[3] * ca, su = Math.hypot(ux, uy), sv = Math.hypot(vx, vy); if (!su || !sv) return;
      if (ux * vy - uy * vx < 0) { X += w * ca; Y += w * sa; ux = -ux; uy = -uy; }   // 裏返しに置いたブロックの字は、読める向きにする
      z.push({ k: 't', x: M[0] * X + M[2] * Y + M[4], y: M[1] * X + M[3] * Y + M[5], h: hh * sv, r: r * su / sv, a: Math.atan2(uy, ux), t: t, c: c });
    }
    function dasu(e, M, oya, fuka, list, idx) {
      var ln = (G(e, 8, '0') || '0').trim().toUpperCase(), la = lay[ln === '0' && oya.la ? oya.la : ln] || { c: '0 0 0', lt: '' };
      if (la.off || n(e, 60) === 1) return;
      var z0 = z.length, yn = ln === '0' && oya.la ? oya.la : ln, yk = e.t !== 'INSERT' && e.t !== 'DIMENSION' && e.t !== 'ACAD_TABLE'; try {
      if (++kosu > 3e6) hidoi('図形が多すぎて読めません');
      var ci = n(e, 62, 256), tc = G(e, 420), c = tc != null ? rgb(+tc) : ci === 256 ? la.c : ci === 0 ? oya.c || la.c : iroAci(Math.abs(ci));
      var ltn = (G(e, 6, 'BYLAYER') || '').trim().toUpperCase(), pat = lt[ltn === 'BYLAYER' ? la.lt : ltn === 'BYBLOCK' ? oya.lt || '' : ltn] || [], d = 0;
      if (pat.length > 1) { var ks = LTS * n(e, 48, 1) * Math.hypot(M[0], M[1]); d = pat.map(function (x) { return Math.max(Math.abs(x) * ks, 1e-9); }); }
      var OCS = n(e, 230, 1) < 0 ? kakeru(M, [-1, 0, 0, 1, 0, 0]) : M;
      var QQ = function (m) { return function (p) { var r = new Array(p.length); for (var i = 0; i < p.length; i += 2) { r[i] = m[0] * p[i] + m[2] * p[i + 1] + m[4]; r[i + 1] = m[1] * p[i] + m[3] * p[i + 1] + m[5]; } return r; }; }, Q = QQ(M), O = QQ(OCS), sen = function (p) { if (p.length >= 4) z.push({ k: 'l', p: p, c: c, d: d }); };
      var x = n(e, 10), y = n(e, 20), r = n(e, 40), a0, a1, j, ps, bs;
      switch (e.t) {
        case 'LINE': sen(Q([x, y, n(e, 11), n(e, 21)])); break;
        case 'CIRCLE': sen(O(ko(x, y, r, r, 0, 0, 2 * PI))); break;
        case 'ARC': a0 = n(e, 50) * PI / 180; a1 = n(e, 51) * PI / 180 - a0; a1 = mawari(a1); sen(O(ko(x, y, r, r, 0, a0, a1))); break;
        case 'ELLIPSE': var mx = n(e, 11), my = n(e, 21), ma = Math.hypot(mx, my), ry = ma * r * (n(e, 230, 1) < 0 ? -1 : 1); a0 = n(e, 41); a1 = n(e, 42, 2 * PI) - a0; a1 = mawari(a1); sen(Q(ko(x, y, ma, ry, Math.atan2(my, mx), a0, a1))); break;
        case 'LWPOLYLINE':
          ps = []; bs = []; for (j = 0; j < e.c.length; j++) { var k = e.c[j]; if (k === 10) { ps.push([parseFloat(e.v[j]) || 0, 0]); bs.push(0); } else if (ps.length && k === 20) ps[ps.length - 1][1] = parseFloat(e.v[j]) || 0; else if (ps.length && k === 42) bs[bs.length - 1] = parseFloat(e.v[j]) || 0; }
          if (ps.length) sen(O(tsunagu(ps, bs, n(e, 70) & 1))); break;
        case 'POLYLINE':
          ps = []; bs = []; if (n(e, 70) & 80) { nai.MESH = 1; break; } for (j = idx + 1; j < list.length && list[j].t === 'VERTEX'; j++) if (!(n(list[j], 70) & 16)) { ps.push([n(list[j], 10), n(list[j], 20)]); bs.push(n(list[j], 42)); }
          if (ps.length) sen(O(tsunagu(ps, bs, n(e, 70) & 1))); break;
        case 'SPLINE':
          var kn = [], w = []; e.c.forEach(function (c, i) { if (c === 40) kn.push(parseFloat(e.v[i]) || 0); else if (c === 41) w.push(parseFloat(e.v[i]) || 1); }); ps = ten2(e, 10, 20);
          sen(Q(ps.length ? spline(n(e, 71, 3), kn, ps, w) : [].concat.apply([], ten2(e, 11, 21)))); break;
        case 'LEADER': sen(Q([].concat.apply([], ten2(e, 10, 20)))); break;
        case 'SOLID': case 'TRACE': z.push({ k: 'f', p: O([x, y, n(e, 11), n(e, 21), n(e, 13, n(e, 12)), n(e, 23, n(e, 22)), n(e, 12), n(e, 22)]), c: c }); break;
        case '3DFACE': sen(Q([x, y, n(e, 11), n(e, 21), n(e, 12), n(e, 22), n(e, 13), n(e, 23), x, y])); break;
        case 'HATCH': hatch(e, O, c); break;
        case 'TEXT': case 'ATTRIB':
          if (e.t === 'ATTRIB' && n(e, 70) & 1) break;
          var ha = n(e, 72), v2 = e.t === 'TEXT' ? n(e, 73) : n(e, 74), t = moKa(G(e, 1, '')), an = n(e, 50) * PI / 180, L2 = 0; if (ha || v2) { if (ha === 3 || ha === 5) { L2 = Math.hypot(n(e, 11) - x, n(e, 21) - y); an = Math.atan2(n(e, 21) - y, n(e, 11) - x); } else { x = n(e, 11, x); y = n(e, 21, y); } }
          moji(e, OCS, c, x, y, r, n(e, 41, 1) || 1, an, t, ha === 1 || ha === 4 ? 1 : ha === 2 ? 2 : 0, ha === 4 ? 1 : v2 === 2 ? 1 : v2 === 3 ? 2 : 0, L2); break;
        case 'MTEXT':
          var s = ''; e.c.forEach(function (c, i) { if (c === 3) s += e.v[i]; }); s = mtext(s + G(e, 1, '')); var ap = n(e, 71, 1), ls = s.split('\n'), hs = r * 1.667 * (n(e, 44, 1) || 1), am = e.c.indexOf(11) >= 0 ? Math.atan2(n(e, 21), n(e, 11)) : n(e, 50) * PI / 180, hw = n(e, 41);
          if (hw > 0) ls = [].concat.apply([], ls.map(function (q) { var m = Math.max(1, hw / (r * 1.2)), o = [], u = ''; for (var i = 0; i < q.length; i++) { if (haba(u + q[i]) > m * 1.15 && u) { o.push(u); u = ''; } u += q[i]; } o.push(u); return o; }));
          var tk = (ls.length - 1) * hs + r, y0 = [0, tk / 2, tk][Math.floor((ap - 1) / 3)] || 0;
          ls.forEach(function (q, i) { var dy = y0 - r - i * hs; moji(e, M, c, x - dy * Math.sin(am), y + dy * Math.cos(am), r, 1, am, q, (ap - 1) % 3, 0, 0); }); break;
        case 'INSERT': case 'DIMENSION':
          var bn = (G(e, 2, '') || '').trim().toUpperCase(), bl = blk[bn]; if (!bl || fuka > 12) break;
          var ko2 = { c: c, la: ln === '0' && oya.la ? oya.la : ln, lt: ltn === 'BYLAYER' ? la.lt : ltn }, bx = n(bl, 10), by = n(bl, 20), m = M;
          if (e.t === 'INSERT') {
            var sx = n(e, 41, 1) || 1, sy = n(e, 42, 1) || 1, ro = n(e, 50) * PI / 180, ca = Math.cos(ro), sa = Math.sin(ro), nc = Math.max(1, n(e, 70, 1)), nr = Math.max(1, n(e, 71, 1)); if (nc * nr > 5000) nc = nr = 1;
            for (var q1 = 0; q1 < nc; q1++) for (var q2 = 0; q2 < nr; q2++) { var ox = q1 * n(e, 44), oy = q2 * n(e, 45); m = kakeru(kakeru(OCS, [ca * sx, sa * sx, -sa * sy, ca * sy, x + ox * ca - oy * sa, y + ox * sa + oy * ca]), [1, 0, 0, 1, -bx, -by]); bl.n.forEach(function (q, i) { dasu(q, m, ko2, fuka + 1, bl.n, i); }); }
          } else bl.n.forEach(function (q, i) { dasu(q, m, ko2, fuka + 1, bl.n, i); });
          break;
        case 'MLINE': if (e.sen) e.sen.forEach(function (p) { if (e.toji) p = p.concat(p[0], p[1]); sen(Q(p)); }); else nai.MLINE = 1; break;   // 二重線（DWG だけ）
        case 'ACAD_TABLE': if (blk[(G(e, 2, '') || '').trim().toUpperCase()]) dasu({ t: 'INSERT', c: e.c, v: e.v }, M, oya, fuka, list, idx); else nai.ACAD_TABLE = 1; break;
        case 'POINT': case 'VERTEX': case 'SEQEND': case 'ATTDEF': case 'VIEWPORT': break;
        default: if (/^[A-Z]/.test(e.t)) nai[e.t] = (nai[e.t] || 0) + 1; else kowa++;
      }
      } finally { if (yk) for (; z0 < z.length; z0++) z[z0].so = yn; }
    }
    var mo = ent.filter(function (e) { return n(e, 67) !== 1; }), I = [1, 0, 0, 1, 0, 0], kamiE = false;
    mo.forEach(function (e, i) { dasu(e, I, {}, 0, mo, i); });
    if (!z.length) { mo = ent.filter(function (e) { return n(e, 67) === 1; }); kamiE = z.length === 0 && mo.length > 0; mo.forEach(function (e, i) { dasu(e, I, {}, 0, mo, i); }); }
    return { l: z, tani: { 5: 10, 6: 1000 }[+hen.$INSUNITS] || 1, nai: nai, kami: kamiE, ver: D.ver, kowa: kowa };
  }
  // 単位：インチ・フィートと書いてあっても mm として読む（AutoCAD の初めの設定がインチのままの図面。手元の本物14件が全部そうだった。2026-12-27）
  var BUNBO = [1, 2, 5, 10, 20, 30, 40, 50, 60, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1200, 1500, 2000, 2500, 3000, 5000, 10000, 20000, 50000, 100000];
  async function dxfPdf(u8) { return cadPdf(dxf(u8)); }
  async function cadPdf(r) {
    var h = hani(r.l); if (!h) hidoi(r.nai.MESH || r.nai['3DSOLID'] || r.nai.BODY ? '立体だけの図面なので読めません。CAD で平面の図にするか、PDF に書き出してから入れてください' : '図面の中に、出せる線や字がありません');
    var R = h.r, w = Math.max(1e-6, (R[2] - R[0]) * r.tani), t = Math.max(1e-6, (R[3] - R[1]) * r.tani); if (r.tani > 1 && Math.max(w, t) > 2e6) { w /= r.tani; t /= r.tani; r.tani = 1; }   // 2km を超えるなら、単位の書きまちがい
    var a = Math.max(w, t), c = Math.min(w, t);
    var S = r.kami ? 1 : BUNBO.find(function (s) { return a / s <= 841 * 1.03 && c / s <= 594 * 1.03; }) || Math.ceil(a / 841), k = r.tani / S;   // A1 に入るいちばん大きい縮尺
    ugokasu(h.l, -R[0] + 5 / k, -R[1] + 5 / k, k);
    return { bytes: await zuPdf(h.l, w / S + 10, t / S + 10), scale: r.kami ? null : S, jissun: 1, hoka: [], soto: h.soto, nai: r.nai, kowa: r.kowa, w: w / S + 10, h: t / S + 10, n: h.l.length, cad: ['実', R[0] - 5 / k, R[1] - 5 / k + (t / S + 10) / k, k * MM] };
  }

  // ---------------- 画像 ----------------
  function heicYomu() {   // Windows・Android は HEIC を開けないので、ポータルと同じ部品で直す（要るときだけ読む）
    if (root.HeicTo) return Promise.resolve();
    return new Promise(function (ok, ng) { var s = document.createElement('script'); s.src = '/portal/heic-to.js'; s.onload = ok; s.onerror = function () { ng(new Error('写真を直す部品を読めません。ネットにつながる所で入れてください')); }; document.head.appendChild(s); });
  }
  function gazoHiraku(bl) { return new Promise(function (ok, ng) { var i = new Image(), url = URL.createObjectURL(bl); i.onload = function () { ok({ im: i, toji: function () { URL.revokeObjectURL(url); } }); }; i.onerror = function () { URL.revokeObjectURL(url); ng(new Error('この端末では開けない画像です。JPEG か PNG にして入れてください')); }; i.src = url; }); }
  async function gazoBlob(file) {   // この端末で開ける形にする（HEIC は、開けない端末だけ JPEG に直す）
    var h = new Uint8Array(await file.slice(0, 32).arrayBuffer()), heic = /^ftyp(hei|hev|mif1|msf1)/.test(String.fromCharCode.apply(null, h.subarray(4, 12)));
    try { (await gazoHiraku(file)).toji(); return file; } catch (e) { if (!heic) throw e; await heicYomu(); return root.HeicTo({ blob: file, type: 'image/jpeg', quality: .92 }); }
  }
  async function gazoCanvas(bl) {
    var i = await gazoHiraku(bl), im = i.im, w = im.naturalWidth, t = im.naturalHeight; if (!w || !t) hidoi('大きさの分からない画像です');
    var k = Math.min(1, 6000 / Math.max(w, t), Math.sqrt(16e6 / (w * t))), cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(t * k);   // iPad は1枚 約1600万画素まで
    var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height); i.toji(); return cv;
  }
  async function gazoKami(cv, wmm, hmm) {   // 絵1枚を、大きさ wmm×hmm の紙の PDF に
    var jb = await new Promise(function (ok) { cv.toBlob(ok, 'image/jpeg', .92); }); if (!jb) hidoi('画像が大きすぎて開けません'); var W = wmm * MM, H = hmm * MM;
    return pdfKaku(W, H, ['q ' + f3(W) + ' 0 0 ' + f3(H) + ' 0 0 cm /G Do Q'], null, { w: cv.width, h: cv.height, jpg: new Uint8Array(await jb.arrayBuffer()) });
  }
  async function gazoPdf(file) {   // 直さずに入れる：長い方を A3 の幅に
    var cv = await gazoCanvas(await gazoBlob(file)), s = 420 / Math.max(cv.width, cv.height);
    return { bytes: await gazoKami(cv, cv.width * s, cv.height * s), scale: null };
  }

  // 種類を見分ける（名前と、頭の数文字）
  var KAKU = /\.(pdf|jww|jwc|dxf|dwg|jpe?g|png|heic|heif|webp|bmp|gif|tiff?)$/i;
  function shurui(name, type) {
    var x = ((/\.([^.]+)$/.exec(name) || [])[1] || '').toLowerCase();
    if (x === 'pdf' || type === 'application/pdf') return 'pdf';
    if (x === 'jww' || x === 'dxf' || x === 'dwg' || x === 'jwc') return x;
    return /^image\//.test(type || '') && !/dxf|dwg/.test(type) || KAKU.test(name) ? 'gazo' : '';
  }
  async function pdfNi(file) {
    var s = shurui(file.name, file.type);
    if (s === 'gazo') return gazoPdf(file);
    if (file.size > 150e6) hidoi('ファイルが大きすぎます（150MB まで）。CAD で PDF に書き出してから入れてください');
    var u = new Uint8Array(await file.arrayBuffer()), r;
    try { r = s === 'jww' || s === 'jwc' ? await jwPdf(s === 'jww' ? jww(u) : jwc(u)) : await cadPdf(s === 'dwg' ? dwg(u) : dxf(u)); } catch (e) { if (!e || e.constructor !== Error) hidoi('ファイルがこわれているか、途中で切れています'); throw e; }
    // 知らせる文：縮尺と、出していない物
    var m = [], NA = { IMAGE: '画像', MESH: '立体', '3DSOLID': '立体', BODY: '立体', MULTILEADER: '引出し線', ACAD_PROXY_ENTITY: '専用の部品', OLE2FRAME: '貼った表', ACAD_TABLE: '表', MLINE: '二重線' }, nk = Object.keys(r.nai || {}).filter(function (k) { return NA[k]; }).map(function (k) { return NA[k]; }).filter(function (k, i, a) { return a.indexOf(k) === i; });
    if (r.scale) m.push(r.jissun ? '実寸の図面なので、縮尺 1/' + r.scale + ' の絵にして入れました（図面の枠に書いた縮尺とは違うことがあります）' : '縮尺 1/' + r.scale + ' を CAD から入れました' + (r.hoka.length ? '（1/' + r.hoka.join('・1/') + ' で描いた所もあります）' : ''));
    if (r.soto) m.push('遠くに離れた図形 ' + r.soto + 'こは出していません'); if (nk.length) m.push(nk.join('・') + 'は出していません'); if (r.kowa) m.push('ファイルにこわれた所があり、欠けた線があるかもしれません');
    if (s === 'jwc') m.push('かくしたレイヤの線も出ることがあります');
    if (r.scale) m.push('寸法の分かる所で1か所 確かめてください');
    r.msg = m.join('。'); return r;
  }
  var api = { pdfNi: pdfNi, shurui: shurui, KAKU: KAKU, jww: jww, jwc: jwc, jwwPdf: jwwPdf, jwPdf: jwPdf, dxf: dxf, dwg: dwg, dxfPdf: dxfPdf, cadPdf: cadPdf, gazoBlob: gazoBlob, gazoCanvas: gazoCanvas, gazoKami: gazoKami };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NTSM_ZUMEN = api;
})(typeof window !== 'undefined' ? window : this);
