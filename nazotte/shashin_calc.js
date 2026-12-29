/* なぞって君：図面の写真をまっすぐに直す計算（2026-12-29。画面は shashin.js）
   ・写真の四隅を、紙の大きさの長方形に合わせて伸び縮みさせる（射影変換）。だから図面の縮尺がそのまま使える
   ・紙のふちを見つける kamiSagasu、図面の枠線を見つける wakuSagasu
   ・影を消して紙を白く shiro、続きの写真を同じ絵の所で重ねる awaseru（自動）・awaseruTe（人が押した4組から）
   写真はどこにも送らない。全部この端末の中で計算する */
(function (root) {
  'use strict';
  var MU = { k: Date.now() };
  async function yasumi() { if (Date.now() - MU.k < 40) return; await new Promise(function (r) { setTimeout(r, 0); }); MU.k = Date.now(); }   // 画面を止めない

  // ---------------- 射影変換（9つの数。左上から横に） ----------------
  function kake(H, x, y) { var w = H[6] * x + H[7] * y + H[8]; return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w, w]; }
  function kakeru(A, B) { var o = []; for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) o.push(A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]); return o; }
  function gyaku(m) {
    var a = m[0], b = m[1], c = m[2], d = m[3], e = m[4], f = m[5], g = m[6], h = m[7], i = m[8], A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, t = a * A + b * B + c * C;
    if (!t || !isFinite(t)) return null;
    return [A / t, (c * h - b * i) / t, (b * f - c * e) / t, B / t, (a * i - c * g) / t, (c * d - a * f) / t, C / t, (b * g - a * h) / t, (a * e - b * d) / t];
  }
  function seiki(p) {   // 数の大きさをそろえる（計算の誤差を減らす）
    var x = 0, y = 0, s = 0, n = p.length; p.forEach(function (q) { x += q[0]; y += q[1]; }); x /= n; y /= n; p.forEach(function (q) { s += Math.hypot(q[0] - x, q[1] - y); }); s = Math.SQRT2 * n / (s || 1);
    return [s, 0, -s * x, 0, s, -s * y, 0, 0, 1];
  }
  // p → q に移す変換。4組なら ぴったり、5組からは ずれがいちばん小さい物
  function homo(p, q) {
    var P = seiki(p), Q = seiki(q), A = [], i, j, k;
    for (i = 0; i < 8; i++) A.push(new Float64Array(9));
    for (k = 0; k < p.length; k++) {
      var a = kake(P, p[k][0], p[k][1]), b = kake(Q, q[k][0], q[k][1]), x = a[0], y = a[1], u = b[0], v = b[1];
      [[x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]].forEach(function (r) { for (i = 0; i < 8; i++) if (r[i]) for (j = 0; j < 9; j++) A[i][j] += r[i] * r[j]; });
    }
    for (i = 0; i < 8; i++) {
      var m = i; for (j = i + 1; j < 8; j++) if (Math.abs(A[j][i]) > Math.abs(A[m][i])) m = j;
      if (Math.abs(A[m][i]) < 1e-12) return null; var t = A[i]; A[i] = A[m]; A[m] = t;
      for (j = 0; j < 8; j++) if (j !== i) { var f = A[j][i] / A[i][i]; if (f) for (k = i; k < 9; k++) A[j][k] -= f * A[i][k]; }
    }
    var h = []; for (i = 0; i < 8; i++) h.push(A[i][8] / A[i][i]); h.push(1);
    return kakeru(gyaku(Q), kakeru(h, P));
  }
  function menseki(K) { var s = 0; for (var i = 0; i < K.length; i++) { var a = K[i], b = K[(i + 1) % K.length]; s += a[0] * b[1] - a[1] * b[0]; } return s / 2; }
  function totsu(K) { for (var i = 0; i < 4; i++) { var a = K[i], b = K[(i + 1) % 4], c = K[(i + 2) % 4]; if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) <= 0) return false; } return true; }   // 四隅が ねじれていない・へこんでいない
  function narabe(K) {   // 左上から時計回りに
    var x = 0, y = 0; K.forEach(function (p) { x += p[0] / 4; y += p[1] / 4; });
    var L = K.slice().sort(function (a, b) { return Math.atan2(a[1] - y, a[0] - x) - Math.atan2(b[1] - y, b[0] - x); }), m = 0;
    for (var i = 1; i < 4; i++) if (L[i][0] + L[i][1] < L[m][0] + L[m][1]) m = i;
    return L.slice(m).concat(L.slice(0, m));
  }
  // 四隅だけから、本当の横÷縦を出す（写真のレンズの長さを iPhone の広角とみなす）。w・h＝写真の大きさ
  function hiritsu(K, w, h) {
    var f = .74 * Math.max(w, h), H = homo([[0, 0], [1, 0], [1, 1], [0, 1]], K.map(function (p) { return [(p[0] - w / 2) / f, (p[1] - h / 2) / f]; })); if (!H) return 0;
    return Math.hypot(H[0], H[3], H[6]) / Math.hypot(H[1], H[4], H[7]);
  }

  // ---------------- 明るさの絵 ----------------
  function hai(im, saisho) {   // im＝{data,width,height}。saisho＝赤緑青のいちばん暗い値（紙と木の机を分けやすい）
    var n = im.width * im.height, d = im.data, o = new Uint8Array(n);
    for (var i = 0, j = 0; i < n; i++, j += 4) o[i] = saisho ? Math.min(d[j], d[j + 1], d[j + 2]) : (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8;
    return { d: o, w: im.width, h: im.height };
  }
  function chiisaku(g, w, h) {   // 面積の平均で縮める
    if (w >= g.w && h >= g.h) return g;
    var o = new Uint8Array(w * h), sx = g.w / w, sy = g.h / h;
    for (var y = 0; y < h; y++) { var y0 = Math.floor(y * sy), y1 = Math.max(y0 + 1, Math.min(g.h, Math.floor((y + 1) * sy))); for (var x = 0; x < w; x++) { var x0 = Math.floor(x * sx), x1 = Math.max(x0 + 1, Math.min(g.w, Math.floor((x + 1) * sx))), s = 0; for (var v = y0; v < y1; v++) for (var u = x0; u < x1; u++) s += g.d[v * g.w + u]; o[y * w + x] = s / ((y1 - y0) * (x1 - x0)); } }
    return { d: o, w: w, h: h };
  }
  function bokasu(g) {   // 5×5
    var w = g.w, h = g.h, t = new Uint16Array(w * h), o = new Uint8Array(w * h), x, y, k;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { k = y * w; t[k + x] = g.d[k + Math.max(0, x - 2)] + 4 * g.d[k + Math.max(0, x - 1)] + 6 * g.d[k + x] + 4 * g.d[k + Math.min(w - 1, x + 1)] + g.d[k + Math.min(w - 1, x + 2)]; }
    for (y = 0; y < h; y++) { var a = Math.max(0, y - 2) * w, b = Math.max(0, y - 1) * w, c = y * w, d = Math.min(h - 1, y + 1) * w, e = Math.min(h - 1, y + 2) * w; for (x = 0; x < w; x++) o[c + x] = (t[a + x] + 4 * t[b + x] + 6 * t[c + x] + 4 * t[d + x] + t[e + x]) >> 8; }
    return { d: o, w: w, h: h };
  }
  function yomu(g, x, y) { if (x < 0 || y < 0 || x > g.w - 1 || y > g.h - 1) return -1; var a = x | 0, b = y | 0, u = x - a, v = y - b, i = b * g.w + a, r = a < g.w - 1 ? 1 : 0, s = b < g.h - 1 ? g.w : 0; return (g.d[i] * (1 - u) + g.d[i + r] * u) * (1 - v) + (g.d[i + s] * (1 - u) + g.d[i + s + r] * u) * v; }
  // スキャンした物・画面の写しのように、まわりが真っ白な絵（直さなくてよい）
  function masshiro(im) {
    var w = im.width, h = im.height, d = im.data, n = 0, s = 0, t = Math.max(1, Math.round(Math.min(w, h) * .015));
    for (var y = 0; y < h; y += 2) for (var x = 0; x < w; x += 2) { if (x >= t && x < w - t && y >= t && y < h - t) continue; var i = (y * w + x) * 4; n++; if (Math.min(d[i], d[i + 1], d[i + 2]) >= 244) s++; }
    return s / n > .7;
  }

  // ---------------- 線を引く（はずれの点を捨てて） ----------------
  function sen(P) {   // → [a,b,c]（ax+by+c=0、a²+b²=1）
    if (P.length < 6) return null; var best = null, n = P.length, k = 0, i;
    for (var t = 0; t < 160; t++) { var a = P[(t * 7919 + 3) % n], b = P[(t * 104729 + 11 + (t % 5) * 13) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 20) continue; var c = 0; for (i = 0; i < n; i++) if (Math.abs((P[i][0] - a[0]) * dy - (P[i][1] - a[1]) * dx) / l < 1.6) c++; if (c > k) { k = c; best = [a, dx / l, dy / l]; } }
    if (!best || k < n * .35) return null;
    var Q = P.filter(function (p) { return Math.abs((p[0] - best[0][0]) * best[2] - (p[1] - best[0][1]) * best[1]) < 1.6; }), mx = 0, my = 0, xx = 0, xy = 0, yy = 0;
    Q.forEach(function (p) { mx += p[0] / Q.length; my += p[1] / Q.length; }); Q.forEach(function (p) { var u = p[0] - mx, v = p[1] - my; xx += u * u; xy += u * v; yy += v * v; });
    var th = .5 * Math.atan2(2 * xy, xx - yy), A = -Math.sin(th), B = Math.cos(th); return [A, B, -A * mx - B * my, k / n];
  }
  function majiwaru(a, b) { var d = a[0] * b[1] - b[0] * a[1]; return Math.abs(d) < 1e-6 ? null : [(a[1] * b[2] - b[1] * a[2]) / d, (b[0] * a[2] - a[0] * b[2]) / d]; }

  // ---------------- 紙のふち ----------------
  // im＝写真（長い方 1800 くらい）。→ {K:四隅, kire:写真のはしで切れている角の数} か null
  function kamiSagasu(im) {
    var G = hai(im, true), s = Math.min(1, 420 / Math.max(G.w, G.h)), w = Math.round(G.w * s), h = Math.round(G.h * s), g = bokasu(chiisaku(G, w, h)), best = null;
    var hs = new Uint32Array(256), i, n = w * h; for (i = 0; i < n; i++) hs[g.d[i]]++;
    var sum = 0, wB = 0, sB = 0, mx = -1, th = 128; for (i = 0; i < 256; i++) sum += i * hs[i];
    for (i = 0; i < 256; i++) { wB += hs[i]; if (!wB || wB === n) continue; sB += i * hs[i]; var v = wB * (n - wB) * Math.pow(sB / wB - (sum - sB) / (n - wB), 2); if (v > mx) { mx = v; th = i; } }
    // 明るさの分け目を少しずつ変えて、いちばん四角らしい物を選ぶ（影・明るい机に備える）
    var L = [], g2 = bokasu(G), e = 4 / s; [0, -12, 12, -24, 24, 36, 48].forEach(function (z) { shikaku(g, th + z).forEach(function (r) { if (!L.some(function (l) { return l.K.every(function (p, i) { return Math.hypot(p[0] - r.K[i][0], p[1] - r.K[i][1]) < 2; }); })) L.push(r); }); });
    // 大きい絵で辺を合わせ直してから、もう一度比べる。A判の形（横÷縦が1.414）に近い物を少し上に
    L.sort(function (a, b) { return b.ten - a.ten; }).slice(0, 8).forEach(function (r) {
      var K = r.K.map(function (p) { return [(p[0] + .5) / s - .5, (p[1] + .5) / s - .5]; }); K = fuchi(g2, K, 5 / s) || K; K = fuchi(g2, K, 3 / s) || K; if (!totsu(K)) return;
      var t = heri(g2, K, 5), q = hiritsu(K, G.w, G.h), z; if (!t) return; z = Math.abs(Math.log(q > 1 ? q / Math.SQRT2 : q * Math.SQRT2)); z = t.min * .5 + t.hei + .25 * Math.max(0, 1 - z / .06); if (!best || z > best.ten) best = { K: K, ten: z };
    });
    if (!best || best.ten < .95) return null; var K = best.K;   // あやしい形なら、見つからなかったことにして人に合わせてもらう
    return { K: K, kire: K.filter(function (p) { return p[0] < e || p[1] < e || p[0] > G.w - 1 - e || p[1] > G.h - 1 - e; }).length, ten: best.ten };   // 角が写真の外でも、写っている辺を延ばした所に置く
  }
  function heri(g, K, r) {   // 辺の内がわが外より明るい割合（0〜1）。写真の外の所は数えない。1つの辺がほとんど写っていなければ null
    var al = 0, mi = 1; for (var i = 0; i < 4; i++) { var a = K[i], b = K[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * r, ny = (b[0] - a[0]) / l * r, k = 0, u = 0; for (var t = 1; t < 40; t++) { var x = a[0] + (b[0] - a[0]) * t / 40, y = a[1] + (b[1] - a[1]) * t / 40, p = yomu(g, x + nx, y + ny), q = yomu(g, x - nx, y - ny); if (p < 0 || q < 0) continue; k++; if (p - q > 9) u++; } if (k < 12) return null; al += u / k / 4; mi = Math.min(mi, u / k); }
    return { hei: al, min: mi };
  }
  function shikaku(g, th) {
    var w = g.w, h = g.h, n = w * h, m = new Uint8Array(n), i, x, y;
    for (i = 0; i < n; i++) m[i] = g.d[i] > th ? 1 : 0;
    var L = new Int32Array(n), st = new Int32Array(n), no = 0, big = 0, bn = 0;
    for (i = 0; i < n; i++) { if (!m[i] || L[i]) continue; no++; var p = 0, c = 0; st[p++] = i; L[i] = no; while (p) { var j = st[--p]; c++; x = j % w; if (x && m[j - 1] && !L[j - 1]) { L[j - 1] = no; st[p++] = j - 1; } if (x < w - 1 && m[j + 1] && !L[j + 1]) { L[j + 1] = no; st[p++] = j + 1; } if (j >= w && m[j - w] && !L[j - w]) { L[j - w] = no; st[p++] = j - w; } if (j < n - w && m[j + w] && !L[j + w]) { L[j + w] = no; st[p++] = j + w; } } if (c > big) { big = c; bn = no; } }
    if (big < n * .12) return [];
    var P = []; for (y = 0; y < h; y++) { var a = -1, b = -1; for (x = 0; x < w; x++) if (L[y * w + x] === bn) { if (a < 0) a = x; b = x; } if (a >= 0) { P.push([a, y]); if (b > a) P.push([b, y]); } }
    P.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); var U = [], D = [], cr = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); };
    P.forEach(function (p) { while (D.length > 1 && cr(D[D.length - 2], D[D.length - 1], p) <= 0) D.pop(); D.push(p); }); P.reverse().forEach(function (p) { while (U.length > 1 && cr(U[U.length - 2], U[U.length - 1], p) <= 0) U.pop(); U.push(p); });
    var H = D.slice(0, -1).concat(U.slice(0, -1)), aH = Math.abs(menseki(H)); if (H.length < 4) return [];
    while (H.length > 26) { var mi = 0, mv = 1e9; for (i = 0; i < H.length; i++) { var q = Math.abs(cr(H[(i + H.length - 1) % H.length], H[i], H[(i + 1) % H.length])); if (q < mv) { mv = q; mi = i; } } H.splice(mi, 1); }
    var k = H.length, bA = 0, bK = null;
    for (var a1 = 0; a1 < k - 3; a1++) for (var c1 = a1 + 2; c1 < k - 1; c1++) { var t1 = 0, t2 = 0, b1 = 0, d1 = 0, z; for (i = a1 + 1; i < c1; i++) { z = Math.abs(cr(H[a1], H[c1], H[i])); if (z > t1) { t1 = z; b1 = i; } } for (i = c1 + 1; i < k; i++) { z = Math.abs(cr(H[a1], H[c1], H[i])); if (z > t2) { t2 = z; d1 = i; } } if (b1 && d1 && t1 + t2 > bA) { bA = t1 + t2; bK = [H[a1], H[b1], H[c1], H[d1]]; } }
    var o = [], ireru = function (K) {
      K = narabe(K); var A = Math.abs(menseki(K)); if (!totsu(K) || A < n * .15 || A > n * 1.6 || aH / A > 1.04) return;
      var t = heri(g, K, 4); if (!t || t.hei < .55) return; o.push({ K: K, ten: t.hei * Math.min(aH, A) / Math.max(aH, A) });
    };
    if (bK && bA / 2 / aH > .86) ireru(bK);
    // 角が切れている写真：写真のはしに沿った辺を除いて、長い4つの辺を延ばして交わらせる
    var J = H.slice(), hashi = function (p, q) { return (p[0] < 3 && q[0] < 3) || (p[1] < 3 && q[1] < 3) || (p[0] > w - 4 && q[0] > w - 4) || (p[1] > h - 4 && q[1] > h - 4); };
    while (J.length > 4) { mi = 0; mv = 1e9; for (i = 0; i < J.length; i++) { q = Math.abs(cr(J[(i + J.length - 1) % J.length], J[i], J[(i + 1) % J.length])) / 2; if (q < mv) { mv = q; mi = i; } } if (mv > aH * .006) break; J.splice(mi, 1); }
    var E = J.map(function (p, i) { var q = J[(i + 1) % J.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return hashi(p, q) || l < 8 ? null : { i: i, l: l, s: [(q[1] - p[1]) / l, -(q[0] - p[0]) / l, (-(q[1] - p[1]) * p[0] + (q[0] - p[0]) * p[1]) / l] }; }).filter(Boolean).sort(function (a, b) { return b.l - a.l; }).slice(0, 4).sort(function (a, b) { return a.i - b.i; });
    if (J.length > 4 && E.length === 4) { var X = E.map(function (e, i) { return majiwaru(E[(i + 3) % 4].s, e.s); }); if (X.every(function (p) { return p && p[0] > -w * .3 && p[1] > -h * .3 && p[0] < w * 1.3 && p[1] < h * 1.3; })) ireru(X); }
    return o;
  }
  function fuchi(g, K, r) {   // 大きい絵で、4つの辺を合わせ直す。辺をまたいで、いちばん急に明るくなる所
    var L = [];
    for (var i = 0; i < 4; i++) {
      var a = K[i], b = K[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, nx = -uy, ny = ux, P = [];   // n＝紙の内がわ
      for (var t = 0; t < 90; t++) {
        var f = .04 + .92 * t / 89, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, V = [], c;
        for (c = -Math.ceil(r) - 3; c <= Math.ceil(r) + 3; c++) V.push(yomu(g, x + nx * c, y + ny * c));
        var m = 0, mi = -1; for (c = 3; c < V.length - 3; c++) { if (V[c - 3] < 0 || V[c + 3] < 0) continue; var dv = V[c + 1] + V[c + 2] + V[c + 3] - V[c - 1] - V[c - 2] - V[c - 3], o1 = V[Math.max(0, c - 7)], o2 = V[Math.max(0, c - 10)]; if ((o1 >= 0 && o1 > V[c + 3] - 9) || (o2 >= 0 && o2 > V[c + 3] - 9)) continue;   /* 外がまた明るいのは、ふちでなく図面の枠線 */ if (dv > m) { m = dv; mi = c; } }
        if (mi < 0 || m < 24) continue; var o = mi - Math.ceil(r) - 3; P.push([x + nx * o, y + ny * o]);
      }
      var s = sen(P); if (!s) s = [nx, ny, -nx * a[0] - ny * a[1]]; L.push(s);
    }
    var o = [0, 1, 2, 3].map(function (i) { return majiwaru(L[(i + 3) % 4], L[i]); });
    return o.every(function (p, i) { return p && Math.hypot(p[0] - K[i][0], p[1] - K[i][1]) < r * 5; }) ? o : null;
  }

  // ---------------- 図面の枠線 ----------------
  // 紙の四隅が分かっているとき、紙のはしから内がわへ、いちばん外の長い線をさがす。→ {K:写真の上の四隅, w,h:枠の寸法 mm} か null
  function wakuSagasu(im, K, W, H) {
    var s = 1500 / Math.max(W, H), w = Math.round(W * s), h = Math.round(H * s), A = homo([[0, 0], [w, 0], [w, h], [0, h]], K), g0 = hai(im), g = { d: new Uint8Array(w * h), w: w, h: h }, x, y;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var p = kake(A, x, y); g.d[y * w + x] = Math.max(0, yomu(g0, p[0], p[1])); }
    var L = [0, 1, 2, 3].map(function (e) {   // 0=上 1=右 2=下 3=左
      var yoko = e % 2 === 0, len = yoko ? w : h, dep = yoko ? h : w, max = Math.round(dep * .13), N = 160, at = function (t, c) { var q = e === 1 || e === 2 ? dep - 1 - c : c; return yoko ? g.d[q * w + t] : g.d[t * w + q]; }, best = null;
      var kage = new Float32Array(max + 4), k, c;   // 奥行き c のところで、線のように暗い点がいくつ並ぶか
      var T = []; for (k = 0; k < N; k++) T.push(Math.round(len * (.14 + .72 * k / (N - 1))));
      var kurai = function (t, c) { var v = at(t, c), a = at(t, Math.max(0, c - 5)), b = at(t, Math.min(dep - 1, c + 5)); return Math.min(a, b) - v; };
      for (c = 5; c < max; c++) { var n = 0; for (k = 0; k < N; k++) if (Math.max(kurai(T[k], c - 1), kurai(T[k], c), kurai(T[k], c + 1)) > 14) n++; kage[c] = n / N; }
      for (c = 5; c < max && !best; c++) if (kage[c] > .68 && kage[c] >= kage[c + 1] && kage[c] >= kage[c - 1]) best = c;
      if (!best) return null;
      var P = []; for (k = 0; k < N; k++) { var m = 10, mi = 0; for (c = Math.max(4, best - 6); c <= best + 6; c++) { var v = kurai(T[k], c); if (v > m) { m = v; mi = c; } } if (!mi) continue; var a0 = kurai(T[k], mi - 1), a1 = kurai(T[k], mi + 1), sub = (a1 - a0) / 2 / Math.max(1, 2 * m - a0 - a1), q = mi + Math.max(-.5, Math.min(.5, sub)); if (e === 1 || e === 2) q = dep - 1 - q; P.push(yoko ? [T[k], q] : [q, T[k]]); }
      return sen(P);
    });
    if (L.some(function (l) { return !l; })) return null;
    var o = [0, 1, 2, 3].map(function (i) { return majiwaru(L[(i + 3) % 4], L[i]); }); if (o.some(function (p) { return !p; }) || !totsu(o)) return null;
    var d = function (a, b) { return Math.hypot(o[a][0] - o[b][0], o[a][1] - o[b][1]) / s; };
    return { K: o.map(function (p) { return kake(A, p[0], p[1]).slice(0, 2); }), w: (d(0, 1) + d(3, 2)) / 2, h: (d(1, 2) + d(0, 3)) / 2 };
  }

  // ---------------- まっすぐな紙に描く ----------------
  // L＝[{im:写真, H:紙の点→写真の点}]（あとの物を上に重ねる）、W・H＝できあがりの点の数、iro='shiro'|'moto'
  // soto＝写っていない所の明るさ、mae＝前に描いた物の続き（大きい写真を1枚ずつ重ねるとき）
  async function egaku(L, W, H, iro, susumi, soto, mae) {
    var out = mae ? mae.data : new Uint8ClampedArray(W * H * 4).fill(255), aru = mae ? mae.aru : new Uint8Array(W * H); if (soto != null && !mae) for (var z0 = 0; z0 < out.length; z0++) if ((z0 & 3) < 3) out[z0] = soto;
    for (var n = 0; n < L.length; n++) {
      var im = L[n].im, d = im.data, iw = im.width, ih = im.height, A = L[n].H, G = gyaku(A), x0 = W, y0 = H, x1 = 0, y1 = 0, x, y, uch = true;
      [[0, 0], [iw, 0], [iw, ih], [0, ih]].forEach(function (p) { var q = kake(G, p[0], p[1]); if (kake(A, q[0], q[1])[2] * kake(A, W / 2, H / 2)[2] <= 0) uch = false; x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
      if (!uch) { x0 = y0 = 0; x1 = W; y1 = H; }   // 写真の一部が水平線の向こう：全部の点を調べる
      x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(W, Math.ceil(x1)); y1 = Math.min(H, Math.ceil(y1)); var w = x1 - x0, h = y1 - y0; if (w < 2 || h < 2) continue;
      var b = new Uint8ClampedArray(w * h * 4), hd = kake(A, W / 2, H / 2)[2];
      for (y = 0; y < h; y++) {
        var X = A[0] * x0 + A[1] * (y + y0) + A[2], Y = A[3] * x0 + A[4] * (y + y0) + A[5], Z = A[6] * x0 + A[7] * (y + y0) + A[8], o = y * w * 4;
        for (x = 0; x < w; x++, o += 4, X += A[0], Y += A[3], Z += A[6]) {
          if (Z * hd <= 0) continue; var u = X / Z, v = Y / Z; if (u < 0 || v < 0 || u > iw - 1 || v > ih - 1) continue;
          var a = u | 0, c = v | 0, fu = u - a, fv = v - c, i = (c * iw + a) * 4, r = a < iw - 1 ? 4 : 0, s = c < ih - 1 ? iw * 4 : 0, k0 = (1 - fu) * (1 - fv), k1 = fu * (1 - fv), k2 = (1 - fu) * fv, k3 = fu * fv;
          b[o] = d[i] * k0 + d[i + r] * k1 + d[i + s] * k2 + d[i + s + r] * k3; b[o + 1] = d[i + 1] * k0 + d[i + r + 1] * k1 + d[i + s + 1] * k2 + d[i + s + r + 1] * k3; b[o + 2] = d[i + 2] * k0 + d[i + r + 2] * k1 + d[i + s + 2] * k2 + d[i + s + r + 2] * k3;
          var e = Math.min(u, v, iw - 1 - u, ih - 1 - v) / (iw * .006); b[o + 3] = e >= 1 ? 255 : 1 + 254 * e;   // 写真のはしは、だんだん薄く重ねる
        }
        if (!(y & 31)) { if (susumi) susumi((n + .7 * y / h) / L.length); await yasumi(); }
      }
      if (iro === 'shiro') await shiro(b, w, h);
      for (y = 0; y < h; y++) { var q = ((y + y0) * W + x0), z = q * 4; o = y * w * 4; for (x = 0; x < w; x++, o += 4, z += 4, q++) { var t = b[o + 3]; if (!t) continue; if (!aru[q]) t = 255; aru[q] = 1; if (t === 255) { out[z] = b[o]; out[z + 1] = b[o + 1]; out[z + 2] = b[o + 2]; } else { t /= 255; out[z] += (b[o] - out[z]) * t; out[z + 1] += (b[o + 1] - out[z + 1]) * t; out[z + 2] += (b[o + 2] - out[z + 2]) * t; } } if (!(y & 63)) await yasumi(); }
    }
    return { data: out, width: W, height: H, aru: aru };
  }
  // 影を消す：ます目ごとに紙の明るさを出し、それで割る。線の色は残る
  async function shiro(b, w, h) {
    var s = Math.max(8, Math.round(Math.max(w, h) / 90)), gw = Math.ceil(w / s) + 1, gh = Math.ceil(h / s) + 1, g = [0, 1, 2].map(function () { return new Float32Array(gw * gh); }), st = Math.max(1, s >> 4), x, y, c, i, j;
    for (y = 0; y < gh; y++) { for (x = 0; x < gw; x++) { var hs = [new Uint16Array(64), new Uint16Array(64), new Uint16Array(64)], n = 0; for (j = Math.max(0, (y - .5) * s | 0); j < Math.min(h, (y + .5) * s); j += st) for (i = Math.max(0, (x - .5) * s | 0); i < Math.min(w, (x + .5) * s); i += st) { var o = (j * w + i) * 4; if (b[o + 3]) { n++; hs[0][b[o] >> 2]++; hs[1][b[o + 1] >> 2]++; hs[2][b[o + 2] >> 2]++; } } for (c = 0; c < 3; c++) { if (n < 6) { g[c][y * gw + x] = 0; continue; } var k = n * .15, v = 63; while (v && (k -= hs[c][v]) > 0) v--; g[c][y * gw + x] = v * 4 + 2; } } await yasumi(); }
    // 塗りつぶし・太い字だけのます目（となりの6割より暗い）は、となりの紙の明るさに合わせる。影はなだらかなので、そのます目のまま。3色まとめて決める（別々に決めると、灰色の柱に色が付く）
    var n3 = gw * gh, aw = new Float32Array(n3); for (x = 0; x < n3; x++) aw[x] = g[0][x] + g[1][x] + g[2][x];
    for (var z = 0; z < 7; z++) { var u = aw.slice(), gu = g.map(function (q) { return q.slice(); }); for (y = 0; y < gh; y++) for (x = 0; x < gw; x++) { var m = 0, mi = 0, k0 = y * gw + x; for (j = -1; j < 2; j++) for (i = -1; i < 2; i++) { var yy = y + j, xx = x + i; if (yy >= 0 && xx >= 0 && yy < gh && xx < gw && u[yy * gw + xx] > m) { m = u[yy * gw + xx]; mi = yy * gw + xx; } } if (u[k0] < m * .6) { aw[k0] = m; for (c = 0; c < 3; c++) g[c][k0] = gu[c][mi]; } } }
    for (c = 0; c < 3; c++) {
      var t = g[c], q = new Float32Array(n3); for (y = 0; y < gh; y++) for (x = 0; x < gw; x++) { var S = 0, N = 0; for (j = -1; j < 2; j++) for (i = -1; i < 2; i++) { yy = y + j; xx = x + i; if (yy >= 0 && xx >= 0 && yy < gh && xx < gw && t[yy * gw + xx]) { S += t[yy * gw + xx]; N++; } } q[y * gw + x] = Math.max(40, N ? S / N : 200); } g[c] = q;
    }
    var lut = new Uint8ClampedArray(1025); for (i = 0; i <= 1024; i++) lut[i] = 255 * Math.pow(Math.max(0, Math.min(1, (i / 1024 - .18) / (.87 - .18))), 1.15);   // 紙の9割より明るい所は真っ白、線は濃く
    for (y = 0; y < h; y++) {
      var gy = y / s | 0, fy = y / s - gy;
      for (x = 0; x < w; x++) { o = (y * w + x) * 4; if (!b[o + 3]) continue; var gx = x / s | 0, fx = x / s - gx, p = gy * gw + gx; for (c = 0; c < 3; c++) { var B = g[c], bg = (B[p] * (1 - fx) + B[p + 1] * fx) * (1 - fy) + (B[p + gw] * (1 - fx) + B[p + gw + 1] * fx) * fy; b[o + c] = lut[Math.min(1024, b[o + c] / bg * 1024 | 0)]; } }
      if (!(y & 31)) await yasumi();
    }
  }

  // ---------------- 続きの写真を重ねる ----------------
  var MARU = [[0, -3], [1, -3], [2, -2], [3, -1], [3, 0], [3, 1], [2, 2], [1, 3], [0, 3], [-1, 3], [-2, 2], [-3, 1], [-3, 0], [-3, -1], [-2, -2], [-1, -3]];
  var KUMI = (function () { var s = 12345, r = function () { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }, g = function () { return Math.max(-13, Math.min(13, Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.2832 * r()) * 6)); }, o = new Float32Array(1024); for (var i = 0; i < 1024; i++) o[i] = g(); return o; })();
  function kado(g, th) {   // 角の点（まわりの円の9つ以上が続けて、明るいか暗い）
    var w = g.w, h = g.h, d = g.d, R = new Float32Array(w * h), P = [], of = MARU.map(function (m) { return m[1] * w + m[0]; }), x, y, i;
    for (y = 18; y < h - 18; y++) for (x = 18; x < w - 18; x++) {
      var p = y * w + x, v = d[p], a = v + th, b = v - th, q0 = d[p + of[0]], q8 = d[p + of[8]], q4 = d[p + of[4]], q12 = d[p + of[12]];
      if ((q0 > a) + (q4 > a) + (q8 > a) + (q12 > a) < 2 && (q0 < b) + (q4 < b) + (q8 < b) + (q12 < b) < 2) continue;
      var ru = 0, rd = 0, mu = 0, md = 0, s = 0; for (i = 0; i < 25; i++) { var c = d[p + of[i & 15]]; if (c > a) { ru++; if (ru > mu) mu = ru; } else ru = 0; if (c < b) { rd++; if (rd > md) md = rd; } else rd = 0; if (i < 16) s += Math.max(0, Math.abs(c - v) - th); }
      if (mu >= 9 || md >= 9) R[p] = s;
    }
    for (y = 18; y < h - 18; y++) for (x = 18; x < w - 18; x++) { p = y * w + x; v = R[p]; if (!v) continue; if (v >= R[p - 1] && v > R[p + 1] && v >= R[p - w] && v > R[p + w] && v >= R[p - w - 1] && v > R[p + w + 1] && v >= R[p - w + 1] && v > R[p + w - 1]) P.push([x, y, v]); }
    return P;
  }
  function chirasu(P, w, h, n) {   // 強い点だけでなく、絵の全体から選ぶ
    var c = Math.max(8, Math.sqrt(w * h / n) * 1.6), B = {}, o = [], k; P.sort(function (a, b) { return b[2] - a[2]; }); P.forEach(function (p) { k = (p[0] / c | 0) + '_' + (p[1] / c | 0); (B[k] = B[k] || []).push(p); });
    var L = Object.keys(B).map(function (k) { return B[k]; }); for (var i = 0; o.length < n && L.length; i++) { L = L.filter(function (l) { return l.length > i; }); for (var j = 0; j < L.length && o.length < n; j++) o.push(L[j][i]); } return o;
  }
  async function tokucho(g, n) {   // 絵の中の目じるし（大きさ・向きが変わっても同じ値になる）
    var o = [], s = 1, i; for (var lv = 0; lv < 9; lv++, s *= 1.22) {
      var w = Math.round(g.w / s), h = Math.round(g.h / s); if (Math.min(w, h) < 90) break; var a = lv ? chiisaku(g, w, h) : g, b = bokasu(a), P = chirasu(kado(a, 16), w, h, Math.round(n / (1 + lv * .35))), sx = g.w / w, sy = g.h / h;
      P.forEach(function (p) {
        var x = p[0], y = p[1], mx = 0, my = 0, u, v; for (v = -13; v <= 13; v++) { var k = (y + v) * w + x, l = Math.floor(Math.sqrt(182 - v * v)); for (u = -l; u <= l; u++) { var z = a.d[k + u]; mx += u * z; my += v * z; } }
        var m = Math.hypot(mx, my) || 1, c = mx / m, t = my / m, D = new Int32Array(8);
        for (i = 0; i < 256; i++) { var j = i * 4, x1 = KUMI[j], y1 = KUMI[j + 1], x2 = KUMI[j + 2], y2 = KUMI[j + 3], A = b.d[(y + Math.round(t * x1 + c * y1)) * w + x + Math.round(c * x1 - t * y1)], B = b.d[(y + Math.round(t * x2 + c * y2)) * w + x + Math.round(c * x2 - t * y2)]; if (A < B) D[i >> 5] |= 1 << (i & 31); }
        o.push({ x: (x + .5) * sx - .5, y: (y + .5) * sy - .5, s: s, c: c, t: t, D: D });
      }); await yasumi();
    } return o;
  }
  function bit(v) { v = v - ((v >>> 1) & 0x55555555); v = (v & 0x33333333) + ((v >>> 2) & 0x33333333); return ((v + (v >>> 4) & 0xf0f0f0f) * 0x1010101) >>> 24; }
  async function kumiawase(A, B) {   // B の1つずつに、いちばん似た A。2番目とはっきり差がある物だけ
    var o = [], fA = new Int32Array(A.length * 8), i, j; A.forEach(function (a, i) { fA.set(a.D, i * 8); });
    for (i = 0; i < B.length; i++) { var D = B[i].D, b1 = 999, b2 = 999, k = -1; for (j = 0; j < A.length; j++) { var p = j * 8, d = bit(D[0] ^ fA[p]) + bit(D[1] ^ fA[p + 1]); if (d > 34 && d > b2) continue; d += bit(D[2] ^ fA[p + 2]) + bit(D[3] ^ fA[p + 3]); if (d >= b2 && d > 60) continue; d += bit(D[4] ^ fA[p + 4]) + bit(D[5] ^ fA[p + 5]) + bit(D[6] ^ fA[p + 6]) + bit(D[7] ^ fA[p + 7]); if (d < b1) { if (k < 0 || Math.hypot(A[k].x - A[j].x, A[k].y - A[j].y) > 6) b2 = b1; b1 = d; k = j; } else if (d < b2 && Math.hypot(A[k].x - A[j].x, A[k].y - A[j].y) > 6) b2 = d; } if (k >= 0 && b1 < 72 && b1 < b2 * .85) o.push({ a: [A[k].x, A[k].y], b: [B[i].x, B[i].y], d: b1 }); if (!(i & 63)) await yasumi(); }
    return o;
  }
  // B の1つずつに、似た A を3つまで（同じ形が並ぶ図面では、似た所がいくつもある。捨てずに残して、全体で合う重ね方を選ぶ）
  async function kouho(A, B) {
    var o = [], fA = new Int32Array(A.length * 8), i, j, n; A.forEach(function (a, i) { fA.set(a.D, i * 8); });
    for (i = 0; i < B.length; i++) {
      var D = B[i].D, L = []; for (j = 0; j < A.length; j++) {
        var p = j * 8, g = L.length < 3 ? 80 : L[2][0], d = bit(D[0] ^ fA[p]) + bit(D[1] ^ fA[p + 1]) + bit(D[2] ^ fA[p + 2]); if (d >= g) continue; d += bit(D[3] ^ fA[p + 3]) + bit(D[4] ^ fA[p + 4]); if (d >= g) continue; d += bit(D[5] ^ fA[p + 5]) + bit(D[6] ^ fA[p + 6]) + bit(D[7] ^ fA[p + 7]); if (d >= g) continue;
        for (n = 0; n < L.length; n++) if (Math.abs(A[L[n][1]].x - A[j].x) + Math.abs(A[L[n][1]].y - A[j].y) < 8) break;   // 同じ所の大きさ違いは1つに
        if (n < L.length) { if (L[n][0] <= d) continue; L.splice(n, 1); } L.push([d, j]); L.sort(function (a, b) { return a[0] - b[0]; }); if (L.length > 3) L.pop();
      }
      L.forEach(function (l) { var a = A[l[1]], b = B[i], k = a.s / b.s; o.push({ a: [a.x, a.y], b: [b.x, b.y], d: l[0], i: i, p: k * (a.c * b.c + a.t * b.t), q: k * (a.t * b.c - a.c * b.t) }); }); if (!(i & 63)) await yasumi();
    } return o;
  }
  function affin(I) {   // 3組以上から、ずれがいちばん小さい平行四辺形の変換
    var n = I.length, mx = 0, my = 0, u = 0, v = 0; I.forEach(function (m) { mx += m.b[0]; my += m.b[1]; u += m.a[0]; v += m.a[1]; }); mx /= n; my /= n; u /= n; v /= n; var xx = 0, xy = 0, yy = 0, ux = 0, uy = 0, vx = 0, vy = 0;
    I.forEach(function (m) { var x = m.b[0] - mx, y = m.b[1] - my, p = m.a[0] - u, q = m.a[1] - v; xx += x * x; xy += x * y; yy += y * y; ux += p * x; uy += p * y; vx += q * x; vy += q * y; }); var t = xx * yy - xy * xy; if (!(t > 1e-6 * (xx + yy) * (xx + yy))) return null;
    var a = (ux * yy - uy * xy) / t, b = (uy * xx - ux * xy) / t, c = (vx * yy - vy * xy) / t, d = (vy * xx - vx * xy) / t; return [a, b, u - a * mx - b * my, c, d, v - c * mx - d * my, 0, 0, 1];
  }
  var YUBI = 55;   // 指で押すと、ねらった所からずれる。押した所は目安にして、まわりの絵で正しい所に合わせる（長い方 1300 の絵での点数。2026-12-29 ユーザー「スナップできる前提じゃない？」）
  function ataru(H, S, d) { if (!S) return true; var t = 0; S.forEach(function (s) { var p = kake(H, s.b[0], s.b[1]); t += Math.min(200, Math.hypot(p[0] - s.a[0], p[1] - s.a[1])); }); return t / S.length < d * (S.length > 1 ? 1.3 : 1); }   // 人が押した同じ所に合う重ね方か
  // 似た組の1つずつから重ね方（大きさ・向き・場所）を仮に決め、ほかの組がどれだけ合うかを数える。合う数の多い、別々の重ね方を返す
  async function kasanekata(M, sb, shirushi) {
    var n = M.length, X = new Float32Array(n), Y = new Float32Array(n), U = new Float32Array(n), V = new Float32Array(n), I = new Int32Array(n), L = [], i, j; M.forEach(function (m, k) { X[k] = m.b[0]; Y[k] = m.b[1]; U[k] = m.a[0]; V[k] = m.a[1]; I[k] = m.i; });
    for (i = 0; i < n; i++) { var m = M[i], p = m.p, q = m.q, e = m.a[0] - p * m.b[0] + q * m.b[1], f = m.a[1] - q * m.b[0] - p * m.b[1], c = 0, l = -1; for (j = 0; j < n; j++) { var dx = p * X[j] - q * Y[j] + e - U[j]; if (dx > 24 || dx < -24) continue; var dy = q * X[j] + p * Y[j] + f - V[j]; if (dy > 24 || dy < -24 || I[j] === l) continue; l = I[j]; c++; } if (c >= 6 && ataru([p, -q, e, q, p, f, 0, 0, 1], shirushi, YUBI)) L.push({ c: c, H: [p, -q, e, q, p, f, 0, 0, 1] }); if (!(i & 63)) await yasumi(); }
    L.sort(function (a, b) { return b.c - a.c; }); var T = [[sb.w * .5, sb.h * .5], [sb.w * .2, sb.h * .2], [sb.w * .8, sb.h * .8]], onaji = function (A, B, d) { return T.every(function (t) { var a = kake(A, t[0], t[1]), b = kake(B, t[0], t[1]); return Math.hypot(a[0] - b[0], a[1] - b[1]) < d; }); }, O = [], R = [];
    for (i = 0; i < L.length && O.length < 150; i++) if (!O.some(function (o) { return onaji(o.H, L[i].H, 14); })) O.push(L[i]);
    for (i = 0; i < O.length; i++) {
      var H = O[i].H, In = null, th = [24, 18, 13, 9, 7, 5, 5]; for (j = 0; j < th.length && H; j++) { l = {}; M.forEach(function (m) { var z = zureH(H, m); if (z < th[j] && (!l[m.i] || z < l[m.i][0])) l[m.i] = [z, m]; }); In = Object.keys(l).map(function (k) { return l[k][1]; }); if (In.length < 8) { H = null; break; } H = j < 3 ? affin(In) : homo(In.map(function (m) { return m.b; }), In.map(function (m) { return m.a; })); }
      if (H && mottomo(H, sb) && ataru(H, shirushi, YUBI) && !R.some(function (r) { return onaji(r.H, H, 6) && (r.n >= In.length || !(r.n = In.length) || (r.H = H)); })) R.push({ H: H, n: In.length }); await yasumi();
    }
    return R.sort(function (a, b) { return b.n - a.n; }).slice(0, 8);
  }
  // 2枚の細かさ（縮尺）をそろえる。片方が寄って撮ってあると、同じ点数では同じ絵に見えない（2026-12-29 ユーザー「写真の縮尺が同じで考えてないかな？」）
  function soroe(A, B, H) {
    var c = kake(H, B.w / 2, B.h / 2), G = gyaku(H), n = 0, t = 0; for (var i = 1; i < 6; i++) for (var j = 1; j < 6; j++) { var x = B.w * i / 6, y = B.h * j / 6, p = kake(H, x, y); if (p[2] * c[2] <= 0 || p[0] < 0 || p[1] < 0 || p[0] > A.w || p[1] > A.h) continue; var u = kake(H, x + 1, y), v = kake(H, x, y + 1); t += Math.log(Math.abs((u[0] - p[0]) * (v[1] - p[1]) - (u[1] - p[1]) * (v[0] - p[0])) + 1e-9) / 2; n++; }
    var k = n ? Math.exp(t / n) : 1, a = k > 1.2 ? 1 / k : 1, b = k < 1 / 1.2 ? k : 1; if (!G || a * b < .1) a = b = 1;
    var P = a < 1 ? chiisaku(A, Math.round(A.w * a), Math.round(A.h * a)) : A, Q = b < 1 ? chiisaku(B, Math.round(B.w * b), Math.round(B.h * b)) : B, ax = P.w / A.w, ay = P.h / A.h, bx = Q.w / B.w, by = Q.h / B.h;
    return { A: P, B: Q, H: kakeru([ax, 0, 0, 0, ay, 0, 0, 0, 1], kakeru(H, [1 / bx, 0, 0, 0, 1 / by, 0, 0, 0, 1])), moto: function (T) { return kakeru([1 / ax, 0, 0, 0, 1 / ay, 0, 0, 0, 1], kakeru(T, [bx, 0, 0, 0, by, 0, 0, 0, 1])); } };
  }
  // 重ね方の確かめ：重なった所の目じるしの うち、まわりの絵が本当に同じ物の割合。両方の写真から見る
  async function tashika(a, b, H, pa, pb) {
    var o = soroe(a, b, H); if (o.A !== a) { a = o.A; pa = chirasu(kado(bokasu(a), 12), a.w, a.h, 400); } if (o.B !== b) { b = o.B; pb = chirasu(kado(bokasu(b), 12), b.w, b.h, 400); } H = o.H;
    var G = gyaku(H), x = await warai(a, b, G, pa), y = await warai(b, a, H, pb); return { x: x, y: y, n: Math.min(x[1], y[1]), v: Math.min(x[0], y[0]) };
  }
  async function warai(A, B, G, P) {   // A の点のまわり（17×17）を、B の同じ所（±4）とくらべる
    var R = 8, r = 4, w = 2 * R + 1, n = w * w, S = w + 2 * r, F = new Float32Array(S * S), ok = 0, su = 0; for (var t = 0; t < P.length; t++) {
      var p = P[t], x, y, s1 = 0, s2 = 0, q = kake(G, p[0], p[1]), de = false; if (p[0] < R || p[1] < R || p[0] >= A.w - R || p[1] >= A.h - R || q[2] * G[8] <= 0 || q[0] < 15 || q[1] < 15 || q[0] > B.w - 16 || q[1] > B.h - 16) continue;
      for (y = 0; y < S && !de; y++) for (x = 0; x < S; x++) { q = kake(G, p[0] - R - r + x, p[1] - R - r + y); if ((F[y * S + x] = yomu(B, q[0], q[1])) < 0) { de = true; break; } } if (de) continue;
      for (y = -R; y <= R; y++) for (x = -R; x <= R; x++) { var v = A.d[(p[1] + y) * A.w + p[0] + x]; s1 += v; s2 += v * v; } var mt = s1 / n, vt = Math.sqrt(Math.max(1, s2 - s1 * s1 / n)), bm = -1, a, b; if (vt < 60) continue; su++;
      for (b = 0; b <= 2 * r && bm < .75; b++) for (a = 0; a <= 2 * r; a++) { var f1 = 0, f2 = 0, ft = 0; for (y = 0; y < w; y++) { var k = (y + b) * S + a, l = (p[1] - R + y) * A.w + p[0] - R; for (x = 0; x < w; x++) { v = F[k + x]; f1 += v; f2 += v * v; ft += v * A.d[l + x]; } } var c = (ft - f1 * mt) / (vt * Math.sqrt(Math.max(1, f2 - f1 * f1 / n))); if (c > bm) bm = c; } if (bm >= .75) ok++; if (!(t & 15)) await yasumi();
    } return [su ? ok / su : 0, su];
  }
  function zureH(H, m) { var p = kake(H, m.b[0], m.b[1]); return Math.hypot(p[0] - m.a[0], p[1] - m.a[1]); }
  function ransac(M, th, kai) {   // はずれを捨てて、b→a の変換を出す
    var n = M.length, best = null, bn = 0, s = 7, r = function () { s = (s * 1103515245 + 12345) & 0x7fffffff; return s % n; }; if (n < 4) return null;
    for (var t = 0; t < kai; t++) {
      var I = [r(), r(), r(), r()]; if (new Set(I).size < 4) continue; var a = I.map(function (i) { return M[i].a; }), b = I.map(function (i) { return M[i].b; }), sa = Math.abs(menseki(narabe(a))), sb = Math.abs(menseki(narabe(b))); if (sa < 400 || sb < 400) continue;
      var H = homo(b, a); if (!H) continue; var c = 0; for (var i = 0; i < n; i++) if (zureH(H, M[i]) < th) c++; if (c > bn) { bn = c; best = H; }
    }
    if (!best) return null; var In; for (t = 0; t < 4; t++) { In = M.filter(function (m) { return zureH(best, m) < th; }); if (In.length < 4) return null; var z = homo(In.map(function (m) { return m.b; }), In.map(function (m) { return m.a; })); if (!z) break; best = z; }
    return { H: best, In: In };
  }
  function mottomo(H, B) {   // 変な形（裏返し・大きさが極端）でないか
    var K = [[0, 0], [B.w, 0], [B.w, B.h], [0, B.h]].map(function (p) { return kake(H, p[0], p[1]); }), w0 = K[0][2]; if (K.some(function (p) { return p[2] * w0 <= 0; })) return false;
    if (!totsu(K)) return false; var k = Math.sqrt(menseki(K) / (B.w * B.h)); return k > .12 && k < 8;
  }
  // 細かく合わせ直す：A の目じるしの まわりの絵を、B の中で少しずつ動かして、いちばん似る所
  async function seido(A, B, H, r, pts) {
    var M = [], G = gyaku(H), R = 10, w = 2 * R + 1, n = w * w; if (!G) return null;
    var P = chirasu((pts || kado(A, 16)).filter(function (p) { var q = kake(G, p[0], p[1]); return q[0] > 12 && q[1] > 12 && q[0] < B.w - 12 && q[1] < B.h - 12; }), A.w, A.h, 260), S = 2 * (R + r) + 1, F = new Float32Array(S * S);
    for (var t = 0; t < P.length; t++) {
      var p = P[t], ok = true, x, y, s1 = 0, s2 = 0, T = new Float32Array(n); if (p[0] < R + 1 || p[1] < R + 1 || p[0] > A.w - R - 2 || p[1] > A.h - R - 2) continue;
      for (y = 0; y < w; y++) for (x = 0; x < w; x++) { var v = A.d[(p[1] - R + y) * A.w + p[0] - R + x]; T[y * w + x] = v; s1 += v; s2 += v * v; }
      var mt = s1 / n, vt = Math.sqrt(Math.max(1, s2 - s1 * s1 / n));
      for (y = 0; y < S && ok; y++) for (x = 0; x < S; x++) { var q = kake(G, p[0] - R - r + x, p[1] - R - r + y), z = yomu(B, q[0], q[1]); if (z < 0) { ok = false; break; } F[y * S + x] = z; }
      if (!ok) continue; var N = 2 * r + 1, C = new Float32Array(N * N), bm = -1, bx = 0, by = 0, a, b;
      for (b = 0; b < N; b++) for (a = 0; a < N; a++) { var f1 = 0, f2 = 0, ft = 0; for (y = 0; y < w; y++) { var k = (y + b) * S + a, l = y * w; for (x = 0; x < w; x++) { v = F[k + x]; f1 += v; f2 += v * v; ft += v * T[l + x]; } } var c = (ft - f1 * mt) / (vt * Math.sqrt(Math.max(1, f2 - f1 * f1 / n))); C[b * N + a] = c; if (c > bm) { bm = c; bx = a; by = b; } }
      if (bm < .72) continue; var dx = 0, dy = 0; if (bx > 0 && bx < N - 1) { var l1 = C[by * N + bx - 1], l2 = C[by * N + bx + 1]; dx = (l1 - l2) / 2 / (l1 + l2 - 2 * bm || 1); } if (by > 0 && by < N - 1) { l1 = C[(by - 1) * N + bx]; l2 = C[(by + 1) * N + bx]; dy = (l1 - l2) / 2 / (l1 + l2 - 2 * bm || 1); }
      q = kake(G, p[0] + bx - r + dx, p[1] + by - r + dy); M.push({ a: [p[0], p[1]], b: [q[0], q[1]] }); if (!(t & 7)) await yasumi();
    }
    var o = ransac(M, 2, 600); if (o && o.In.length < M.length * .75) [5, 10].forEach(function (h) { var e = ransac(M, h, 400); if (e && e.In.length > o.In.length * 1.25) o = e; }); return o && o.In.length >= 14 && o.In.length > M.length * .3 && mottomo(o.H, B) ? { H: o.H, n: o.In.length, zure: o.In.reduce(function (s, m) { return s + zureH(o.H, m); }, 0) / o.In.length } : null;
  }
  // a・b＝写真（{data,width,height}、長い方 1800 くらい）。→ {H: b の点→a の点, n, zure} か null（自動では合わない）
  async function awaseru(a, b, shirushi) {
    var A = hai(a), B = hai(b), k = Math.min(1, 1300 / Math.max(A.w, A.h)), l = Math.min(1, 1300 / Math.max(B.w, B.h)), sa = chiisaku(A, Math.round(A.w * k), Math.round(A.h * k)), sb = chiisaku(B, Math.round(B.w * l), Math.round(B.h * l));
    var ta = await tokucho(sa, 900), tb = await tokucho(sb, 900), M = await kumiawase(ta, tb), L = [], r = ransac(M, 4, 1500); await yasumi(); var sh = shirushi && shirushi.map(function (s) { return { a: [s.a[0] * k, s.a[1] * k], b: [s.b[0] * l, s.b[1] * l] }; }); if (r && r.In.length >= 12 && mottomo(r.H, sb) && ataru(r.H, sh, YUBI)) L.push({ H: r.H, n: r.In.length });
    L = L.concat(await kasanekata(await kouho(ta, tb), sb, sh)); var pa = chirasu(kado(bokasu(sa), 12), sa.w, sa.h, 400), pb = chirasu(kado(bokasu(sb), 12), sb.w, sb.h, 400);
    for (var i = 0; i < L.length; i++) L[i].t = await tashika(sa, sb, L[i].H, pa, pb); L.sort(function (a, b) { return b.t.v - a.t.v; }); if (root._L !== undefined) root._L = L.map(function (l) { return [l.n, +l.t.v.toFixed(2), l.t.n, l.H]; });
    r = L[0]; if (!r || r.t.n < 15 || r.t.v < (sh ? .4 : .55)) return null;
    // 同じ形が並ぶ図面で、1つずれた重ね方も同じくらい合うときは、決めない（まちがってつなぐより、人に1か所押してもらう）
    if (!sh && L.some(function (q) { return q.t.n >= 15 && q.t.v > r.t.v - .1 && [[.5, .5], [.25, .25], [.75, .75], [.25, .75], [.75, .25]].every(function (t) { var x = kake(r.H, t[0] * sb.w, t[1] * sb.h), y = kake(q.H, t[0] * sb.w, t[1] * sb.h); return Math.hypot(x[0] - y[0], x[1] - y[1]) > 40; }); })) return null;
    var s = seidoS(A, B, r.H, k, l); return await s;
  }
  async function seidoS(A, B, H, k, l) {   // 小さい絵の変換 H を大きい絵の点に直し、2回合わせ直す
    var T = kakeru([1 / k, 0, 0, 0, 1 / k, 0, 0, 0, 1], kakeru(H, [l, 0, 0, 0, l, 0, 0, 0, 1])), o = soroe(A, B, T); A = o.A; B = o.B; var P = kado(bokasu(A), 12), s = await seido(A, B, o.H, 9, P); if (!s) return null;
    s = await seido(A, B, s.H, 3, P) || s; s.H = o.moto(s.H); return s;
  }
  // 人が押した4組（A・B の点）から。押した所のずれは、まわりの絵で直す
  async function awaseruTe(a, b, pa, pb) {
    var H = homo(pb, pa), A = hai(a), B = hai(b); if (!H || !mottomo(H, B)) return null;
    var z = await awaseru(a, b, pa.map(function (p, i) { return { a: p, b: pb[i] }; })); if (z) return z;   // まず、4か所に近い重ね方を自動でさがす
    // だめなら、小さい絵で大きなずれを先に直す
    await [.3, .5].reduce(function (p, h) { return p.then(async function () { var x = chiisaku(A, Math.round(A.w * h), Math.round(A.h * h)), y = chiisaku(B, Math.round(B.w * h), Math.round(B.h * h)), q = soroe(x, y, kakeru([h, 0, 0, 0, h, 0, 0, 0, 1], kakeru(H, [1 / h, 0, 0, 0, 1 / h, 0, 0, 0, 1]))), u = await seido(q.A, q.B, q.H, 16); if (u) H = kakeru([1 / h, 0, 0, 0, 1 / h, 0, 0, 0, 1], kakeru(q.moto(u.H), [h, 0, 0, 0, h, 0, 0, 0, 1])); }); }, Promise.resolve());
    var o = soroe(A, B, H); A = o.A; B = o.B; var P = kado(bokasu(A), 12), s = await seido(A, B, o.H, 16, P); if (s) { s = await seido(A, B, s.H, 3, P) || s; s.H = o.moto(s.H); return s; }
    return { H: H, n: 4, zure: null };
  }

  var api = { kake: kake, kakeru: kakeru, gyaku: gyaku, homo: homo, menseki: menseki, totsu: totsu, narabe: narabe, hiritsu: hiritsu, masshiro: masshiro, kamiSagasu: kamiSagasu, wakuSagasu: wakuSagasu, egaku: egaku, awaseru: awaseru, awaseruTe: awaseruTe };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NTSM_SHACALC = api;
})(typeof window !== 'undefined' ? window : this);
