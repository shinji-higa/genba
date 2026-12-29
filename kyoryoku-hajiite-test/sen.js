/* 図面の線（2026-12-27 ユーザー「全部入れてください。スナップはオンオフしたほうがいい」）
   図面（PDF）の中の線を取り出し、近くの「端・角・交わる所・線の上」をさがす。CAD から直した図面でも、CAD が書き出した PDF でも同じに使える。
   写真・スキャンの図面には線が無いので使えない。取り出した線は残さない（図面を開くたびに作る）
   - toridasu(OPS, opList, T, mieru) → { n 線の数, p:Float32Array [x1,y1,x2,y2…]（図面の座標。1pt） }。mieru(id)＝そのレイヤを出しているか
   - ami(sen, w, h) → 近くをさがすための升目
   - tikai(ami, x, y, r) → { x, y, k:'hasi' 端・角／'kou' 交わる所 } か null
   - maru＝true なら、曲がった線も両端をつないだ線として入れる（同じ形をさがすとき）
   - ue(ami, x, y, r, a) → 線の上の点。a＝引いている元の点（あれば、a から x,y への向きを変えずに線と交わる所） */
(function (root) {
  'use strict';
  var MAX = 3e6;   // これより多い線は取り出さない（端末が重くなる）
  function kake(a, b) { return [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]]; }
  function toridasu(O, l, T, mieru, maru) {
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
        case O.curveTo: if (maru) ireru(x, y, c[k + 4], c[k + 5]); x = c[k + 4]; y = c[k + 5]; k += 6; break;   // 曲がった線には吸い付かない
        case O.curveTo2: case O.curveTo3: if (maru) ireru(x, y, c[k + 2], c[k + 3]); x = c[k + 2]; y = c[k + 3]; k += 4; break;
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
  /* 図面の字（2026-12-29 ユーザー「1〜7は全部入れます」の 1 サイズの字を使う・2 拾い漏れの確認）
     字は PDF の中の文字のデータだけ。写真・スキャンと、字を線で描いた図面には無い
     - sunpo(items, T, kesu) → [{ k:'rect'|'round', W,H | D, x,y まん中, w 幅, h 高さ, a 向き, ki 器具の字か, t 元の字 }]。items＝getTextContent の items、kesu＝隠したレイヤの字の始点
     - kakushiji(OPS, opList, T, mieru) → 隠したレイヤの字の始点 [[x,y]…]
     - chikaku(l, segs, r) → segs の近くの字（近い順。線と向きがそろう字を先に）
     - more(l, items, r) → 拾いが無い字・サイズの違う字 [{ j 字, chigau 近くの拾いのサイズが違うか }] */
  var KIGU = /(VHS|VH|HS|VS|GV|GVS|GHS|DVHS|BL|CL|KL|TL|SL|OAG|EAG|SAG|RAG|GA|VD|MD|CD|FD|SFD|SD|SMD|HFD|PFD|FVD|FVSD|BD|RD|NVD|PD|ダンパ|ガラリ|フード|チャンバ|チャンバー|ボックス|BOX|制気口|吹出口?|吸込口?|点検口|開口|スリーブ|箱|穴|フィルタ|グリル|ノズル|キャンバス|LGS|梁|柱|アングル|架台|基礎|消音)[^0-9A-Zァ-ヶ]*$/;
  var SEIKI = /^(VHS|VH|HS|VS|GV|GVS|GHS|DVHS|BL|CL|KL|TL|SL|OAG|EAG|SAG|RAG|C2|E2|PK|.*(制気口|吹出口?|吸込口?|グリル|ガラリ|ノズル|フード|点検口|ボックス|BOX|チャンバー?))[-\s\dA-Z()]*$/;   // すぐ上の行にあれば器具の字とみる物。ダンパー（VD・FD）はダクトのサイズの字と並ぶので入れない
  function sunpo(items, T, kesu) {
    var l = [], o = [], mita = {};
    items.forEach(function (i) {
      var str = String(i.str || '').normalize('NFKC'); if (!str.trim()) return;
      var m = kake(T, i.transform), H = Math.hypot(m[2], m[3]), ux = m[0], uy = m[1], L = Math.hypot(ux, uy); if (!(H > .5) || !(L > 0)) return;
      if (kesu && kesu.some(function (p) { return Math.abs(p[0] - m[4]) < .5 && Math.abs(p[1] - m[5]) < .5; })) return;
      ux /= L; uy /= L; l.push({ s: str, x: m[4], y: m[5], ux: ux, uy: uy, w: i.width * Math.hypot(T[0], T[1]), h: H, a: Math.round(Math.atan2(uy, ux) * 180 / Math.PI) });
    });
    var gyo = {}; l.forEach(function (c) { (gyo[c.a] = gyo[c.a] || []).push(c); c.u = c.x * c.ux + c.y * c.uy; c.v = -c.x * c.uy + c.y * c.ux; });
    var renketsu = [];
    Object.keys(gyo).forEach(function (a) {   // 同じ行でとなり合う字をつなぐ（「600」「×」「300」と分かれている図面のため）
      var g = gyo[a].sort(function (p, q) { return p.v - q.v || p.u - q.u; }), i = 0, r = [];
      while (i < g.length) { var j = i + 1; while (j < g.length && g[j].v - g[i].v < g[i].h * .25) j++; r.push(g.slice(i, j).sort(function (p, q) { return p.u - q.u; })); i = j; }
      r.forEach(function (gg) { var c = null; gg.forEach(function (x) {
        if (c && Math.abs(x.h - c.h) < c.h * .3 && x.u - (c.u + c.w) < c.h * .7) { if (x.u - c.u < c.h * .2 && x.s === c.s) return; if (x.u > c.u + c.w - c.h * .6) { c.s += (x.u - (c.u + c.w) > c.h * .35 ? ' ' : '') + x.s; c.w = x.u + x.w - c.u; return; } }
        c = Object.assign({}, x); renketsu.push(c);
      }); });
    });
    renketsu.forEach(function (c) {
      var re = /(?:W\s*)?(\d{2,4})\s*W?\s*[xX×✕╳＊*]\s*(?:H\s*)?(\d{2,4})(?!\d)\s*H?(\s*[xX×✕╳＊*]\s*(?:[HLD]\s*)?\d+)?|[φΦøØ⌀ϕ]\s*(\d{2,4})(?!\d)|(\d{2,4})\s*[φΦøØ⌀ϕ]/g, m;
      while ((m = re.exec(c.s))) {
        var mae = c.s.slice(0, m.index); if (/[\d.,\-]$/.test(mae) && /\d[.,]?$|\d-$/.test(mae)) continue;
        var j = { t: m[0].trim(), a: c.a, h: c.h, w: c.w * m[0].length / c.s.length };
        if (m[1]) { j.k = 'rect'; j.W = +m[1]; j.H = +m[2]; if (Math.min(j.W, j.H) < 75 || Math.max(j.W, j.H) > 5000) continue; } else { j.k = 'round'; j.D = +(m[4] || m[5]); if (j.D < 75 || j.D > 2000) continue; }
        var u = c.w * (m.index + m[0].length / 2) / c.s.length; j.x = c.x + c.ux * u + c.uy * c.h * .36; j.y = c.y + c.uy * u - c.ux * c.h * .36;
        var ue1 = KIGU.test(mae.toUpperCase()) || renketsu.some(function (q) {   // すぐ上の行に「VHS」などがある
          return q !== c && q.a === c.a && c.v - q.v > c.h * .6 && c.v - q.v < c.h * 2.2 && q.u < c.u + c.w && q.u + q.w > c.u && SEIKI.test(q.s.toUpperCase().trim());
        });
        j.ki = !!(m[3] || ue1);
        var k = [j.k, j.W, j.H, j.D, Math.round(j.x), Math.round(j.y)].join(); if (mita[k]) continue; mita[k] = 1; o.push(j);
      }
    });
    return o;
  }
  function kakushiji(O, l, T, mieru) {
    var fn = l.fnArray, ar = l.argsArray, M = T, st = [], kk = [], kuro = 0, tm = [1, 0, 0, 1, 0, 0], lm = tm, o = [];
    for (var i = 0; i < fn.length; i++) {
      var f = fn[i], a = ar[i];
      if (f === O.save) st.push(M); else if (f === O.restore) { if (st.length) M = st.pop(); } else if (f === O.transform) M = kake(M, a);
      else if (f === O.paintFormXObjectBegin) { st.push(M); if (a && a[0]) M = kake(M, a[0]); } else if (f === O.paintFormXObjectEnd) { if (st.length) M = st.pop(); }
      else if (f === O.beginMarkedContent) kk.push(0); else if (f === O.beginMarkedContentProps) { var k = a[0] === 'OC' && a[1] && a[1].id && !mieru(a[1]) ? 1 : 0; kk.push(k); kuro += k; } else if (f === O.endMarkedContent) kuro -= kk.pop() || 0;
      else if (f === O.beginText) tm = lm = [1, 0, 0, 1, 0, 0]; else if (f === O.setTextMatrix) tm = lm = a.length === 6 ? a : a[0]; else if (f === O.moveText || f === O.setLeadingMoveText) tm = lm = kake(lm, [1, 0, 0, 1, a[0], a[1]]);
      else if (f === O.showText && kuro) { var m = kake(M, tm); o.push([m[4], m[5]]); }
    }
    return o;
  }
  function jiKyori(j, s) {   // 字（の幅の3か所）と線の、いちばん近い所
    var r = j.a * Math.PI / 180, b = 1e9; for (var t = -1; t <= 1; t++) { var d = kyori(j.x + Math.cos(r) * j.w * .5 * t, j.y + Math.sin(r) * j.w * .5 * t, s.x1, s.y1, s.x2, s.y2)[0]; if (d < b) b = d; } return b;
  }
  function naname(j, s) { if (Math.hypot(s.x2 - s.x1, s.y2 - s.y1) < 1) return 1; var d = Math.abs(Math.atan2(s.y2 - s.y1, s.x2 - s.x1) * 180 / Math.PI - j.a) % 180; return Math.min(d, 180 - d) > 30 ? 2.2 : 1; }   // 向きの違う字は、遠い物として扱う（交わる別のダクトの字を先に出さない）
  function chikaku(l, segs, r) {
    var o = []; l.forEach(function (j) { var b = 1e9; segs.forEach(function (s) { var d = jiKyori(j, s); if (d <= r) b = Math.min(b, (d + j.h) * naname(j, s)); }); if (b < 1e9) o.push([b, j]); });
    return o.sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; });
  }
  function onajiSize(j, it) { return j.k === 'rect' ? (+it.W === j.W && +it.H === j.H) || (+it.W === j.H && +it.H === j.W) : +it.D === j.D; }
  function more(l, items, r) {
    var o = []; l.forEach(function (j) {
      if (j.ki) return; var ari = false, chi = null, cd = Math.max(r * .6, j.h * 2);
      items.forEach(function (it) {
        if (ari) return; var on = onajiSize(j, it), duct = it.kind === 'rect' || it.kind === 'round' || it.kind === 'flex'; if (!on && !duct) return;
        (it.segs || []).concat(on ? (it.counts || []).concat(it.rises || []).map(function (c) { return { x1: c.x, y1: c.y, x2: c.x, y2: c.y }; }) : []).forEach(function (s) { var d = jiKyori(j, s); if (on) { if (d <= r) ari = true; } else if (d * naname(j, s) < cd) { cd = d * naname(j, s); chi = it; } });
      });
      if (!ari) o.push({ j: j, chigau: chi });
    });
    return o;
  }
  /* 同じ形をさがす（同 5）。s＝toridasu(…, true)、b＝囲んだ所 { x0,y0,x1,y1 }。
     囲んだ中に全部入っている線を手本にして、図面の中で「数の少ない長さ」の線を目印に、回した物・裏返した物も重ねてみる
     → { n 手本の線の数, l:[{ x, y まん中, w 合った割合 }], r 大きさの半分 } */
  function onaji(s, b) {
    var p = s.p, te = [], i, q, mi = {};
    for (i = 0; i < s.n; i++) { q = i * 4; if (Math.min(p[q], p[q + 2]) < b.x0 || Math.max(p[q], p[q + 2]) > b.x1 || Math.min(p[q + 1], p[q + 3]) < b.y0 || Math.max(p[q + 1], p[q + 3]) > b.y1) continue;
      var L = Math.hypot(p[q + 2] - p[q], p[q + 3] - p[q + 1]); if (L < .3) continue; var kg = [p[q] + p[q + 2], p[q + 1] + p[q + 3], L, ((Math.atan2(p[q + 3] - p[q + 1], p[q + 2] - p[q]) + 2 * Math.PI + .02) % Math.PI) * 5].map(function (v) { return Math.round(v * 4); }).join(); if (mi[kg]) continue; mi[kg] = 1; te.push({ x1: p[q], y1: p[q + 1], x2: p[q + 2], y2: p[q + 3], L: L }); }
    if (te.length < 2) return { n: te.length, l: [], r: 0 };
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; te.forEach(function (t) { x0 = Math.min(x0, t.x1, t.x2); x1 = Math.max(x1, t.x1, t.x2); y0 = Math.min(y0, t.y1, t.y2); y1 = Math.max(y1, t.y1, t.y2); });
    var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.max(x1 - x0, y1 - y0) / 2, yu = Math.max(.25, Math.min(1, r * .025)); te.sort(function (a, c) { return c.L - a.L; }); var zen = te.length; te = te.slice(0, 40);
    var naga = [], g = yu * 2, map = new Map(), kosu = te.map(function () { return 0; }); te.forEach(function (t) { if (!naga.some(function (v) { return Math.abs(v - t.L) < yu; })) naga.push(t.L); });
    var kuji = [];
    for (i = 0; i < s.n; i++) {   // 手本にある長さの線だけを見る
      q = i * 4; var dx = p[q + 2] - p[q], dy = p[q + 3] - p[q + 1], Le = Math.hypot(dx, dy); if (Le < .3 || !naga.some(function (v) { return Math.abs(v - Le) <= yu * 1.5; })) continue;
      var c = [(p[q] + p[q + 2]) / 2, (p[q + 1] + p[q + 3]) / 2, Math.atan2(dy, dx), Le, q]; kuji.push(c); te.forEach(function (t, n) { if (Math.abs(t.L - Le) <= yu) kosu[n]++; });
      var k = Math.floor(c[0] / g) * 1e6 + Math.floor(c[1] / g), e = map.get(k); if (e) e.push(c); else map.set(k, [c]);
    }
    var me = 0; te.forEach(function (t, n) { if (t.L >= te[0].L * .3 && (t.L < te[me].L * .3 || kosu[n] < kosu[me])) me = n; });
    var a = te[me], ax = (a.x1 + a.x2) / 2, ay = (a.y1 + a.y2) / 2, aa = Math.atan2(a.y2 - a.y1, a.x2 - a.x1), all = te.reduce(function (v, t) { return v + t.L; }, 0), o = [];
    function aru(x, y, ang, L) { var X = Math.floor(x / g), Y = Math.floor(y / g); for (var u = -1; u <= 1; u++) for (var v = -1; v <= 1; v++) { var e = map.get((X + u) * 1e6 + Y + v); if (e) for (var n = 0; n < e.length; n++) { var d = e[n]; if (Math.abs(d[3] - L) <= yu * 1.5 && Math.hypot(d[0] - x, d[1] - y) <= yu * 1.5) { var z = Math.abs(d[2] - ang) % Math.PI; if (Math.min(z, Math.PI - z) * L <= yu * 3) return true; } } } return false; }
    te.forEach(function (t) { t.mx = (t.x1 + t.x2) / 2 - ax; t.my = (t.y1 + t.y2) / 2 - ay; t.an = Math.atan2(t.y2 - t.y1, t.x2 - t.x1); });
    kuji.forEach(function (c) {
      if (Math.abs(c[3] - a.L) > yu) return;
      for (var h = 0; h < 4; h++) {
        var ura = h > 1 ? -1 : 1, th = c[2] + (h % 2 ? Math.PI : 0) - aa * ura, co = Math.cos(th), si = Math.sin(th), w = 0, nokori = all;
        for (var n = 0; n < te.length; n++) { var t = te[n], my = t.my * ura; nokori -= t.L; if (aru(c[0] + co * t.mx - si * my, c[1] + si * t.mx + co * my, t.an * ura + th, t.L)) w += t.L; else if ((w + nokori) / all < .9) break; }
        if (w / all < .9) continue;
        var ox = cx - ax, oy = (cy - ay) * ura, X = c[0] + co * ox - si * oy, Y = c[1] + si * ox + co * oy, onj = o.find(function (z) { return Math.hypot(z.x - X, z.y - Y) < yu; });
        if (!onj) o.push({ x: X, y: Y, w: w / all }); else if (w / all > onj.w) onj.w = w / all;
      }
    });
    var kime = []; o.sort(function (x, y) { return y.w - x.w; }).forEach(function (z) { if (!kime.some(function (v) { return Math.hypot(z.x - v.x, z.y - v.y) < Math.max(r * .8, 1); })) kime.push(z); });   // 重なる所は、いちばん合う1つだけ
    return { n: zen, l: kime.sort(function (x, y) { return x.y - y.y || x.x - y.x; }), r: r };
  }
  var api = { sunpo: sunpo, kakushiji: kakushiji, chikaku: chikaku, more: more, onajiSize: onajiSize, onaji: onaji, kasanari: kasanari, sagasu: sagasu, toridasu: toridasu, ami: ami, tikai: tikai, ue: ue };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NTSM_SEN = api;
})(typeof window !== 'undefined' ? window : this);
