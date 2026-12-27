/* 図面の線（2026-12-27 ユーザー「全部入れてください。スナップはオンオフしたほうがいい」）
   図面（PDF）の中の線を取り出し、近くの「端・角・交わる所・線の上」をさがす。CAD から直した図面でも、CAD が書き出した PDF でも同じに使える。
   写真・スキャンの図面には線が無いので使えない。取り出した線は残さない（図面を開くたびに作る）
   - toridasu(OPS, opList, T, mieru) → { n 線の数, p:Float32Array [x1,y1,x2,y2…]（図面の座標。1pt） }。mieru(id)＝そのレイヤを出しているか
   - ami(sen, w, h) → 近くをさがすための升目
   - tikai(ami, x, y, r) → { x, y, k:'hasi' 端・角／'kou' 交わる所 } か null
   - ue(ami, x, y, r, a) → 線の上の点。a＝引いている元の点（あれば、a から x,y への向きを変えずに線と交わる所） */
(function (root) {
  'use strict';
  var MAX = 3e6;   // これより多い線は取り出さない（端末が重くなる）
  function kake(a, b) { return [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]]; }
  function toridasu(O, l, T, mieru) {
    var fn = l.fnArray, ar = l.argsArray, M = T, st = [], kakusi = [], kuro = 0, buf = new Float32Array(65536), n = 0, mada = null, koe = false;
    var NURU = {}; [O.stroke, O.closeStroke, O.fill, O.eoFill, O.fillStroke, O.eoFillStroke, O.closeFillStroke, O.closeEOFillStroke].forEach(function (k) { NURU[k] = 1; });
    function ireru(x1, y1, x2, y2) {
      if (n >= MAX) { koe = true; return; }
      if (n * 4 + 4 > buf.length) { var b = new Float32Array(buf.length * 2); b.set(buf); buf = b; }
      var i = n * 4; buf[i] = M[0] * x1 + M[2] * y1 + M[4]; buf[i + 1] = M[1] * x1 + M[3] * y1 + M[5]; buf[i + 2] = M[0] * x2 + M[2] * y2 + M[4]; buf[i + 3] = M[1] * x2 + M[3] * y2 + M[5]; n++;
    }
    function michi(a) {   // 1つの道すじ → 線
      var ops = a[0], c = a[1], k = 0, x = 0, y = 0, sx = 0, sy = 0;
      for (var i = 0; i < ops.length; i++) switch (ops[i]) {
        case O.moveTo: sx = x = c[k++]; sy = y = c[k++]; break;
        case O.lineTo: ireru(x, y, c[k], c[k + 1]); x = c[k++]; y = c[k++]; break;
        case O.curveTo: x = c[k + 4]; y = c[k + 5]; k += 6; break;   // 曲がった線には吸い付かない
        case O.curveTo2: case O.curveTo3: x = c[k + 2]; y = c[k + 3]; k += 4; break;
        case O.closePath: if (x !== sx || y !== sy) ireru(x, y, sx, sy); x = sx; y = sy; break;
        case O.rectangle: var w = c[k + 2], h = c[k + 3]; sx = x = c[k]; sy = y = c[k + 1]; k += 4; ireru(x, y, x + w, y); ireru(x + w, y, x + w, y + h); ireru(x + w, y + h, x, y + h); ireru(x, y + h, x, y); break;
      }
    }
    for (var i = 0; i < fn.length && !koe; i++) {
      var f = fn[i], a = ar[i];
      if (f === O.save) st.push(M);
      else if (f === O.restore) { if (st.length) M = st.pop(); }
      else if (f === O.transform) M = kake(M, a);
      else if (f === O.paintFormXObjectBegin) { st.push(M); if (a && a[0]) M = kake(M, a[0]); }
      else if (f === O.paintFormXObjectEnd) { if (st.length) M = st.pop(); }
      else if (f === O.beginMarkedContent) kakusi.push(0);
      else if (f === O.beginMarkedContentProps) { var k = a[0] === 'OC' && a[1] && a[1].id && mieru && !mieru(a[1]) ? 1 : 0; kakusi.push(k); kuro += k; }
      else if (f === O.endMarkedContent) kuro -= kakusi.pop() || 0;
      else if (f === O.constructPath) (mada || (mada = [])).push(a);
      else if (f === O.endPath) mada = null;   // 切り抜きの形（見えない線）
      else if (NURU[f]) { if (mada && !kuro) mada.forEach(michi); mada = null; }
    }
    return { n: n, p: buf.subarray(0, n * 4), koe: koe };
  }
  function ami(s, w, h) {
    var g = Math.max(8, Math.sqrt(w * h / 40000)), nx = Math.max(1, Math.ceil(w / g)), ny = Math.max(1, Math.ceil(h / g)), p = s.p, kosu = new Uint32Array(nx * ny + 1), pass, l = null;
    function masu(i, go) {   // 線が通る升目
      var x1 = p[i * 4] / g, y1 = p[i * 4 + 1] / g, x2 = p[i * 4 + 2] / g, y2 = p[i * 4 + 3] / g; if (!(isFinite(x1 + y1 + x2 + y2))) return;
      var n = Math.min(4000, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) * 2) || 1), mae = -1;
      for (var k = 0; k <= n; k++) { var x = Math.floor(x1 + (x2 - x1) * k / n), y = Math.floor(y1 + (y2 - y1) * k / n); if (x < 0 || y < 0 || x >= nx || y >= ny) continue; var c = y * nx + x; if (c !== mae) { go(c, i); mae = c; } }
    }
    for (pass = 0; pass < 2; pass++) {
      if (!pass) { for (var i = 0; i < s.n; i++) masu(i, function (c) { kosu[c + 1]++; }); for (var j = 1; j < kosu.length; j++) kosu[j] += kosu[j - 1]; l = new Uint32Array(kosu[nx * ny]); }
      else { var at = kosu.slice(0, nx * ny); for (var q = 0; q < s.n; q++) masu(q, function (c, i) { l[at[c]++] = i; }); }
    }
    return { g: g, nx: nx, ny: ny, s: s, kosu: kosu, l: l };
  }
  function kyori(x, y, a, b, c, d) { var dx = c - a, dy = d - b, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / L)) : 0; return [Math.hypot(a + dx * t - x, b + dy * t - y), a + dx * t, b + dy * t]; }
  function atari(A, x, y, r) {   // 近くを通る線（近い順に60本まで）
    var o = [], mita = {}, p = A.s.p;
    for (var j = Math.max(0, Math.floor((y - r) / A.g)); j <= Math.min(A.ny - 1, Math.floor((y + r) / A.g)); j++) for (var i = Math.max(0, Math.floor((x - r) / A.g)); i <= Math.min(A.nx - 1, Math.floor((x + r) / A.g)); i++) {
      var c = j * A.nx + i; for (var k = A.kosu[c]; k < A.kosu[c + 1]; k++) { var q = A.l[k]; if (mita[q]) continue; mita[q] = 1; var d = kyori(x, y, p[q * 4], p[q * 4 + 1], p[q * 4 + 2], p[q * 4 + 3]); if (d[0] <= r) o.push([d[0], q, d[1], d[2]]); }
    }
    return o.sort(function (a, b) { return a[0] - b[0]; }).slice(0, 60);
  }
  function majiwari(a, b, c, d, e, f, g, h) {   // 2本の線の交わる所（線の中だけ）
    var x1 = c - a, y1 = d - b, x2 = g - e, y2 = h - f, z = x1 * y2 - y1 * x2, L = Math.hypot(x1, y1) * Math.hypot(x2, y2); if (!L || Math.abs(z) < L * .02) return null;
    var t = ((e - a) * y2 - (f - b) * x2) / z, u = ((e - a) * y1 - (f - b) * x1) / z, y = .001; return t >= -y && t <= 1 + y && u >= -y && u <= 1 + y ? [a + x1 * t, b + y1 * t] : null;
  }
  function tikai(A, x, y, r) {
    var l = atari(A, x, y, r), p = A.s.p, b = null, bd = r, i, j;
    l.forEach(function (o) {
      var q = o[1] * 4; if (Math.hypot(p[q + 2] - p[q], p[q + 3] - p[q + 1]) < .8) return;   // 字や点の、とても短い線は使わない
      for (var k = 0; k < 4; k += 2) { var d = Math.hypot(p[q + k] - x, p[q + k + 1] - y); if (d < bd) { bd = d; b = { x: p[q + k], y: p[q + k + 1], k: 'hasi' }; } }
    });
    if (b) return b;
    for (i = 0; i < l.length; i++) for (j = i + 1; j < l.length; j++) { var m = l[i][1] * 4, n = l[j][1] * 4, c = majiwari(p[m], p[m + 1], p[m + 2], p[m + 3], p[n], p[n + 1], p[n + 2], p[n + 3]); if (!c) continue; var d2 = Math.hypot(c[0] - x, c[1] - y); if (d2 < bd) { bd = d2; b = { x: c[0], y: c[1], k: 'kou' }; } }
    return b;
  }
  function ue(A, x, y, r, a) {
    var l = atari(A, x, y, r), p = A.s.p; if (!l.length) return null;
    if (!a) return { x: l[0][2], y: l[0][3], k: 'ue' };
    var L = Math.hypot(x - a.x, y - a.y); if (L < .5) return null; var ux = (x - a.x) / L, uy = (y - a.y) / L, b = null, bd = r;
    l.forEach(function (o) { var q = o[1] * 4, c = majiwari(x - ux * Math.min(L, r), y - uy * Math.min(L, r), x + ux * r, y + uy * r, p[q], p[q + 1], p[q + 2], p[q + 3]); if (!c) return; var d = Math.hypot(c[0] - x, c[1] - y); if (d < bd) { bd = d; b = { x: c[0], y: c[1], k: 'ue' }; } });
    return b;
  }
  /* 2枚の図面の重なり方。kasanari＝前の線を T で動かしたとき、新しい線の上に乗る割合（0〜1）。
     sagasu＝倍率 f を変えずに、縦の線・横の線の並びがいちばん多く合うずらし方をさがす。同じ建物の図面（変更図・上の階）なら、原点や余白が違っても合う */
  function kasanari(s, A, T) {
    var n = 0, at = 0, kan = Math.max(1, Math.floor(s.n / 1500)), p = s.p;
    for (var i = 0; i < s.n; i += kan) { var q = i * 4; if (Math.hypot(p[q + 2] - p[q], p[q + 3] - p[q + 1]) < 5) continue; for (var t = .2; t < 1; t += .3) { var x = p[q] + (p[q + 2] - p[q]) * t, y = p[q + 1] + (p[q + 3] - p[q + 1]) * t; n++; if (atari(A, T[0] * x + T[2] * y + T[4], T[1] * x + T[3] * y + T[5], .7).length) at++; } }
    return n > 5 ? at / n : 0;
  }
  function sagasu(a, b, f) {
    function naraku(s, tate, k) { var o = [], p = s.p; for (var i = 0; i < s.n; i++) { var q = i * 4, dx = Math.abs(p[q + 2] - p[q]), dy = Math.abs(p[q + 3] - p[q + 1]), L = tate ? dy : dx; if (L * k < 12 || (tate ? dx : dy) > L * .005) continue; o.push([(tate ? p[q] : p[q + 1]) * k, L * k]); } return o.sort(function (x, y) { return y[1] - x[1]; }).slice(0, 500); }
    function zure(tate) {
      var o = naraku(a, tate, f), n = naraku(b, tate, 1), h = new Map(), best = null, m = 0; if (!o.length || !n.length) return null;
      o.forEach(function (x) { n.forEach(function (y) { if (Math.abs(x[1] - y[1]) > Math.max(.3, x[1] * .004)) return; var d = y[0] - x[0], k = Math.round(d * 2), w = Math.sqrt(x[1]); for (var j = k - 1; j <= k + 1; j++) { var e = h.get(j); if (!e) h.set(j, e = [0, 0]); e[0] += j === k ? w : w * .9; e[1] += d * (j === k ? w : w * .9); } }); });
      h.forEach(function (e) { if (e[0] > m) { m = e[0]; best = e[1] / e[0]; } }); return best;
    }
    var x = zure(true), y = zure(false); return x == null || y == null ? null : [f, 0, 0, f, x, y];
  }
  var api = { kasanari: kasanari, sagasu: sagasu, toridasu: toridasu, ami: ami, tikai: tikai, ue: ue };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NTSM_SEN = api;
})(typeof window !== 'undefined' ? window : this);
