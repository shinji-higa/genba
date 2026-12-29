/* 荷札QR：注文書（角ダクト・丸ダクト・消耗品・添付・フード・金物）の紙の左上に、その紙のQRを1つ付ける部品（2026-12-29）
   ・元の関数を包むだけで、図・文字・寸法は変えない。仕組みがオフでもQRは印刷する（ユーザー決定）
   ・印刷・PDF のときに「どの紙に何が載っているか」をポータルへ渡す（sites/{現場}/nifuda/{注文書}）。読んだ画面は nifuda.js
   ・QRの中身：ポータルのURL ? 現場.注文書.紙の印（4文字）。紙の印は載っている部材から決まるので、後で注文書を直しても、前の紙のQRは前の中身のまま
   ・部材の印は k で始まる。QRは自分で作る（外の部品がいらないので電波がなくても出る）
   使い方：注文の画面の最後で <script src="nifuda-qr.js" data-k="maru"></script> */
(function () {
  'use strict';
  /* ---------- QR（8ビット・訂正M・1〜9型） ---------- */
  var EC = [0, [10, 1, 16], [16, 1, 28], [26, 1, 44], [18, 2, 32], [24, 2, 43], [16, 4, 27], [18, 4, 31], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37]], AL = [0, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46]];
  var EXP = [], LOG = []; for (var i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 285; }
  function mul(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }
  function rs(data, n) {
    var g = [1], r = data.concat(Array(n).fill(0)), i, j;
    for (i = 0; i < n; i++) { g.push(0); for (j = g.length - 1; j > 0; j--) g[j] ^= mul(g[j - 1], EXP[i]); }
    for (i = 0; i < data.length; i++) { var c = r[i]; if (c) for (j = 0; j < g.length; j++) r[i + j] ^= mul(g[j], c); }
    return r.slice(data.length);
  }
  function matrix(text) {
    var by = [].slice.call(new TextEncoder().encode(text)), v = 1, cap = function (e) { return e[1] * e[2] + (e[3] || 0) * (e[4] || 0); };
    while (v < 10 && cap(EC[v]) < by.length + 2) v++; if (v > 9) throw new Error('QRに入りきりません');
    var e = EC[v], N = 17 + 4 * v, bits = '0100' + by.length.toString(2).padStart(8, '0') + by.map(function (b) { return b.toString(2).padStart(8, '0'); }).join(''), D = [], i, j, k;
    bits += '0000'.slice(0, cap(e) * 8 - bits.length); while (bits.length % 8) bits += '0';
    for (i = 0; i < bits.length; i += 8) D.push(parseInt(bits.substr(i, 8), 2)); for (i = 0; D.length < cap(e); i++) D.push(i % 2 ? 17 : 236);
    var B = [], at = 0; for (k = 1; k < e.length; k += 2) for (i = 0; i < e[k]; i++) { B.push(D.slice(at, at + e[k + 1])); at += e[k + 1]; }
    var E = B.map(function (b) { return rs(b, e[0]); }), out = [];
    for (i = 0; i < 50; i++) B.forEach(function (b) { if (i < b.length) out.push(b[i]); }); for (i = 0; i < e[0]; i++) E.forEach(function (b) { out.push(b[i]); });
    var M = Array.from({ length: N }, function () { return Array(N).fill(null); }), set = function (r, c, d) { if (r >= 0 && c >= 0 && r < N && c < N) M[r][c] = d ? 1 : 0; };
    [[3, 3], [3, N - 4], [N - 4, 3]].forEach(function (p) { for (var r = -4; r <= 4; r++) for (var c = -4; c <= 4; c++) { var m = Math.max(Math.abs(r), Math.abs(c)); set(p[0] + r, p[1] + c, m !== 2 && m !== 4); } });
    AL[v].forEach(function (r) { AL[v].forEach(function (c) { if (M[r][c] !== null) return; for (var a = -2; a <= 2; a++) for (var b = -2; b <= 2; b++) set(r + a, c + b, Math.max(Math.abs(a), Math.abs(b)) !== 1); }); });
    for (i = 8; i < N - 8; i++) { if (M[6][i] === null) set(6, i, i % 2 === 0); if (M[i][6] === null) set(i, 6, i % 2 === 0); }
    var fmt = function (T, mask) {   // 訂正Mとマスクの印、型の印
      var d = mask, r = d << 10, i; for (i = 14; i >= 10; i--) if (r >> i & 1) r ^= 0x537 << (i - 10); var f = (d << 10 | r) ^ 0x5412;
      for (i = 0; i < 15; i++) { var b = f >> i & 1; if (i < 6) T[i][8] = b; else if (i < 8) T[i + 1][8] = b; else T[N - 15 + i][8] = b; if (i < 8) T[8][N - 1 - i] = b; else if (i === 8) T[8][7] = b; else T[8][14 - i] = b; }
      T[N - 8][8] = 1;
      if (v > 6) { r = v << 12; for (i = 17; i >= 12; i--) if (r >> i & 1) r ^= 0x1F25 << (i - 12); f = v << 12 | r; for (i = 0; i < 18; i++) { b = f >> i & 1; T[i / 3 | 0][N - 11 + i % 3] = b; T[N - 11 + i % 3][i / 3 | 0] = b; } }
    };
    fmt(M, 0); var free = M.map(function (r) { return r.map(function (c) { return c === null; }); }), n = 0, up = true;
    for (var c = N - 1; c > 0; c -= 2) { if (c === 6) c--; for (i = 0; i < N; i++) { var r = up ? N - 1 - i : i; for (j = 0; j < 2; j++) if (free[r][c - j]) { M[r][c - j] = n < out.length * 8 ? out[n >> 3] >> (7 - (n & 7)) & 1 : 0; n++; } } up = !up; }
    var MK = [function (r, c) { return (r + c) % 2; }, function (r) { return r % 2; }, function (r, c) { return c % 3; }, function (r, c) { return (r + c) % 3; }, function (r, c) { return ((r >> 1) + (c / 3 | 0)) % 2; }, function (r, c) { return r * c % 2 + r * c % 3; }, function (r, c) { return (r * c % 2 + r * c % 3) % 2; }, function (r, c) { return ((r + c) % 2 + r * c % 3) % 2; }];
    var best = null, low = 1e9;
    MK.forEach(function (fn, m) {
      var T = M.map(function (row, r) { return row.map(function (d, c) { return free[r][c] && !fn(r, c) ? d ^ 1 : d; }); }); fmt(T, m);
      var p = 0, dark = 0, line = function (g) { for (var a = 0; a < N; a++) { var s = ''; for (var b = 0; b < N; b++) s += g(a, b); (s.match(/0{5,}|1{5,}/g) || []).forEach(function (q) { p += q.length - 2; }); p += 40 * ((s.match(/(?=10111010000)/g) || []).length + (s.match(/(?=00001011101)/g) || []).length); } };
      line(function (a, b) { return T[a][b]; }); line(function (a, b) { return T[b][a]; });
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) { dark += T[r][c]; if (r && c && T[r][c] === T[r - 1][c] && T[r][c] === T[r][c - 1] && T[r][c] === T[r - 1][c - 1]) p += 3; }
      p += Math.floor(Math.abs(dark * 20 / (N * N) - 10)) * 10; if (p < low) { low = p; best = T; }
    });
    return best;
  }
  var memo = {};
  function qrSrc(text) {   // PNG の絵（周りに2升の余白）
    if (memo[text]) return memo[text];
    var m = matrix(text), n = m.length + 4, k = 8, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = n * k;
    g.fillStyle = '#fff'; g.fillRect(0, 0, n * k, n * k); g.fillStyle = '#000';
    m.forEach(function (r, y) { r.forEach(function (d, x) { if (d) g.fillRect((x + 2) * k, (y + 2) * k, k, k); }); });
    return memo[text] = c.toDataURL('image/png');
  }
  window.nfQr = { matrix: matrix, src: qrSrc };

  /* ---------- 紙に付ける ---------- */
  var me = document.currentScript, K = me && me.getAttribute('data-k'); if (!K || typeof buildPages !== 'function') return;
  var hash = function (s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36).padStart(7, '0'); };
  var nf = function () { try { return HOST && HOST.nf || null; } catch (e) { return null; } };
  var BOX = '<div class="dp-pq"></div>', pages = [], cur = null;
  var rec = function (a) { if (cur) cur.push.apply(cur, a); };
  var box = function (n) { pages[n - 1] = cur = []; return BOX; };
  var join = function (a) { return a.filter(Boolean).join('　'); }, qn = function (v) { return Math.max(0, Math.round(num(v)) || 0); };
  var head = function (h, n) { return h.replace('<div class="dp-title">', function () { return '<div class="dp-title has-q">' + box(n); }).replace('<div class="dp-cont-head">', function () { return '<div class="dp-cont-head has-q">' + box(n); }); };

  if (K === 'kaku') {
    var page0 = pageHtml;
    pageHtml = function (p, pg, total, hot, tot) {
      var h = head(page0(p, pg, total, hot, tot), pg).replace(/(<div class="site">.*?)　／　/, '$1<br>');
      rec((p.rows || (p.place || []).map(function (x) { return x.e; })).filter(Boolean).map(function (e) { var it = e.it; return { id: it.id, no: it.no || '', name: shapeName(it), size: summary(it), qty: qn(it.qty), unit: '本' }; }));
      return h;
    };
  } else {
    var h0 = headHtml, c0 = contHead;
    headHtml = function (n, t) { return head(h0(n, t), n); }; contHead = function (n, t) { return head(c0(n, t), n); };
    if (K === 'cons') { var ct = consTable; consTable = function (rows) { rec(rows.map(function (r) { return { name: r.name, size: join([r.mat, r.spec, r.memo]), qty: qn(r.qty), unit: r.unit || '個' }; })); return ct(rows); }; }
    if (K === 'maru') {   // 表の数の1ますが1行
      var mx = mxTable;
      mxTable = function (c, sizes, g) {
        sizes.forEach(function (d) { MXC.forEach(function (x) { x.cols.forEach(function (k) { var q = ((c.mx[g] || {})[d] || {})[k]; if (q) rec([{ name: x.h + (/:SP$/.test(k) ? '（SPサイズ）' : ''), size: 'φ' + d + (g ? '　' + g : ''), qty: qn(q), unit: /^SP/.test(x.h) ? '本' : '個' }]); }); }); });
        return mx(c, sizes, g);
      };
      ['splTable', 'brTable', 'otTable', 'fxTable'].forEach(function (n) { var f = window[n]; window[n] = function (list) { rec(list.map(function (x) { return { name: TYPES[x.it.type].name, size: sizeText(x.it), qty: qn(x.q), unit: /^SP|フレキ/.test(TYPES[x.it.type].name) ? '本' : '個' }; })); return f(list); }; });
    }
    if (K === 'hood' || K === 'kanagu') { var fg = figHtml; figHtml = function (it, i, maxH) { rec([{ id: it.id, no: circled(i + 1), name: (window.SHAPE_LONG || SHAPES)[it.shape], size: window.stOf ? join([stOf(it), sizeText(it)]) : [it.L, it.W, it.H].join('×'), qty: qn(it.qty) || 1, unit: it.unit || '台' }]); return fg(it, i, maxH - (i ? 12 : 6)); }; }   // QRで見出しが高くなった分、図を小さくする
    if (K === 'kana') { var ps = pasted; pasted = function (a) { rec([{ id: (a.it.id || a.it.name) + '/' + a.p, name: a.it.name, size: join([(a.p + 1) + 'ページ目', a.it.memo]), qty: 1, unit: '枚' }]); return ps(a); }; }
  }
  var last = null, b0 = buildPages;
  buildPages = function () {
    pages = []; cur = null; var r = b0(), d = { items: {}, cur: [], pages: {}, pg: [] }, N = nf(), id = SRV.fileId; cur = null;
    r = r.map(function (h, i) {
      var ks = [];
      (pages[i] || []).forEach(function (x) {
        if (!x.qty) return;
        var k = 'k' + hash(K + '|' + (x.id || [x.name, x.size, x.unit].join('|'))), o = d.items[k];
        if (o && !x.id) o.qty += x.qty; else { d.items[k] = { no: String(x.no || ''), name: String(x.name || '').slice(0, 120), size: String(x.size || '').slice(0, 240), qty: x.qty, unit: x.unit }; if (!o) d.cur.push(k); }   // 同じ品が2行あるときは足す
        if (ks.indexOf(k) < 0) ks.push(k);
      });
      var p = hash(ks.join()).slice(-4); d.pages[p] = { n: i + 1, k: ks }; d.pg.push(p);
      return N && id ? h.replace(BOX, function () { return '<div class="dp-pq"><img alt="" src="' + qrSrc(N.base + N.site + '.' + id + '.' + p) + '"></div>'; }) : h;
    });
    last = d; return r;
  };
  // 印刷・PDF の前に、注文書を1度保存して番号を決める（番号が無いとQRが作れない）
  var ready = function () { if (!nf() || SRV.fileId || SRV.blocked || !S.items.length) return Promise.resolve(); SRV.dirty = true; return hostSaveNow().catch(noop); };
  var save = function () { try { if (nf() && SRV.fileId && last && last.cur.length) nf().save(SRV.fileId, JSON.stringify(Object.assign({ kind: K, no: String(S.no || ''), room: String(S.room || S.subject || '') }, last))); } catch (e) { } };
  var p0 = printSlip, m0 = makePdfBase64;
  printSlip = function () { ready().then(function () { p0(); save(); }); };
  makePdfBase64 = function (forPrint) { return ready().then(function () { return m0(forPrint); }).then(function (b) { save(); return b; }); };
  // PDF は1枚ずつ写真にして作るので、QRだけは上から細かい絵のまま重ねる（ぼやけると読めない）
  window.nfPdf = function (pdf, dp) { var im = dp.querySelector('.dp-pq img'); if (!im) return; var a = im.getBoundingClientRect(), d = dp.getBoundingClientRect(), k = 210 / d.width; pdf.addImage(im.src, 'PNG', (a.left - d.left) * k, (a.top - d.top) * k, a.width * k, a.height * k); };
  var css = document.createElement('style');
  css.textContent = '.dp-pq{flex:none;width:17mm;height:17mm}.dp-pq img{display:block;width:17mm;height:17mm;image-rendering:pixelated}.dp-title.has-q{height:18mm}.dp-title .dp-pq{position:absolute;left:0;top:0}.dp-title.has-q .dp-rev{left:20mm}.dp-cont-head.has-q{align-items:center;gap:3mm}.dp-cont-head.has-q .site{white-space:normal;overflow-wrap:anywhere;line-height:1.3}';
  document.head.appendChild(css);
  try { renderPreview(); } catch (e) { }
})();
