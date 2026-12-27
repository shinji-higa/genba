/* DWG（AutoCAD）を読む（2026-12-27 ユーザー「DWGも欲しいですね」）
   ほかの人の部品は使わず、公開されている形の説明に沿って自分で書いた。端末の中だけで読む（どこにも送らない）。
   - NTSM_DWG.yomu(u8) → DXF を読んだときと同じ並び { hen, lay, lt, blk, ent, ver, kowa }。図にするのは zumen.js の egaku
   - 1つの部品 = { t:'LINE', c:[番号…], v:[中身…] }（番号は DXF と同じ） */
(function (root) {
  'use strict';
  function hidoi(s) { throw new Error(s); }
  var KOWA = 'ファイルがこわれているか、途中で切れています';
  
  // ---------------- 1ビットずつ読む ----------------
  function Yomi(u8, at, end) { this.u = u8; this.p = at || 0; this.e = end == null ? u8.length * 8 : end; }   // p・e はビットの場所
  var bf = new ArrayBuffer(8), bu = new Uint8Array(bf), bd = new DataView(bf);
  Yomi.prototype = {
    B: function () { var p = this.p++; if (p >= this.e) throw new RangeError('end'); return this.u[p >> 3] >> (7 - (p & 7)) & 1; },
    BB: function () { return this.B() << 1 | this.B(); },
    RC: function () { var p = this.p, i = p >> 3, s = p & 7; this.p += 8; if (this.p > this.e) throw new RangeError('end'); return s ? (this.u[i] << s | this.u[i + 1] >> (8 - s)) & 255 : this.u[i]; },
    RS: function () { var a = this.RC(); return a | this.RC() << 8; },
    RL: function () { var a = this.RS(); return (a | this.RS() << 16) >>> 0; },
    RD: function () { for (var i = 0; i < 8; i++) bu[i] = this.RC(); return bd.getFloat64(0, true); },
    BS: function () { switch (this.BB()) { case 0: return this.RS(); case 1: return this.RC(); case 2: return 0; } return 256; },
    BL: function () { switch (this.BB()) { case 0: return this.RL(); case 1: return this.RC(); } return 0; },
    BLL: function () { var n = this.B() << 2 | this.B() << 1 | this.B(), r = 0, k = 1; while (n--) { r += this.RC() * k; k *= 256; } return r; },
    BD: function () { switch (this.BB()) { case 0: return this.RD(); case 1: return 1; } return 0; },
    DD: function (d) {
      var k = this.BB(), i; if (k === 0) return d; if (k === 3) return this.RD();
      bd.setFloat64(0, d, true); if (k === 2) { bu[4] = this.RC(); bu[5] = this.RC(); } for (i = 0; i < 4; i++) bu[i] = this.RC(); return bd.getFloat64(0, true);
    },
    D3: function () { return [this.BD(), this.BD(), this.BD()]; }, R2: function () { return [this.RD(), this.RD()]; },
    BE: function (v) { return v >= 1015 && this.B() ? [0, 0, 1] : this.D3(); }, BT: function (v) { return v >= 1015 && this.B() ? 0 : this.BD(); },
    MC: function (sg) { var r = 0, k = 1, b, neg = false; do { b = this.RC(); if (sg && !(b & 128)) { neg = !!(b & 64); r += (b & 63) * k; } else r += (b & 127) * k; k *= 128; } while (b & 128); return neg ? -r : r; },
    MS: function () { var r = 0, k = 1, w; do { w = this.RS(); r += (w & 0x7fff) * k; k *= 32768; } while (w & 0x8000); return r; },
    H: function (moto) { var b = this.RC(), c = b >> 4, n = b & 15, v = 0; while (n--) v = v * 256 + this.RC(); return c === 6 ? moto + 1 : c === 8 ? moto - 1 : c === 10 ? moto + v : c === 12 ? moto - v : v; },
    TV: function (dec) { var n = this.BS(); if (this.p + n * 8 > this.e) throw new RangeError('end'); var a = new Uint8Array(n); for (var i = 0; i < n; i++) a[i] = this.RC(); return dec.decode(a).replace(/\0[\s\S]*$/, ''); },
    TU: function () { var n = this.BS(), s = ''; if (this.p + n * 16 > this.e) throw new RangeError('end'); while (n--) s += String.fromCharCode(this.RS()); return s.replace(/\0[\s\S]*$/, ''); }
  };

  // ---------------- 圧縮をもどす（2004・2010 からの形） ----------------
  function modosu(s, at, end, n) {
    var o = new Uint8Array(n), p = 0, op, len, off, lit, i, x;
    function nagasa(m) { var r = 0, b; while ((b = s[at++]) === 0) { r += 255; if (at > end) throw new RangeError('end'); } return r + b + m; }
    function moto() { op = s[at++]; if (op > 15) return 0; var k = op === 0 ? nagasa(15) : op; op = -1; return k + 3; }
    function utsusu(k) { while (k-- > 0 && p < n) o[p++] = s[at++]; }
    utsusu(moto()); if (op < 0) op = s[at++];
    while (at <= end && op !== 0x11 && p < n) {
      if (op >= 0x40 || op < 0x10) { len = (op >> 4) - 1; off = (op >> 2 & 3 | s[at++] << 2) + 1; lit = op & 3; }
      else {
        if (op < 0x20) { len = op & 7; off = (op & 8) << 11; len = (len || nagasa(7)) + 2; i = 0x4000; } else { len = op & 31; off = 0; len = (len || nagasa(31)) + 2; i = 1; }
        x = s[at++]; off += (x >> 2 | s[at++] << 6) + i; lit = x & 3;
      }
      if (off > p) throw new RangeError('lz'); while (len-- > 0 && p < n) { o[p] = o[p - off]; p++; }
      if (lit) { utsusu(lit); op = s[at++]; } else { utsusu(moto()); if (op < 0) op = s[at++]; }
    }
    return o;
  }

  // ---------------- 区切り（ヘッダ・クラス・図形・場所の表）を取り出す ----------------
  function kugiri2000(u8) {
    var d = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), n = d.getUint32(0x15, true), r = {};
    for (var i = 0; i < Math.min(n, 8); i++) { var p = 0x19 + i * 9, no = u8[p], a = d.getUint32(p + 1, true), z = d.getUint32(p + 5, true); if (a + z <= u8.length && no < 3) r[['Header', 'Classes', 'Handles'][no]] = u8.subarray(a, a + z); }
    r.AcDbObjects = u8; return r;
  }
  function kugiri2004(u8) {
    var d = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), h = new Uint8Array(0x6c), sd = 1, i, j;
    for (i = 0; i < 0x6c; i++) { sd = (Math.imul(sd, 0x343fd) + 0x269ec3) | 0; h[i] = u8[0x80 + i] ^ sd >> 16 & 255; }
    if (String.fromCharCode.apply(null, h.subarray(0, 7)) !== 'AcFssFc') hidoi(KOWA);
    var hd = new DataView(h.buffer), page = function (a) { var z = d.getUint32(a + 4, true), c = d.getUint32(a + 8, true); if (z > 1e8) hidoi(KOWA); return modosu(u8, a + 20, a + 20 + c, z); };
    var pm = page(hd.getUint32(0x54, true) + 0x100), pv = new DataView(pm.buffer), ad = {}, at = 0x100;
    for (i = 0; i + 8 <= pm.length;) { var no = pv.getInt32(i, true), z = pv.getInt32(i + 4, true); i += 8; if (no > 0) ad[no] = at; else if (no < 0) i += 16; else if (!z) break; at += z; }
    var sm = page(ad[hd.getUint32(0x5c, true)]), sv = new DataView(sm.buffer), n = sv.getUint32(0, true), r = {}; at = 20;
    for (i = 0; i < n && at + 0x60 <= sm.length; i++) {
      var kosu = sv.getUint32(at + 8, true), mx = sv.getUint32(at + 12, true), as = sv.getUint32(at + 20, true), na = ''; for (j = 0; j < 64 && sm[at + 32 + j]; j++) na += String.fromCharCode(sm[at + 32 + j]); at += 0x60;
      var hos = /^AcDb:(Header|Classes|Handles|AcDbObjects)$/.exec(na), pg = []; if (kosu * 16 > sm.length) hidoi(KOWA); for (j = 0; j < kosu; j++, at += 16) pg.push([sv.getUint32(at, true), sv.getUint32(at + 4, true), sv.getUint32(at + 8, true)]);
      if (!hos) continue; var oz = pg.length ? pg[pg.length - 1][2] + mx : 0; if (oz > 1e9 || mx > 1e8) hidoi(KOWA); var o = new Uint8Array(oz);
      pg.forEach(function (q) {
        var a = ad[q[0]]; if (a == null) return; var mk = (0x4164536b ^ a) >>> 0, c = (d.getUint32(a + 8, true) ^ mk) >>> 0;
        if (as === 2) o.set(modosu(u8, a + 32, a + 32 + c, mx).subarray(0, Math.max(0, o.length - q[2])), q[2]); else o.set(u8.subarray(a + 32, a + 32 + Math.min(c, mx)), q[2]);
      });
      r[hos[1]] = o;
    }
    return r;
  }

  // 2007 の形：誤りを直すための余分が混ざり（並びかえてある）、圧縮のしかたも別
  // 写す順：[長さ, 場所]の並び。2・3 は逆順、16 は後ろ8つが先
  var JUN = ['', '1,0', '2,0', '3,0', '1,0 1,1 1,2 1,3', '1,4 4,0', '1,5 4,1 1,0', '2,5 4,1 1,0', '4,0 4,4', '1,8 8,0', '1,9 8,1 1,0', '2,9 8,1 1,0', '4,8 8,0', '1,12 4,8 8,0', '1,13 4,9 8,1 1,0', '2,13 4,9 8,1 1,0', '16,0', '8,9 1,8 8,0', '1,17 16,1 1,0', '3,16 16,0', '4,16 16,0', '1,20 4,16 16,0', '2,20 4,16 16,0', '3,20 4,16 16,0', '8,16 16,0', '8,17 1,16 16,0', '1,25 8,17 1,16 16,0', '2,25 8,17 1,16 16,0', '4,24 8,16 16,0', '1,28 4,24 8,16 16,0', '2,28 4,24 8,16 16,0', '1,30 4,26 8,18 16,2 2,0', '16,16 16,0'].map(function (t) {
    var r = []; if (t) t.split(' ').forEach(function (q) { var a = q.split(','), n = +a[0], b = +a[1], i; for (i = 0; i < n; i++) r.push(b + (n === 2 || n === 3 ? n - 1 - i : n === 16 ? i ^ 8 : i)); }); return r;
  });
  function modosu2007(s, at, end, n) {
    var o = new Uint8Array(n), p = 0, op = s[at++], len = 0, off = 0, k, j, x;
    function shiji() {
      var h = op >> 4;
      if (h === 0) { len = (op & 15) + 0x13; off = s[at++]; op = s[at++]; len += op >> 3 & 16; off += ((op & 0x78) << 5) + 1; }
      else if (h === 1) { len = (op & 15) + 3; off = s[at++]; op = s[at++]; off += ((op & 0xf8) << 5) + 1; }
      else if (h === 2) { off = s[at++]; off |= s[at++] << 8; len = op & 7; if (!(op & 8)) { op = s[at++]; len += op & 0xf8; } else { off++; len += s[at++] << 3; op = s[at++]; len += ((op & 0xf8) << 8) + 0x100; } }
      else { len = h; off = op & 15; op = s[at++]; off += ((op & 0xf8) << 1) + 1; }
    }
    if (op >> 4 === 2) { at += 3; len = s[at - 1] & 7; }
    while (at < end && p < n) {
      if (!len) { len = op + 8; if (len === 0x17) { x = s[at++]; len += x; if (x === 255) do { x = s[at++]; x |= s[at++] << 8; len += x; } while (x === 0xffff); } }
      while (len > 0) { k = Math.min(32, len); for (j = 0; j < k && p < n; j++) o[p++] = s[at + JUN[k][j]]; at += k; len -= k; }
      if (at >= end) break; op = s[at++]; shiji();
      for (;;) { if (off > p) throw new RangeError('lz7'); while (len-- > 0 && p < n) { o[p] = o[p - off]; p++; } len = op & 7; if (len || at >= end) break; op = s[at++]; if (op >> 4 === 0) break; if (op >> 4 === 15) op &= 15; shiji(); }
    }
    return o;
  }
  function hodoku(u8, at, kosu, k, n) { var o = new Uint8Array(n), p = 0; for (var b = 0; b < kosu; b++) for (var i = 0; i < k && p < n; i++) o[p++] = u8[at + b + i * kosu]; return o; }
  function kugiri2007(u8) {
    var L = function (v, a) { return v.getUint32(a, true) + v.getUint32(a + 4, true) * 4294967296; }, DV = function (u) { return new DataView(u.buffer, u.byteOffset, u.byteLength); };
    var h = hodoku(u8, 0x80, 3, 239, 717), hv = DV(h), z = hv.getInt32(0x18, true), f = z < 0 ? h.subarray(0x20) : modosu2007(h, 0x20, 0x20 + z, 0x110), fv = DV(f);
    var page = function (a, c, n, bai) { var t = (c + 7 & ~7) * bai; if (!(n < 1e8) || !(t < 1e8)) hidoi(KOWA); var q = hodoku(u8, 0x480 + a, Math.ceil(t / 239), 239, t); return c < n ? modosu2007(q, 0, c, n) : q; };
    var pm = page(L(fv, 0x38), L(fv, 0x50), L(fv, 0x58), L(fv, 0x18)), pv = DV(pm), ad = {}, at = 0, i; for (i = 0; i + 16 <= pm.length; i += 16) { ad[Math.abs(pv.getInt32(i + 8, true))] = at; at += L(pv, i); }
    var sm = page(ad[L(fv, 0xc0)], L(fv, 0xb0), L(fv, 0xc8), L(fv, 0xd8)), sv = DV(sm), r = {}; at = 0;
    while (at + 0x40 <= sm.length) {
      var dz = L(sv, at), nl = L(sv, at + 0x20), en = L(sv, at + 0x30), np = L(sv, at + 0x38), na = ''; at += 0x40; if (nl > 500 || np * 56 > sm.length || dz > 1e9) break; if (nl) { for (i = 0; i < nl; i += 2) { var ch = sv.getUint16(at + i, true); if (ch) na += String.fromCharCode(ch); } at += nl; }
      var hos = /^AcDb:(Header|Classes|Handles|AcDbObjects)$/.exec(na), o = hos ? new Uint8Array(dz) : null;
      for (i = 0; i < np; i++, at += 56) { if (!o) continue; var a = ad[L(sv, at + 16)], un = L(sv, at + 24), co = L(sv, at + 32); if (a == null || !(un < 1e8) || !(co < 1e8)) continue; var al = co + 7 & ~7, q = en === 4 ? hodoku(u8, 0x480 + a, Math.ceil(al / 251), 251, al) : u8.subarray(0x480 + a); q = co < un ? modosu2007(q, 0, co, un) : q.subarray(0, un); var d0 = L(sv, at); o.set(q.subarray(0, Math.max(0, dz - d0)), d0); }
      if (o) r[hos[1]] = o;
    }
    return r;
  }

  function bashoHyo(u) {   // 番号 → 図形の場所
    var r = [], at = 0;
    while (at + 2 <= u.length) {
      var z = u[at] << 8 | u[at + 1]; if (z <= 2) break; var y = new Yomi(u, (at + 2) * 8, Math.min(u.length, at + z) * 8), h = 0, b = 0;
      while (y.p < y.e) { h += y.MC(); b += y.MC(true); r.push([h, b]); } at += z + 2;
    }
    return r;
  }

  var TOKEI = { 1: 'TEXT', 2: 'ATTRIB', 7: 'INSERT', 8: 'MINSERT', 10: 'VERTEX', 11: 'VERTEX3', 15: 'POLYLINE', 16: 'POLYLINE3', 17: 'ARC', 18: 'CIRCLE', 19: 'LINE', 28: '3DFACE', 29: 'MESH', 30: 'MESH', 31: 'SOLID', 32: 'TRACE', 35: 'ELLIPSE', 36: 'SPLINE', 37: 'REGION', 38: '3DSOLID', 39: 'BODY', 44: 'MTEXT', 45: 'LEADER', 46: 'TOLERANCE', 47: 'MLINE', 74: 'OLE2FRAME', 77: 'LWPOLYLINE', 78: 'HATCH', 498: 'ACAD_PROXY_ENTITY' };
  for (var q0 = 20; q0 < 27; q0++) TOKEI[q0] = 'DIMENSION';

  function yomu(u8, opt) {
    var na = String.fromCharCode.apply(null, u8.subarray(0, 6)), ver = +((/^AC(\d{4})$/.exec(na) || [])[1] || 0); if (!ver) hidoi('DWG の形になっていません');
    if (ver === 1009) return r12(u8);
    if (ver < 1015) hidoi('この版の DWG（' + na + '）は読めません。CAD で DXF か PDF に書き出してから入れてください');
    var K = ver === 1015 ? kugiri2000(u8) : ver === 1021 ? kugiri2007(u8) : kugiri2004(u8); if (!K.Handles || !K.AcDbObjects) hidoi(KOWA);
    var cp = u8[0x13] | u8[0x14] << 8, dec = new TextDecoder(cp >= 28 && cp <= 37 ? ['windows-1250', 'windows-1251', 'windows-1252', 'windows-1252', 'windows-1253', 'windows-1254', 'windows-1255', 'windows-1256', 'windows-1257', 'windows-874'][cp - 28] : cp === 39 ? 'gb18030' : cp === 40 ? 'euc-kr' : cp === 41 ? 'big5' : 'shift_jis');
    var hi = ver >= 1032 || ver >= 1024 && u8[0x0b] > 3, U = ver >= 1021, O = K.AcDbObjects, list = bashoHyo(K.Handles), hen = {}, cls = {}, kazu = { n: 0, ng: 0, zure: {} };

    // クラス（500番からの部品の名前）
    try {
      var c = K.Classes, y = new Yomi(c, 16 * 8), z = y.RL(), ue = 0, i = 500;
      if (U) {
        if (hi) y.RL(); var b0 = y.p, bs = y.RL(), st = mojiretsu(c, b0 + bs); while (st && st.p < st.e) { st.TU(); st.TU(); cls[i++] = st.TU(); }
      } else {
        ue = y.p + z * 8; if (ver >= 1018) { y.BS(); y.RC(); y.RC(); y.B(); }
        while (y.p < ue - 8) { var no = y.BS(); y.BS(); y.TV(dec); y.TV(dec); cls[no] = y.TV(dec); y.B(); y.BS(); if (ver >= 1018) { y.BL(); y.BS(); y.BS(); y.BL(); y.BL(); } }
      }
    } catch (e) { }
    // 線の種類の倍率
    try {
      var h = new Yomi(K.Header, 16 * 8), k; h.RL(); if (hi) h.RL(); if (U) h.RL(); if (ver >= 1027) h.BLL(); h.BD(); h.BD(); h.BD(); h.BD(); if (!U) for (k = 0; k < 4; k++) h.TV(dec); h.BL(); h.BL(); if (ver < 1018) h.H(0);
      for (k = 0; k < 9 + (ver >= 1018 ? 1 : 0) + 11; k++) h.B(); for (k = 0; k < 8; k++) h.BS(); if (ver >= 1018) { h.BL(); h.BL(); h.BL(); } for (k = 0; k < 19; k++) h.BS();
      var lts = h.BD(); hen._ = lts; if (lts > 1e-6 && lts < 1e6) hen.$LTSCALE = String(lts);
    } catch (e) { }

    function mojiretsu(u, eb) {   // 2007 からは、字だけ別の所にまとまっている。eb は図形の中身の終わり
      var y = new Yomi(u, eb - 1); if (!y.B()) return null; y.p = eb - 17; var n = y.RS(), s = eb - 17; if (n & 0x8000) { y.p = eb - 33; n = (n & 0x7fff) + y.RS() * 32768; s = eb - 33; } return new Yomi(u, s - n, s);
    }
    var lays = {}, lts2 = {}, bh = {}, E = {}, jun = [], LAY0 = null;
    function hitotsu(han, at) {
      if (at < 0 || at >= O.length) return; var y = new Yomi(O, at * 8), size = y.MS(), hz = 0; if (size > O.length - at) return; if (ver >= 1024) hz = y.MC();
      var st = y.p, owari = st + size * 8, t, eb; y.e = owari;
      if (ver >= 1024) { var m = y.BB(); t = m === 0 ? y.RC() : m === 1 ? y.RC() + 0x1f0 : y.RS(); eb = owari - hz; } else { t = y.BS(); eb = st + y.RL(); }
      var nm = TOKEI[t] || (t >= 500 ? cls[t] || '' : ''), hyo = t === 49 || t === 51 || t === 57; if (!nm && !hyo) return;
      if (t >= 500 && !/^(ACAD_TABLE|MULTILEADER|LWPOLYLINE|HATCH|IMAGE|WIPEOUT|ARC_DIMENSION|LARGE_RADIAL_DIMENSION|ACAD_PROXY_ENTITY)$/.test(nm)) return;
      if (/_DIMENSION$/.test(nm)) nm = 'DIMENSION';
      var ji = U ? mojiretsu(O, eb) : null, T = function () { return U ? ji ? ji.TU() : '' : y.TV(dec); }, x, i;
      var me = y.H(0), n; while ((n = y.BS())) { y.H(0); y.p += n * 8; if (y.p > eb) throw new RangeError('eed'); }
      var hy = new Yomi(O, eb, owari), KZ = function (n) { if (n > owari - st) throw new RangeError('kazu'); return n; }, HH = function () { return hy.p < owari - 7 ? hy.H(me) : 0; };
      if (hyo) {
        var nr = KZ(y.BL()), xd = ver >= 1018 ? !y.B() : true; if (ver >= 1027) y.B(); var name = T(); if (U) y.BS(); else { y.B(); y.BS(); y.B(); }
        HH(); for (i = 0; i < nr; i++) HH(); if (xd) HH();
        if (t === 51) { var fl = y.BS(), co = iroC(y, ver, T); HH(); HH(); if (U) HH(); lays[me] = { na: name, off: fl & 1 || fl & 2 || co.i < 0, co: co, lt: HH() }; if (name === '0') LAY0 = me; }
        else if (t === 57) { T(); y.BD(); y.RC(); var nd = y.RC(), ds = []; for (i = 0; i < nd; i++) { ds.push(y.BD()); y.BS(); y.RD(); y.RD(); y.BD(); y.BD(); y.BS(); } lts2[me] = { na: name, d: ds }; }
        else { y.B(); y.B(); y.B(); y.B(); y.B(); if (ver >= 1018) y.BL(); bh[me] = { na: name, b: y.D3() }; }
        return;
      }
      if (y.B()) { var gz = ver >= 1024 ? y.BLL() : y.RL(); y.p += gz * 8; if (y.p > eb) throw new RangeError('gz'); }
      var mode = y.BB(), rn = KZ(y.BL()), xdi = ver >= 1018 ? !y.B() : true; if (ver >= 1027) y.B(); var nolink = ver < 1018 ? y.B() : 1;
      var ci = y.BS(), tc = null, book = false; if (ver >= 1018) { if (ci & 0x8000) tc = y.BL(); if (ci & 0x4000) book = true; if (ci & 0x2000) y.BL(); ci &= 0x1ff; }
      if (ci & 0x8000) ci -= 65536; if (tc != null) { var kd = tc >>> 24; if (kd === 0xc3) { ci = tc & 255; tc = null; } else if (kd === 0xc0) { ci = 256; tc = null; } else if (kd === 0xc1) { ci = 0; tc = null; } else tc &= 0xffffff; }
      var lsc = y.BD(), lf = y.BB(), pf = y.BB(), mf = 0; if (U) { mf = y.BB(); y.RC(); } if (ver >= 1024) { y.B(); y.B(); y.B(); } var inv = y.BS(); y.RC();
      var own = mode === 0 ? HH() : 0; for (i = 0; i < rn; i++) HH(); if (xdi) HH(); var prv = 0, nx = 0; if (!nolink) { prv = HH(); nx = HH(); } else nx = me + 1; if (book) HH(); var lh = HH(), th = lf === 3 ? HH() : 0; if (mf === 3) HH(); if (pf === 3) HH();
      var e = { t: nm, c: [], v: [], me: me, own: own, mode: mode, nx: nx }, S = function () { for (var i = 0; i < arguments.length; i += 2) { e.c.push(arguments[i]); e.v.push(arguments[i + 1]); } };
      e.lh = lh; e.th = th; e.lf = lf; if (mode === 1) S(67, 1); if (inv & 1) S(60, 1); if (tc != null) S(420, tc); else if (ci !== 256) S(62, ci); if (lsc !== 1) S(48, lsc);
      var ue3 = function (n) { if (n[2] < 0) S(230, -1); }, p, k, a, tate;
      switch (nm) {
        case 'LINE': x = y.B(); a = y.RD(); k = y.DD(a); p = y.RD(); i = y.DD(p); if (!x) { x = y.RD(); y.DD(x); } y.BT(ver); y.BE(ver); S(10, a, 20, p, 11, k, 21, i); tate = 1; break;
        case 'CIRCLE': case 'ARC': p = y.D3(); a = y.BD(); y.BT(ver); ue3(y.BE(ver)); S(10, p[0], 20, p[1], 40, a); if (nm === 'ARC') S(50, y.BD() * 180 / Math.PI, 51, y.BD() * 180 / Math.PI); tate = 1; break;
        case 'ELLIPSE': p = y.D3(); a = y.D3(); ue3(y.D3()); S(10, p[0], 20, p[1], 11, a[0], 21, a[1], 40, y.BD(), 41, y.BD(), 42, y.BD()); tate = 1; break;
        case 'TEXT': case 'ATTRIB': {
          var f = y.RC(); if (!(f & 1)) y.RD(); p = y.R2(); a = f & 2 ? null : [y.DD(p[0]), y.DD(p[1])]; ue3(y.BE(ver)); y.BT(ver); if (!(f & 4)) y.RD(); S(10, p[0], 20, p[1]); if (!(f & 8)) S(50, y.RD() * 180 / Math.PI); S(40, y.RD()); if (!(f & 16)) S(41, y.RD());
          x = T(); if (!(f & 32)) y.BS(); S(1, x); var ha = f & 64 ? 0 : y.BS(), va = f & 128 ? 0 : y.BS(); if (ha) S(72, ha); if (va) S(nm === 'TEXT' ? 73 : 74, va); if (a && (ha || va)) S(11, a[0], 21, a[1]);
          if (nm === 'TEXT') tate = 1; else { if (ver >= 1024) y.RC(); if (ver >= 1032 && y.RC() > 1) break; T(); y.BS(); S(70, y.RC()); } break;
        }
        case 'MTEXT': p = y.D3(); y.D3(); a = y.D3(); S(10, p[0], 20, p[1], 11, a[0], 21, a[1], 41, y.BD()); if (U) y.BD(); S(40, y.BD(), 71, y.BS()); y.BS(); y.BD(); y.BD(); S(1, T()); y.BS(); S(44, y.BD()); break;
        case 'LWPOLYLINE': {
          var g = y.BS(); if (g & 4) y.BD(); if (g & 8) y.BD(); if (g & 2) y.BD(); if (g & 1) ue3(y.D3()); n = y.BL(); var nb = g & 16 ? y.BL() : 0, ni = g & 1024 ? y.BL() : 0, nw = g & 32 ? y.BL() : 0; if (n > 1e6) throw new RangeError('lw');
          var X = 0, Y = 0, P = []; for (i = 0; i < n; i++) { if (i) { X = y.DD(X); Y = y.DD(Y); } else { X = y.RD(); Y = y.RD(); } P.push([X, Y, 0]); } for (i = 0; i < nb; i++) { x = y.BD(); if (P[i]) P[i][2] = x; } for (i = 0; i < ni; i++) y.BL(); for (i = 0; i < nw; i++) { y.BD(); y.BD(); }
          S(70, g & 512 ? 1 : 0); P.forEach(function (q) { S(10, q[0], 20, q[1]); if (q[2]) S(42, q[2]); }); tate = 1; break;
        }
        case 'INSERT': case 'MINSERT': case 'ACAD_TABLE': {
          if (nm === 'ACAD_TABLE') { if (ver >= 1024) { e.t = 'ACAD_TABLE'; e.nai = 1; break; } }
          p = y.D3(); var s = [1, 1, 1]; x = y.BB(); if (x === 1) { s[1] = y.DD(1); s[2] = y.DD(1); } else if (x === 2) s[0] = s[1] = s[2] = y.RD(); else if (x === 0) { s[0] = y.RD(); s[1] = y.DD(s[0]); s[2] = y.DD(s[0]); }
          S(10, p[0], 20, p[1], 41, s[0], 42, s[1], 50, y.BD() * 180 / Math.PI); ue3(y.D3()); var at2 = y.B(), on = at2 && ver >= 1018 ? KZ(y.BL()) : 0;
          if (nm === 'MINSERT') S(70, y.BS(), 71, y.BS(), 44, y.BD(), 45, y.BD()); e.t = 'INSERT'; e.blk = HH(); if (at2) { if (ver >= 1018) { e.ko = []; for (i = 0; i < on; i++) e.ko.push(HH()); } else { e.ko1 = HH(); e.ko2 = HH(); } } tate = nm !== 'ACAD_TABLE'; break;
        }
        case 'DIMENSION': HH(); e.blk = HH(); break;
        case 'VERTEX': x = y.RC(); p = y.D3(); a = y.BD(); if (a >= 0) y.BD(); if (ver >= 1024) y.BL(); S(70, x, 10, p[0], 20, p[1], 42, y.BD()); y.BD(); tate = 1; break;
        case 'VERTEX3': e.t = 'VERTEX'; S(70, y.RC() & 16); p = y.D3(); S(10, p[0], 20, p[1]); tate = 1; break;
        case 'POLYLINE': case 'POLYLINE3':
          if (nm === 'POLYLINE') { S(70, y.BS() & 1); y.BS(); y.BD(); y.BD(); y.BT(ver); y.BD(); ue3(y.BE(ver)); } else { e.t = 'POLYLINE'; y.RC(); S(70, y.RC() & 1); }
          if (ver >= 1018) { n = KZ(y.BL()); e.ko = []; for (i = 0; i < n; i++) e.ko.push(HH()); } else { e.ko1 = HH(); e.ko2 = HH(); } tate = 1; break;
        case 'SOLID': case 'TRACE': y.BT(ver); y.BD(); for (i = 0; i < 4; i++) { p = y.R2(); S(10 + i, p[0], 20 + i, p[1]); } ue3(y.BE(ver)); tate = 1; break;
        case '3DFACE': x = y.B(); k = y.B(); p = [y.RD(), y.RD(), k ? 0 : y.RD()]; S(10, p[0], 20, p[1]); for (i = 1; i < 4; i++) { p = [y.DD(p[0]), y.DD(p[1]), y.DD(p[2])]; S(10 + i, p[0], 20 + i, p[1]); } break;
        case 'LEADER': y.B(); y.BS(); y.BS(); n = y.BL(); if (n > 1e5) throw new RangeError('ld'); for (i = 0; i < n; i++) { p = y.D3(); S(10, p[0], 20, p[1]); } break;
        case 'SPLINE': {
          var sc = y.BL(); if (ver >= 1027) { x = y.BL(); k = y.BL(); if (x & 1 && k !== 15) sc = 2; else sc = 1; } S(71, y.BL());
          if (sc === 2) { y.BD(); y.D3(); y.D3(); n = y.BL(); if (n > 1e5) throw new RangeError('sp'); for (i = 0; i < n; i++) { p = y.D3(); S(11, p[0], 21, p[1]); } }
          else { y.B(); y.B(); y.B(); y.BD(); y.BD(); a = y.BL(); n = y.BL(); k = y.B(); if (n > 1e5 || a > 1e5) throw new RangeError('sp'); for (i = 0; i < a; i++) S(40, y.BD()); for (i = 0; i < n; i++) { p = y.D3(); S(10, p[0], 20, p[1]); if (k) S(41, y.BD()); } }
          tate = 1; break;
        }
        case 'MLINE': {
          y.BD(); y.RC(); y.D3(); y.D3(); var toji = y.BS() & 2, ln = y.RC(), nv = y.BS(), L = []; for (i = 0; i < ln; i++) L.push([]);
          for (i = 0; i < nv; i++) { p = y.D3(); y.D3(); a = y.D3(); for (k = 0; k < ln; k++) { n = y.BS(); x = 0; for (var j = 0; j < n; j++) { var w = y.BD(); if (!j) x = w; } L[k].push(p[0] + a[0] * x, p[1] + a[1] * x); n = y.BS(); while (n--) y.BD(); } }
          e.t = 'MLINE'; e.sen = L; e.toji = toji; tate = 1; break;
        }
        case 'HATCH': {
          if (ver >= 1018) { y.BL(); y.BL(); y.BD(); y.BD(); y.BL(); y.BD(); n = y.BL(); for (i = 0; i < n; i++) { y.BD(); iroC(y, ver, T); } T(); }
          y.BD(); ue3(y.D3()); T(); if (!y.B()) break; S(70, 1); y.B(); n = y.BL(); S(91, n); if (n > 1e5) throw new RangeError('ht');
          for (i = 0; i < n; i++) {
            var pf2 = y.BL(), m2, bb; S(92, pf2); if (pf2 & 2) { bb = y.B(); S(72, bb, 73, y.B()); m2 = y.BL(); S(93, m2); while (m2-- > 0) { p = y.R2(); S(10, p[0], 20, p[1]); if (bb) S(42, y.BD()); } }
            else {
              m2 = y.BL(); S(93, m2); while (m2-- > 0) {
                x = y.RC(); S(72, x); p = y.R2 && x < 4 ? y.R2() : null; if (p) S(10, p[0], 20, p[1]);
                if (x === 1) { p = y.R2(); S(11, p[0], 21, p[1]); } else if (x === 2) S(40, y.BD(), 50, y.BD() * 180 / Math.PI, 51, y.BD() * 180 / Math.PI, 73, y.B()); else if (x === 3) { p = y.R2(); S(11, p[0], 21, p[1], 40, y.BD(), 50, y.BD() * 180 / Math.PI, 51, y.BD() * 180 / Math.PI, 73, y.B()); }
                else if (x === 4) {
                  S(94, y.BL()); var ra = y.B(); S(73, ra, 74, y.B()); var nk = y.BL(), nc = y.BL(); if (nk > 1e5 || nc > 1e5) throw new RangeError('hs'); S(95, nk, 96, nc); while (nk--) S(40, y.BD()); while (nc--) { p = y.R2(); S(10, p[0], 20, p[1]); if (ra) S(42, y.BD()); }
                  if (ver >= 1024) { var nf = y.BL(); S(97, nf); if (nf) { while (nf--) y.R2(); y.R2(); y.R2(); } }
                } else throw new RangeError('hk');
              }
            }
            y.BL();
          }
          break;
        }
      }
      var za = ver >= 1021 ? (ji ? null : eb - 1) : eb; if (tate && za != null && y.p !== za) { kazu.zure[nm] = (kazu.zure[nm] || 0) + 1; if (y.p > eb) throw new RangeError('over'); if (opt && opt.miru) opt.miru(e, y.p, za); }
      E[me] = e; jun.push(e);
    }
    list.forEach(function (q) { kazu.n++; try { hitotsu(q[0], q[1]); } catch (e) { if (!(e instanceof RangeError)) throw e; kazu.ng++; } });

    // DXF と同じ並びに直す
    var lay = {}, lt = {}, blk = {}, ent = [];
    Object.keys(lts2).forEach(function (h) { var l = lts2[h], e = { t: 'LTYPE', c: [2], v: [l.na] }; l.d.forEach(function (d) { e.c.push(49); e.v.push(d); }); lt[h] = e; });
    Object.keys(lays).forEach(function (h) { var l = lays[h], e = { t: 'LAYER', c: [2, 62, 6], v: [l.na, l.off ? -7 : Math.abs(l.co.i) || 7, (lts2[l.lt] || { na: '' }).na] }; if (l.co.rgb != null) { e.c.push(420); e.v.push(l.co.rgb); } lay[h] = e; });
    Object.keys(bh).forEach(function (h) { blk[h] = { t: 'BLOCK', c: [2, 10, 20], v: ['H' + h, bh[h].b[0], bh[h].b[1]], n: [] }; });
    jun.sort(function (a, b) { return a.me - b.me; }).forEach(function (e) {
      if (e.t === 'VERTEX' || e.t === 'ATTRIB') return; var L = lays[e.lh], T2 = lts2[e.th]; e.c.push(8); e.v.push(L ? L.na : '0'); if (e.lf === 1) { e.c.push(6); e.v.push('BYBLOCK'); } else if (e.lf === 2) { e.c.push(6); e.v.push('CONTINUOUS'); } else if (T2) { e.c.push(6); e.v.push(T2.na); }
      if (e.blk) { e.c.push(2); e.v.push('H' + e.blk); }
      var saki = e.mode ? ent : (blk[e.own] || {}).n; if (!saki) return; saki.push(e); if (e.t !== 'POLYLINE' && e.t !== 'INSERT') return;
      var ko = []; if (e.ko) ko = e.ko.map(function (h) { return E[h]; }); else if (e.ko1) for (var k = e.ko1, n = 0; k && n < 1e6; n++) { var q = E[k]; if (!q) break; ko.push(q); if (k === e.ko2) break; k = q.nx; }
      ko.forEach(function (q) { if (!q || q.t !== 'VERTEX' && q.t !== 'ATTRIB') return; var l = lays[q.lh]; q.c.push(8); q.v.push(l ? l.na : '0'); if (e.mode === 1 && q.c.indexOf(67) < 0) { q.c.push(67); q.v.push(1); } saki.push(q); });
    });
    return { hen: hen, lay: lay, lt: lt, blk: blk, ent: ent, ver: ver, kowa: kazu.ng, kazu: kazu, cls: cls };
  }
  // ---------------- R12（AC1009）：ビットではなくバイトで並ぶ古い形 ----------------
  function r12(u8) {
    var d = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), dec = new TextDecoder('shift_jis'), W = function (a) { return d.getUint16(a, true); }, L = function (a) { return d.getUint32(a, true); }, F = function (a) { return d.getFloat64(a, true); };
    var na = function (a, n) { var e = a; while (e < a + n && u8[e]) e++; return dec.decode(u8.subarray(a, e)); };
    var hyo = function (i, f) { var a = 0x2c + i * 10, z = W(a), n = W(a + 2), p = L(a + 6), r = []; if (p + z * n > u8.length) hidoi(KOWA); for (var j = 0; j < n; j++) r.push(f(p + j * z)); return r; };
    var hen = {}, lt = {}, lay = {}, blk = {}, kowa = 0, lts = F(0x132); if (lts > 1e-6 && lts < 1e6) hen.$LTSCALE = String(lts);
    var LT = hyo(3, function (p) { var e = { t: 'LTYPE', c: [2], v: [na(p + 1, 32)] }, n = Math.min(12, u8[p + 84]); for (var i = 0; i < n; i++) { e.c.push(49); e.v.push(F(p + 93 + i * 8)); } return e; }); LT.forEach(function (e, i) { lt[i] = e; });
    var LA = hyo(1, function (p) { return { t: 'LAYER', c: [2, 62, 6, 70], v: [na(p + 1, 32), d.getInt16(p + 35, true), (LT[W(p + 37)] || { v: [''] }).v[0], u8[p] & 1] }; }); LA.forEach(function (e, i) { lay[i] = e; });
    var BA = hyo(0, function (p) { return L(p + 35) & 0xffffff; });   // ブロックの表 → 図形の場所
    function yomi(a, z, saki) {   // 並んでいる図形を順に読む
      var B = null;
      while (a + 8 <= z) {
        var t = u8[a], f = u8[a + 1], n = W(a + 2), at = a + 8, owari = a + n - 2, o = W(a + 6), s0 = a; if (n < 8 || a + n > u8.length) { kowa++; break; } a += n; if (t & 128) continue;
        var e = { t: '', c: [8], v: [(LA[W(s0 + 4)] || { v: ['0'] }).v[0]] }, S = function () { for (var i = 0; i < arguments.length; i += 2) { e.c.push(arguments[i]); e.v.push(arguments[i + 1]); } }, D = function () { if (at + 8 > owari) throw new RangeError('end'); at += 8; return F(at - 8); }, x, i;
        try {
          if (f & 64) { x = u8[at++]; if (x & 2) at += 2 + W(at); if (x & 4) S(67, 1); } if (f & 1) S(62, u8[at++]); if (f & 2) { i = W(at); at += 2; if (i === 0x7ffe) S(6, 'BYBLOCK'); else if (LT[i]) S(6, LT[i].v[0]); }
          if (f & 4 && t !== 1 && t !== 21) at += 8; if (f & 8) at += 8; if (f & 32) at += 1 + u8[at]; if (f & 64 && x & 4) at += 2;
          switch (t) {
            case 1: case 21: e.t = 'LINE'; i = owari - at >= 48; S(10, D(), 20, D()); if (i) D(); S(11, D(), 21, D()); break;
            case 3: e.t = 'CIRCLE'; S(10, D(), 20, D(), 40, D()); break;
            case 8: e.t = 'ARC'; S(10, D(), 20, D(), 40, D(), 50, D() * 180 / Math.PI, 51, D() * 180 / Math.PI); break;
            case 9: case 11: e.t = 'SOLID'; for (i = 0; i < 4; i++) S(10 + i, D(), 20 + i, D()); break;
            case 22: e.t = '3DFACE'; x = owari - at >= 96; for (i = 0; i < 4; i++) { S(10 + i, D(), 20 + i, D()); if (x) D(); } break;
            case 7: case 16: {
              e.t = t === 7 ? 'TEXT' : 'ATTRIB'; S(10, D(), 20, D(), 40, D()); var k = W(at); at += 2; if (at + k > owari) throw new RangeError('end'); S(1, na(at, k)); at += k; if (t === 16) break;
              if (o & 1) S(50, D() * 180 / Math.PI); if (o & 2) S(41, D()); if (o & 4) D(); if (o & 8) at++; if (o & 16) at++; if (o & 32) S(72, u8[at++]); if (o & 64) S(11, D(), 21, D()); if (o & 256) S(73, u8[at++]); break;
            }
            case 12: x = [D(), D()]; B = { t: 'BLOCK', c: [2, 10, 20], v: ['B' + s0, x[0], x[1]], n: [] }; blk[s0] = B; continue;
            case 13: B = null; continue;
            case 14: e.t = 'INSERT'; i = W(at); at += 2; S(2, 'B' + BA[i], 10, D(), 20, D()); if (o & 1) S(41, D()); if (o & 2) S(42, D()); if (o & 4) S(50, D() * 180 / Math.PI); if (o & 8) D(); if (o & 16) { S(70, W(at)); at += 2; } if (o & 32) { S(71, W(at)); at += 2; } if (o & 64) S(44, D()); if (o & 128) S(45, D()); break;
            case 17: e.t = 'SEQEND'; break;
            case 19: e.t = 'POLYLINE'; S(70, o & 1 ? u8[at] : 0); break;
            case 20: e.t = 'VERTEX'; S(10, D(), 20, D()); if (o & 1) D(); if (o & 2) D(); if (o & 4) S(42, D()); S(70, o & 8 ? u8[at] : 0); break;
            case 23: e.t = 'DIMENSION'; S(2, 'B' + BA[W(at)]); break;
            default: continue;
          }
          (B ? B.n : saki).push(e);
        } catch (q) { if (!(q instanceof RangeError)) throw q; kowa++; }
      }
    }
    var ent = [], b0 = L(0x1c), b1 = L(0x24) - 32; BA = BA.map(function (x) { return x + b0; }); yomi(b0, b1, []); yomi(L(0x14), L(0x18), ent);
    return { hen: hen, lay: lay, lt: lt, blk: blk, ent: ent, ver: 1009, kowa: kowa, kazu: { n: ent.length, ng: kowa, zure: {} } };
  }

  function iroC(y, ver, T) {
    var i = y.BS(); if (ver < 1018) return { i: i & 0x8000 ? i - 65536 : i };
    var c = y.BL(), f = y.RC(), k = c >>> 24; if (f & 1) T(); if (f & 2) T(); return k === 0xc2 ? { i: 7, rgb: c & 0xffffff } : { i: k === 0xc3 ? c & 255 : k === 0xc0 ? 256 : i || 7 };
  }
  var api = { yomu: yomu, Yomi: Yomi, modosu: modosu, kugiri2007: kugiri2007 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NTSM_DWG = api;
})(typeof window !== 'undefined' ? window : this);
