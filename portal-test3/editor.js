/* 書き込みのエディタ（2026-12-06 ユーザー構想。お手本は iPad の「Documents」の書き込み）
   写真・PDF の1ページの上に、ペン・マーカー・線・矢印・四角・丸・文字・写真の貼り付け・切り取りができる。
   書いたものは「物」として残す（あとで動かす・消す・直すができる）。元の写真には手を付けない。
   使い方：PEditor.open({ src: 元の絵(dataURL), objs: [...], crop: null, images: { key: dataURL }, title, pickImage: () => Promise<dataURL|null> })
          → 完了で { objs, crop, images, dataUrl(書き込んだ絵 JPEG), w, h }、キャンセルで null
          PEditor.render(元の絵, objs, crop, images) → Promise<canvas>（プレビュー・PDF 用）
   sheet: true＝白紙モード（12/07 追加変更報告）：切り取りは貼った写真ごと（img の cr）。maxImg＝貼る写真の長い辺、selectLast＝最後の物を選んで開く
   1回目は追加変更報告だけ。2回目に写真タブ・資料タブからも使う（同じ部品のまま） */
(function (G) {
  'use strict';
  if (G.PEditor) return;
  var COLORS = [['赤', '#e00000'], ['青', '#1060e0'], ['黒', '#111111'], ['白', '#ffffff'], ['黄', '#ffd400'], ['緑', '#0a9a3c']];
  var WIDTHS = [['細', 0.0035], ['中', 0.007], ['太', 0.014]];   // 絵の長い辺に対する割合（写真の大きさが違っても見え方をそろえる）
  var SIZES = [['小', 0.025], ['中', 0.04], ['大', 0.06], ['特大', 0.09]];
  var TOOLS = [
    ['move', '✋', '選ぶ'], ['pen', '✏️', 'ペン'], ['marker', '🖍', 'マーカー'], ['line', '／', '線'], ['arrow', '↗', '矢印'],
    ['rect', '▢', '四角'], ['ellipse', '◯', '丸'], ['text', 'Ａ', '文字'], ['eraser', '⌫', '消しゴム'], ['image', '🖼', '貼る'], ['crop', '✂', '切り取り']
  ];
  var CSS = '' +
    '.pe-root{position:fixed;inset:0;z-index:2147483000;background:#2b2d31;display:flex;flex-direction:column;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Yu Gothic UI","Hiragino Sans",Meiryo,sans-serif;color:#111;touch-action:none;-webkit-user-select:none;user-select:none;padding-top:env(safe-area-inset-top,0px)}' +
    '.pe-top{display:flex;align-items:center;gap:6px;padding:8px 10px;background:#fff;border-bottom:2px solid #111}' +
    '.pe-top .pe-t{flex:1;min-width:0;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.pe-btn{font:inherit;font-weight:700;font-size:.85rem;border:1.5px solid #555;border-radius:6px;background:#fff;color:#111;padding:8px 11px;cursor:pointer;min-height:40px;white-space:nowrap}' +
    '.pe-btn.dark{background:#111;border-color:#111;color:#fff}' +
    /* ページ（メモ。2026-12-07 ユーザー指示：2ページ以上）：◀ 2/3 ▶ ＋ページ */
    '.pe-pg{display:flex;align-items:center;gap:4px;flex:none}' +
    '.pe-pgn{font-weight:800;font-size:.9rem;min-width:46px;text-align:center;white-space:nowrap}' +
    '.pe-brk{display:none}' +
    '.pe-btn:disabled{opacity:.35;cursor:default}' +
    '.pe-stage{flex:1;position:relative;overflow:hidden;min-height:0}' +
    '.pe-stage canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block}' +
    '.pe-opts{display:flex;align-items:center;gap:6px;padding:7px 10px;background:#f2f3f5;border-top:1.5px solid #888;overflow-x:auto;-webkit-overflow-scrolling:touch;min-height:54px}' +
    '.pe-opts .sep{width:1px;align-self:stretch;background:#999;margin:0 4px;flex:none}' +
    '.pe-col{width:34px;height:34px;border-radius:50%;border:2px solid #777;flex:none;cursor:pointer}' +
    '.pe-col.on{outline:3px solid #111;outline-offset:2px}' +
    '.pe-chip{font:inherit;font-size:.85rem;font-weight:700;padding:7px 12px;border-radius:16px;border:1.5px solid #666;background:#fff;color:#222;flex:none;cursor:pointer;white-space:nowrap}' +
    '.pe-chip.on{background:#111;border-color:#111;color:#fff}' +
    '.pe-note{font-size:.82rem;font-weight:700;color:#222;white-space:nowrap}' +
    '.pe-pick{display:flex;gap:6px;flex:none}' +
    '.pe-tools{display:flex;gap:4px;padding:6px 6px calc(6px + env(safe-area-inset-bottom,0px));background:#fff;border-top:1.5px solid #888;overflow-x:auto;-webkit-overflow-scrolling:touch}' +
    '.pe-tool{flex:none;min-width:58px;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 4px;border:1.5px solid #888;border-radius:8px;background:#fff;color:#111;font:inherit;cursor:pointer}' +
    '.pe-tool .i{font-size:1.25rem;line-height:1.2}' +
    '.pe-tool .l{font-size:.72rem;font-weight:700}' +
    '.pe-tool.on{background:#111;border-color:#111;color:#fff}' +
    '.pe-dlg{position:absolute;inset:0;background:rgba(0,0,0,.5);display:flex;align-items:flex-start;justify-content:center;padding-top:12vh;z-index:5}' +
    '.pe-dlg .bx{background:#fff;border-radius:10px;padding:14px;width:min(92vw,460px);box-shadow:0 4px 18px rgba(0,0,0,.4)}' +
    '.pe-dlg .bx b{display:block;margin-bottom:8px}' +
    '.pe-dlg textarea{width:100%;min-height:90px;font-size:16px;padding:8px;border:1.5px solid #777;border-radius:6px;box-sizing:border-box;-webkit-user-select:text;user-select:text}' +
    '.pe-dlg .row{display:flex;gap:8px;margin-top:10px}.pe-dlg .row .pe-btn{flex:1}' +
    '.pe-hint{position:absolute;left:50%;top:10px;transform:translateX(-50%);background:rgba(0,0,0,.75);color:#fff;font-size:.85rem;font-weight:700;padding:6px 12px;border-radius:14px;pointer-events:none;white-space:nowrap;max-width:94%;overflow:hidden;text-overflow:ellipsis}' +
    /* スマホ（2026-12-07 ユーザー指示）：上の段（色・太さ）は横にはみ出さず画面の幅に収める。下の段（道具）は画面の幅で2段 */
    '@media (max-width:600px){' +
    '.pe-opts{flex-wrap:wrap;overflow-x:visible;gap:5px;padding:6px 8px;min-height:0}' +
    '.pe-opts .sep{margin:0 2px}' +
    '.pe-col{width:30px;height:30px}' +
    '.pe-chip{padding:6px 10px}' +
    '.pe-note{white-space:normal;line-height:1.4}' +
    /* 上の段：題名がつぶれる（2026-12-07 ユーザー指示）→ スマホは題名を1行目、ボタンを2行目に */
    '.pe-top{flex-wrap:wrap;row-gap:6px;padding:6px 8px}' +
    '.pe-top .pe-t{order:-3;flex:1 1 100%;font-size:.9rem}' +
    '.pe-top.has-pg .pe-t{flex:1 1 0}' +
    '.pe-top .pe-pg{order:-2}.pe-top .pe-pg .pe-btn{flex:none;padding:8px 10px}' +
    '.pe-top .pe-brk{display:block;order:-1;flex-basis:100%;height:0}' +
    '.pe-top .pe-btn{flex:1 1 auto;padding:8px 6px}' +
    /* 写真の3つのボタンは1行（字は2行に分ける） */
    '.pe-pick{width:100%}' +
    '.pe-pick .pe-btn{flex:1 1 0;min-width:0;padding:6px 3px;font-size:.8rem;line-height:1.3}' +
    '.pe-pick .pe-btn span{display:block}' +
    '.pe-tools{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;overflow-x:visible}' +
    '.pe-tool{min-width:0;padding:5px 2px}' +
    '.pe-tool .l{white-space:nowrap}' +
    '}';

  /* 「その場で撮影」は Android だけ（2026-12-07 ユーザー決定）。iPhone・iPad は「端末から選ぶ」で撮れる。Android 14 以上の Chrome は「端末から選ぶ」にカメラが出ないことがある */
  var IS_ANDROID = /Android/i.test(navigator.userAgent || '');

  function loadImg(src) {
    return new Promise(function (ok, ng) {
      if (!src) { ng(new Error('絵がありません')); return; }
      var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ng(new Error('絵を読み込めませんでした')); }; im.src = src;
    });
  }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function rid() { return 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function fontOf(o) { return (o.b === false ? '' : 'bold ') + Math.round(o.size) + 'px "Yu Gothic","Hiragino Sans",Meiryo,sans-serif'; }
  var MCTX = null;
  function textBox(o) {
    if (!MCTX) MCTX = document.createElement('canvas').getContext('2d');
    MCTX.font = fontOf(o);
    var lines = String(o.text || '').split('\n'), w = 0;
    lines.forEach(function (l) { w = Math.max(w, MCTX.measureText(l || ' ').width); });
    var pad = o.size * 0.18, lh = o.size * 1.25;
    return { x: o.x - pad, y: o.y - pad, w: w + pad * 2, h: lines.length * lh + pad * 2, lines: lines, lh: lh, pad: pad };
  }
  function bbox(o) {
    if (o.t === 'path') {
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      o.pts.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
      var h = o.w / 2; return { x: x0 - h, y: y0 - h, w: x1 - x0 + o.w, h: y1 - y0 + o.w };
    }
    if (o.t === 'line' || o.t === 'arrow') { var hw = o.w * 2; return { x: Math.min(o.x1, o.x2) - hw, y: Math.min(o.y1, o.y2) - hw, w: Math.abs(o.x2 - o.x1) + hw * 2, h: Math.abs(o.y2 - o.y1) + hw * 2 }; }
    if (o.t === 'text') return textBox(o);
    var nx = Math.min(o.x, o.x + o.w), ny = Math.min(o.y, o.y + o.h);
    return { x: nx, y: ny, w: Math.abs(o.w), h: Math.abs(o.h) };
  }
  function distSeg(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0;
    var cx = ax + t * dx, cy = ay + t * dy; return Math.sqrt((px - cx) * (px - cx) + (py - cy) * (py - cy));
  }
  function hit(o, x, y, tol) {
    if (o.t === 'path') { for (var i = 1; i < o.pts.length; i++) if (distSeg(x, y, o.pts[i - 1][0], o.pts[i - 1][1], o.pts[i][0], o.pts[i][1]) <= o.w / 2 + tol) return true; return o.pts.length === 1 && distSeg(x, y, o.pts[0][0], o.pts[0][1], o.pts[0][0], o.pts[0][1]) <= o.w / 2 + tol; }
    if (o.t === 'line' || o.t === 'arrow') return distSeg(x, y, o.x1, o.y1, o.x2, o.y2) <= o.w / 2 + tol;
    var b = bbox(o);
    var inside = x >= b.x - tol && x <= b.x + b.w + tol && y >= b.y - tol && y <= b.y + b.h + tol;
    if (!inside) return false;
    if (o.t === 'text' || o.t === 'img' || o.fill) return true;
    var e = (o.lw || 0) + tol;
    if (o.t === 'rect') return !(x > b.x + e && x < b.x + b.w - e && y > b.y + e && y < b.y + b.h - e);   // 塗りつぶしていない四角は、ふちの近くだけ
    if (o.t === 'ellipse') {
      var cx = b.x + b.w / 2, cy = b.y + b.h / 2, rx = b.w / 2, ry = b.h / 2;
      var d = Math.sqrt(Math.pow((x - cx) / Math.max(1, rx), 2) + Math.pow((y - cy) / Math.max(1, ry), 2));
      return Math.abs(d - 1) * Math.min(rx, ry) <= o.lw + tol;
    }
    return true;
  }
  /* 物を1つ描く（ctx は元の絵の座標） */
  function drawObj(c, o, imgs) {
    c.save();
    if (o.t === 'path') {
      c.strokeStyle = o.c; c.lineCap = 'round'; c.lineJoin = 'round'; c.globalAlpha = o.a || 1;
      if (o.mk) c.globalCompositeOperation = 'multiply';
      var p = o.pts;
      if (o.pr) {   // Apple Pencil の筆圧：区間ごとに太さを変える
        for (var i = 1; i < p.length; i++) { c.lineWidth = o.w * (0.35 + 0.9 * (p[i][2] || 0.5)); c.beginPath(); c.moveTo(p[i - 1][0], p[i - 1][1]); c.lineTo(p[i][0], p[i][1]); c.stroke(); }
        if (p.length === 1) { c.fillStyle = o.c; c.beginPath(); c.arc(p[0][0], p[0][1], o.w / 2, 0, Math.PI * 2); c.fill(); }
      } else {
        c.lineWidth = o.w; c.beginPath(); c.moveTo(p[0][0], p[0][1]);
        if (p.length === 1) c.lineTo(p[0][0] + 0.01, p[0][1]);
        for (var j = 1; j < p.length - 1; j++) { var mx = (p[j][0] + p[j + 1][0]) / 2, my = (p[j][1] + p[j + 1][1]) / 2; c.quadraticCurveTo(p[j][0], p[j][1], mx, my); }
        if (p.length > 1) c.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
        c.stroke();
      }
    } else if (o.t === 'line' || o.t === 'arrow') {
      c.strokeStyle = o.c; c.fillStyle = o.c; c.lineWidth = o.w; c.lineCap = 'round';
      var ang = Math.atan2(o.y2 - o.y1, o.x2 - o.x1), hl = Math.max(o.w * 4, 14);
      var ex = o.t === 'arrow' ? o.x2 - Math.cos(ang) * hl * 0.6 : o.x2, ey = o.t === 'arrow' ? o.y2 - Math.sin(ang) * hl * 0.6 : o.y2;
      c.beginPath(); c.moveTo(o.x1, o.y1); c.lineTo(ex, ey); c.stroke();
      if (o.t === 'arrow') {
        c.beginPath(); c.moveTo(o.x2, o.y2);
        c.lineTo(o.x2 - Math.cos(ang - 0.45) * hl, o.y2 - Math.sin(ang - 0.45) * hl);
        c.lineTo(o.x2 - Math.cos(ang + 0.45) * hl, o.y2 - Math.sin(ang + 0.45) * hl);
        c.closePath(); c.fill();
      }
    } else if (o.t === 'rect' || o.t === 'ellipse') {
      var b = bbox(o);
      c.beginPath();
      if (o.t === 'rect') c.rect(b.x, b.y, b.w, b.h); else c.ellipse(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2, 0, 0, Math.PI * 2);
      if (o.fill) { c.fillStyle = o.c; c.fill(); }
      else { c.strokeStyle = o.c; c.lineWidth = o.lw; c.stroke(); }
    } else if (o.t === 'text') {
      var tb = textBox(o);
      if (o.bg) { c.fillStyle = '#ffffff'; c.fillRect(tb.x, tb.y, tb.w, tb.h); }
      c.font = fontOf(o); c.fillStyle = o.c; c.textBaseline = 'top';
      tb.lines.forEach(function (l, k) { c.fillText(l, o.x, o.y + k * tb.lh); });
    } else if (o.t === 'img') {
      var im = imgs && imgs[o.key];
      var bb = bbox(o);
      if (im && im.complete !== false) {
        var iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, q = o.cr;
        if (q) c.drawImage(im, q.x * iw, q.y * ih, q.w * iw, q.h * ih, bb.x, bb.y, bb.w, bb.h); else c.drawImage(im, bb.x, bb.y, bb.w, bb.h);
      }
      else { c.strokeStyle = '#888'; c.lineWidth = 2; c.strokeRect(bb.x, bb.y, bb.w, bb.h); }
    }
    c.restore();
  }
  function loadImgs(images) {
    var out = {}, keys = Object.keys(images || {});
    return Promise.all(keys.map(function (k) { return loadImg(images[k]).then(function (im) { out[k] = im; }, function () { }); })).then(function () { return out; });
  }
  /* プレビュー・PDF 用：書き込んだ絵を作る */
  function render(src, objs, crop, images, maxSide) {
    return Promise.all([typeof src === 'string' ? loadImg(src) : Promise.resolve(src), loadImgs(images)]).then(function (a) {
      var base = a[0], imgs = a[1], W = base.naturalWidth || base.width, H = base.naturalHeight || base.height;
      var cr = crop || { x: 0, y: 0, w: W, h: H }, k = maxSide ? Math.min(1, maxSide / Math.max(cr.w, cr.h)) : 1;
      var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(cr.w * k)); cv.height = Math.max(1, Math.round(cr.h * k));
      var c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
      c.setTransform(k, 0, 0, k, -cr.x * k, -cr.y * k);
      c.drawImage(base, 0, 0, W, H);
      (objs || []).forEach(function (o) { drawObj(c, o, imgs); });
      return cv;
    });
  }

  /* opt.pages（メモ。2026-12-07 ユーザー指示「縦スクロールでページ切り替え」）：[{ src, objs, images, maxOut, title, noFill }]、opt.start＝はじめに出すページ。
     ページを縦に並べ、指2本（パソコンはホイール）で上下に動かす。完了で { pages:[{ objs, images, dataUrl(書いたページだけ), w, h }], cur, changed, go } */
  function open(opt) {
    opt = opt || {};
    if (opt.pages) {
      var all = {}; opt.pages.forEach(function (p) { Object.assign(all, p.images || {}); });
      return Promise.all([Promise.all(opt.pages.map(function (p) { return loadImg(p.src); })), loadImgs(all)]).then(function (a) { return run(opt, a[0], a[1], all); });
    }
    return Promise.all([loadImg(opt.src), loadImgs(opt.images)]).then(function (a) { return run(opt, [a[0]], a[1], opt.images); });
  }

  function run(opt, bases, imgs, allImages) {
    return new Promise(function (resolve) {
      var MULTI = !!opt.pages;
      /* ページ：ox・oy＝並べたときの左上。物（objs）はページごとの座標で持つ */
      var PG = bases.map(function (b, i) { var src = MULTI ? opt.pages[i] : opt; return { base: b, W: b.naturalWidth || b.width, H: b.naturalHeight || b.height, objs: clone(src.objs || []), maxOut: src.maxOut || opt.maxOut || 2400, title: src.title || opt.title || '書き込み', noFill: src.noFill != null ? !!src.noFill : !!opt.noFill, dirty: false, ox: 0, oy: 0 }; });
      (function () { var mw = 0; PG.forEach(function (g) { mw = Math.max(mw, g.W); }); var y = 0, gap = Math.round(mw * 0.06); PG.forEach(function (g) { g.ox = (mw - g.W) / 2; g.oy = y; y += g.H + gap; }); })();
      var pi = -1, base = null, W = 1, H = 1, M = 1, vis = 0;
      var SHEET = !!opt.sheet;   // 白紙モード（2026-12-07 ユーザー「白紙からエディタで」）：切り取りは貼った写真ごと。紙そのものは切らない
      var cropIdx = -1;
      var images = Object.assign({}, allImages || {});
      var st = { tool: 'pen', color: COLORS[0][1], wi: 1, si: 1, fill: false, bg: false, objs: [], crop: !MULTI && opt.crop ? clone(opt.crop) : null, sel: -1 };
      var hist = [], fut = [];
      if (!document.getElementById('pe-css')) { var sc = document.createElement('style'); sc.id = 'pe-css'; sc.textContent = CSS; document.head.appendChild(sc); }
      var root = document.createElement('div'); root.className = 'pe-root';
      root.innerHTML =
        '<div class="pe-top' + (MULTI ? ' has-pg' : '') + '"><button type="button" class="pe-btn" data-a="cancel">キャンセル</button><div class="pe-t"></div>' +
        (MULTI ? '<div class="pe-pg"><button type="button" class="pe-btn" data-a="pgprev">◀</button><span class="pe-pgn"></span><button type="button" class="pe-btn" data-a="pgnext">▶</button><button type="button" class="pe-btn" data-a="pgadd">＋ページ</button></div><span class="pe-brk"></span>' : '') +
        '<button type="button" class="pe-btn" data-a="undo">↶ 戻す</button><button type="button" class="pe-btn" data-a="redo">↷ やり直し</button>' +
        '<button type="button" class="pe-btn" data-a="fit">全体</button><button type="button" class="pe-btn dark" data-a="done">完了</button></div>' +
        '<div class="pe-stage"><canvas></canvas><div class="pe-hint" style="display:none"></div></div>' +
        '<div class="pe-opts"></div><div class="pe-tools"></div>' +
        '<input type="file" accept="image/*,application/pdf" style="display:none"><input type="file" accept="image/*" capture="environment" style="display:none" class="pe-cam">';
      document.body.appendChild(root);
      root.querySelector('.pe-t').textContent = PG[0].title;
      var stage = root.querySelector('.pe-stage'), cv = stage.querySelector('canvas'), ctx = cv.getContext('2d'), hint = root.querySelector('.pe-hint');
      var optsEl = root.querySelector('.pe-opts'), toolsEl = root.querySelector('.pe-tools'), fileIn = root.querySelector('input[type=file]'), camIn = root.querySelector('.pe-cam');
      var view = { s: 1, tx: 0, ty: 0 }, dpr = Math.min(G.devicePixelRatio || 1, 2.5);
      var hintT = null;
      function showHint(t, ms) { hint.textContent = t; hint.style.display = ''; clearTimeout(hintT); hintT = setTimeout(function () { hint.style.display = 'none'; }, ms || 2200); }

      /* 戻す・やり直しは、どのページの物かも覚える */
      function snapOf() { return JSON.stringify({ pi: pi, objs: st.objs, crop: st.crop }); }
      function snap() { hist.push(snapOf()); if (hist.length > 80) hist.shift(); fut = []; PG[pi].dirty = true; btnState(); }
      function restore(j) { var x = JSON.parse(j); if (x.pi != null && x.pi !== pi) setActive(x.pi); st.objs = x.objs; st.crop = x.crop; st.sel = -1; cropIdx = -1; if (SHEET) cropWork = null; PG[pi].dirty = true; if (MULTI && vis !== pi) goPage(pi); drawOpts(); draw(); }
      function btnState() { root.querySelector('[data-a=undo]').disabled = !hist.length; root.querySelector('[data-a=redo]').disabled = !fut.length; }
      /* 書くページを替える（押したページ） */
      function setActive(i) {
        if (i === pi) return;
        if (pi >= 0) { if (st.tool === 'crop') cropDone(); PG[pi].objs = st.objs; }
        pi = i; var g = PG[i]; base = g.base; W = g.W; H = g.H; M = Math.max(W, H); st.objs = g.objs; st.sel = -1; cropIdx = -1; cropWork = null;
        if (optsEl) drawOpts();
      }
      /* 書ける所（紙。切り取ったときは残した所）。2026-12-07 ユーザー指示：紙の外には書けない・はみ出して貼れない */
      function areaOf() { return !SHEET && st.crop && st.tool !== 'crop' ? st.crop : { x: 0, y: 0, w: W, h: H }; }
      function inArea(p) { var A = areaOf(); return p.x >= A.x && p.x <= A.x + A.w && p.y >= A.y && p.y <= A.y + A.h; }
      function clampP(p) { var A = areaOf(); return { x: Math.max(A.x, Math.min(A.x + A.w, p.x)), y: Math.max(A.y, Math.min(A.y + A.h, p.y)) }; }
      /* 動かす量を、紙からはみ出さない所までにする（前からはみ出している物は、それ以上は外へ出さない） */
      function limMove(b, mx, my) {
        var A = areaOf();
        function lim(v, len, a0, alen, d) { var lo = Math.min(a0, v), hi = Math.max(a0 + alen - len, v); if (hi < lo) hi = lo; return Math.max(lo, Math.min(hi, v + d)) - v; }
        return [lim(b.x, b.w, A.x, A.w, mx), lim(b.y, b.h, A.y, A.h, my)];
      }
      /* 物を紙の中に入れる（文字・写真。大きすぎる写真は縮める） */
      function fitIn(o) {
        var A = areaOf();
        if (o.t === 'img' && (o.w > A.w || o.h > A.h)) { var k = Math.min(A.w / o.w, A.h / o.h), cx = o.x + o.w / 2, cy = o.y + o.h / 2; o.w *= k; o.h *= k; o.x = cx - o.w / 2; o.y = cy - o.h / 2; }
        var b = bbox(o), d;
        var nx = Math.max(A.x, Math.min(A.x + A.w - b.w, b.x)), ny = Math.max(A.y, Math.min(A.y + A.h - b.h, b.y));
        if (b.w > A.w) nx = A.x; if (b.h > A.h) ny = A.y;
        d = [nx - b.x, ny - b.y];
        if (o.t === 'line' || o.t === 'arrow') { o.x1 += d[0]; o.x2 += d[0]; o.y1 += d[1]; o.y2 += d[1]; }
        else if (o.t === 'path') o.pts.forEach(function (q) { q[0] += d[0]; q[1] += d[1]; });
        else { o.x += d[0]; o.y += d[1]; }
      }

      function size() {
        var r = stage.getBoundingClientRect();
        cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
      }
      function fit() {
        var r = stage.getBoundingClientRect(), cr = st.crop && st.tool !== 'crop' ? st.crop : { x: 0, y: 0, w: W, h: H }, g = PG[pi];
        var s = Math.min((r.width - 20) / cr.w, (r.height - (MULTI ? 48 : 20)) / cr.h);
        view.s = s; view.tx = (r.width - cr.w * s) / 2 - (cr.x + g.ox) * s; view.ty = (r.height - cr.h * s) / 2 - (cr.y + g.oy) * s;
        draw();
      }
      /* 拡大・縮小の幅（2026-12-07 ユーザー指示「最大が大きすぎる」）：小さくは1ページが画面に収まるまで、大きくはその4倍まで */
      var ZOOM_MAX = 4;
      function fitScale() { var r = stage.getBoundingClientRect(), A = areaOf(); return Math.max(0.01, Math.min((r.width - 20) / A.w, (r.height - (MULTI ? 48 : 20)) / A.h)); }
      function zoomLim(s) { var f = fitScale(); return Math.max(f, Math.min(f * ZOOM_MAX, s)); }
      /* 動かせるのは紙（並んだページ全部）のある所まで（2026-12-07 ユーザー指示「ページの外が永遠に続く」）。紙が画面より小さい向きは、画面の中だけ */
      function clampView() {
        var r = stage.getBoundingClientRect(), x0, x1, y0, y1;
        if (MULTI) { x0 = Infinity; x1 = -Infinity; PG.forEach(function (g) { x0 = Math.min(x0, g.ox); x1 = Math.max(x1, g.ox + g.W); }); y0 = 0; var gl = PG[PG.length - 1]; y1 = gl.oy + gl.H; }
        else { var A = areaOf(); x0 = A.x; x1 = A.x + A.w; y0 = A.y; y1 = A.y + A.h; }
        function lim(t, c0, c1, L, m) { var a = m - c0 * view.s, b = L - m - c1 * view.s; return Math.max(Math.min(a, b), Math.min(Math.max(a, b), t)); }
        view.tx = lim(view.tx, x0, x1, r.width, 10); view.ty = lim(view.ty, y0, y1, r.height, MULTI ? 24 : 10);
      }
      /* ◀ ▶：そのページを画面に合わせて出す */
      function goPage(i) { if (i < 0 || i >= PG.length) return; setActive(i); vis = i; fit(); pagerState(); }
      function pagerState() {
        if (!MULTI) return;
        var n = root.querySelector('.pe-pgn'); n.textContent = (vis + 1) + ' / ' + PG.length;
        root.querySelector('[data-a=pgprev]').disabled = vis <= 0; root.querySelector('[data-a=pgnext]').disabled = vis >= PG.length - 1;
        root.querySelector('.pe-t').textContent = PG[vis].title;
      }
      /* 画面のまん中にいちばん多く出ているページ */
      function visPage() {
        var r = stage.getBoundingClientRect(), top = -view.ty / view.s, bot = (r.height - view.ty) / view.s, best = vis, bv = -1;
        PG.forEach(function (g, i) { var v = Math.min(bot, g.oy + g.H) - Math.max(top, g.oy); if (v > bv + 1) { bv = v; best = i; } });
        return best;
      }
      var raf = 0;
      function draw() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; paint(); }); }
      function paint() {
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#2b2d31'; ctx.fillRect(0, 0, cv.width, cv.height);
        PG.forEach(function (g, i) {
          ctx.setTransform(dpr * view.s, 0, 0, dpr * view.s, dpr * (view.tx + g.ox * view.s), dpr * (view.ty + g.oy * view.s));
          if (MULTI && PG.length > 1) { ctx.fillStyle = '#c9ccd1'; ctx.font = 'bold ' + (14 / view.s) + 'px sans-serif'; ctx.textBaseline = 'bottom'; ctx.fillText((i + 1) + ' / ' + PG.length, 0, -6 / view.s); }
          if (i === pi) return;
          ctx.save(); ctx.beginPath(); ctx.rect(0, 0, g.W, g.H); ctx.clip();
          ctx.drawImage(g.base, 0, 0, g.W, g.H);
          g.objs.forEach(function (o) { drawObj(ctx, o, imgs); });
          ctx.restore();
        });
        var ga = PG[pi];
        ctx.setTransform(dpr * view.s, 0, 0, dpr * view.s, dpr * (view.tx + ga.ox * view.s), dpr * (view.ty + ga.oy * view.s));
        var A = areaOf();
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
        ctx.drawImage(base, 0, 0, W, H);
        ctx.beginPath(); ctx.rect(A.x, A.y, A.w, A.h); ctx.clip();
        st.objs.forEach(function (o) { drawObj(ctx, o, imgs); });
        if (cur) drawObj(ctx, cur, imgs);
        ctx.restore();
        if (MULTI) { var v = visPage(); if (v !== vis) { vis = v; pagerState(); } }
        var px = 1 / view.s;
        // 切り取りの外側は暗くする
        var cr = st.crop;
        if (SHEET) {
          if (st.tool === 'crop' && cropIdx >= 0 && cropWork && st.objs[cropIdx]) {
            var A = bbox(st.objs[cropIdx]);
            ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.rect(A.x, A.y, A.w, A.h); ctx.rect(cropWork.x, cropWork.y, cropWork.w, cropWork.h); ctx.fill('evenodd');
            ctx.strokeStyle = '#1a73e8'; ctx.lineWidth = 2 * px; ctx.setLineDash([8 * px, 6 * px]); ctx.strokeRect(cropWork.x, cropWork.y, cropWork.w, cropWork.h); ctx.setLineDash([]);
            cornersOf(cropWork).forEach(function (p) { handle(p[0], p[1], px); });
          }
        }
        else if (cr || st.tool === 'crop') {
          var c2 = cr || { x: 0, y: 0, w: W, h: H };
          ctx.fillStyle = st.tool === 'crop' ? 'rgba(0,0,0,0.55)' : 'rgba(43,45,49,0.92)';
          ctx.beginPath(); ctx.rect(-W * 4, -H * 4, W * 9, H * 9); ctx.rect(c2.x, c2.y, c2.w, c2.h); ctx.fill('evenodd');
          if (st.tool === 'crop') {
            ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * px; ctx.setLineDash([8 * px, 6 * px]); ctx.strokeRect(c2.x, c2.y, c2.w, c2.h); ctx.setLineDash([]);
            cornersOf(c2).forEach(function (p) { handle(p[0], p[1], px); });
          }
        }
        if (st.sel >= 0 && st.objs[st.sel] && st.tool === 'move') {
          var o = st.objs[st.sel], b = bbox(o);
          ctx.strokeStyle = '#1a73e8'; ctx.lineWidth = 2 * px; ctx.setLineDash([6 * px, 4 * px]); ctx.strokeRect(b.x, b.y, b.w, b.h); ctx.setLineDash([]);
          handlesOf(o).forEach(function (h) { handle(h.x, h.y, px); });
        }
      }
      function handle(x, y, px) { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1a73e8'; ctx.lineWidth = 2.5 * px; ctx.beginPath(); ctx.arc(x, y, 9 * px, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      function cornersOf(r) { return [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]]; }
      /* つまみ：線・矢印は両端、四角・丸・写真は右下、文字は右下（大きさ） */
      function handlesOf(o) {
        if (o.t === 'line' || o.t === 'arrow') return [{ x: o.x1, y: o.y1, k: 'p1' }, { x: o.x2, y: o.y2, k: 'p2' }];
        if (o.t === 'path') return [];
        var b = bbox(o); return [{ x: b.x + b.w, y: b.y + b.h, k: 'br' }];
      }
      function worldOf(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left - view.tx) / view.s, y: (e.clientY - r.top - view.ty) / view.s }; }
      function toImg(e) { var w = worldOf(e), g = PG[pi]; return { x: w.x - g.ox, y: w.y - g.oy }; }
      function pageAt(w) { for (var i = 0; i < PG.length; i++) { var g = PG[i]; if (w.x >= g.ox && w.x <= g.ox + g.W && w.y >= g.oy && w.y <= g.oy + g.H) return i; } return -1; }
      function curW() { return Math.max(1, WIDTHS[st.wi][1] * M); }
      function curSize() { return Math.max(8, SIZES[st.si][1] * M); }

      /* ===== 下の道具・上の設定 ===== */
      function drawTools() {
        toolsEl.innerHTML = TOOLS.map(function (t) { return '<button type="button" class="pe-tool' + (st.tool === t[0] ? ' on' : '') + '" data-t="' + t[0] + '"><span class="i">' + t[1] + '</span><span class="l">' + t[2] + '</span></button>'; }).join('');
      }
      function colorsHtml() { return COLORS.map(function (c) { return '<span class="pe-col' + (st.color === c[1] ? ' on' : '') + '" data-c="' + c[1] + '" title="' + c[0] + '" style="background:' + c[1] + '"></span>'; }).join(''); }
      function chips(list, key, cur) { return list.map(function (w, i) { return '<button type="button" class="pe-chip' + (cur === i ? ' on' : '') + '" data-' + key + '="' + i + '">' + w[0] + '</button>'; }).join(''); }
      function drawOpts() {
        var t = st.tool, so = st.sel >= 0 && t === 'move' ? st.objs[st.sel] : null, h = '';
        if (so) {
          h = '<span class="pe-note">選んだ物：</span>';
          if (so.c && so.t !== 'img') h += colorsHtml() + '<span class="sep"></span>';
          if (so.t === 'text') h += chips(SIZES, 'si', SIZES.map(function (s) { return Math.round(s[1] * M); }).indexOf(Math.round(so.size))) + '<button type="button" class="pe-chip' + (so.bg ? ' on' : '') + '" data-a="bg">白地</button><button type="button" class="pe-btn" data-a="edittext">文字を直す</button>';
          if (so.t === 'rect' || so.t === 'ellipse') h += '<button type="button" class="pe-chip' + (so.fill ? ' on' : '') + '" data-a="fill">塗りつぶし</button>';
          if (so.t === 'img') h += '<button type="button" class="pe-btn" data-a="rot">↻ 90度回す</button>';
          h += '<span class="sep"></span><button type="button" class="pe-btn" data-a="del" style="color:#b3261e;border-color:#b3261e">🗑 消す</button>';
        } else if (t === 'move') h = '<span class="pe-note">書いた物を押すと選べます。動かす・大きさを変える・消すができます。指2本で拡大・移動。</span>';
        else if (t === 'eraser') h = '<span class="pe-note">消したい線や文字をなぞってください（1つずつ消えます）。</span>';
        else if (t === 'crop' && SHEET) h = cropIdx < 0 ? '<span class="pe-note">切り取る写真を押してください。</span>' : '<span class="pe-note">四隅の丸を動かして、写真の残す所を決めてください。</span><span class="sep"></span><button type="button" class="pe-btn" data-a="cropreset">元の写真に戻す</button><button type="button" class="pe-btn dark" data-a="cropok">決定</button>';
        else if (t === 'crop') h = '<span class="pe-note">四隅の丸を動かして、残す所を決めてください。</span><span class="sep"></span><button type="button" class="pe-btn" data-a="cropreset">切り取りをやめる</button><button type="button" class="pe-btn dark" data-a="cropok">決定</button>';
        else if (t === 'image') h = '<div class="pe-pick"><button type="button" class="pe-btn dark" data-a="pickdev"><span>📱 端末から</span><span>選ぶ</span></button>' + (opt.pickImage ? '<button type="button" class="pe-btn dark" data-a="pickhost"><span>🖼 写真タブから</span><span>選ぶ</span></button>' : '') + (IS_ANDROID ? '<button type="button" class="pe-btn dark" data-a="pickcam"><span>📷 その場で</span><span>撮影</span></button>' : '') + '</div><span class="pe-note">選んだ写真・PDFを真ん中に貼ります。</span>';
        else if (t === 'text') h = colorsHtml() + '<span class="sep"></span>' + chips(SIZES, 'si', st.si) + '<button type="button" class="pe-chip' + (st.bg ? ' on' : '') + '" data-a="bgdef">白地</button><span class="pe-note">書きたい所を押してください</span>';
        else {
          h = colorsHtml() + '<span class="sep"></span>' + chips(WIDTHS, 'wi', st.wi);
          if (t === 'rect' || t === 'ellipse') h += '<button type="button" class="pe-chip' + (st.fill ? ' on' : '') + '" data-a="filldef">塗りつぶし</button>';
        }
        optsEl.innerHTML = h;
      }
      function setTool(t) {
        if (t === 'image') { st.tool = t; st.sel = -1; drawTools(); drawOpts(); draw(); return; }
        var was = st.tool, prevSel = st.sel; st.tool = t; st.sel = -1;
        if (t === 'crop' && SHEET) {
          var po = prevSel >= 0 ? st.objs[prevSel] : null;
          cropIdx = po && po.t === 'img' ? prevSel : -1; cropWork = cropIdx >= 0 ? clone(bbox(po)) : null;
          if (cropIdx < 0) showHint('切り取る写真を押してください');
        }
        else if (t === 'crop') { cropWork = st.crop ? clone(st.crop) : { x: 0, y: 0, w: W, h: H }; snapCrop = JSON.stringify(st.crop); st.crop = cropWork; fitAll(); }
        else if (was === 'crop') { fit(); }
        drawTools(); drawOpts(); draw();
      }
      var cropWork = null, snapCrop = null;
      function fitAll() { var keep = st.tool; var r = stage.getBoundingClientRect(), s = Math.min((r.width - 20) / W, (r.height - 20) / H); view.s = s; view.tx = (r.width - W * s) / 2 - PG[pi].ox * s; view.ty = (r.height - H * s) / 2 - PG[pi].oy * s; draw(); }

      toolsEl.addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (!b) return; if (st.tool === 'crop' && b.dataset.t !== 'crop') cropDone(); setTool(b.dataset.t); });
      optsEl.addEventListener('click', function (e) {
        var c = e.target.closest('[data-c]'), wi = e.target.closest('[data-wi]'), si = e.target.closest('[data-si]'), a = e.target.closest('[data-a]');
        var so = st.sel >= 0 && st.tool === 'move' ? st.objs[st.sel] : null;
        if (c) { if (so) { snap(); so.c = c.dataset.c; } else st.color = c.dataset.c; }
        else if (wi) st.wi = +wi.dataset.wi;
        else if (si) { if (so && so.t === 'text') { snap(); so.size = SIZES[+si.dataset.si][1] * M; fitIn(so); } else st.si = +si.dataset.si; }
        else if (a) {
          var k = a.dataset.a;
          if (k === 'del' && so) { snap(); st.objs.splice(st.sel, 1); st.sel = -1; }
          else if (k === 'fill' && so) { snap(); so.fill = !so.fill; }
          else if (k === 'bg' && so) { snap(); so.bg = !so.bg; }
          else if (k === 'edittext' && so) { askText(so.text).then(function (v) { if (v == null) return; snap(); if (!v.trim()) { st.objs.splice(st.sel, 1); st.sel = -1; } else { so.text = v; fitIn(so); } drawOpts(); draw(); }); }
          else if (k === 'rot' && so && so.t === 'img') { rotImg(so); return; }
          else if (k === 'filldef') st.fill = !st.fill;
          else if (k === 'bgdef') st.bg = !st.bg;
          else if (k === 'cropreset' && SHEET) {
            var ro = cropIdx >= 0 ? st.objs[cropIdx] : null;
            if (ro && ro.cr) { snap(); var rb = bbox(ro), c0 = ro.cr, fw = rb.w / c0.w, fh = rb.h / c0.h; ro.x = rb.x - c0.x * fw; ro.y = rb.y - c0.y * fh; ro.w = fw; ro.h = fh; ro.cr = null; }
            if (ro) cropWork = clone(bbox(ro));
          }
          else if (k === 'cropreset') { st.crop = null; cropWork = { x: 0, y: 0, w: W, h: H }; st.crop = cropWork; draw(); }
          else if (k === 'cropok') { var ci = cropIdx; cropDone(); if (SHEET) { setTool('move'); if (ci >= 0) { st.sel = ci; drawOpts(); draw(); } } else setTool('pen'); return; }
          else if (k === 'pickdev') { fileIn.click(); return; }
          else if (k === 'pickcam') { camIn.click(); return; }
          else if (k === 'pickhost') { opt.pickImage().then(addImage).catch(function (e) { showHint('読み込めませんでした：' + ((e && e.message) || '')); }); return; }
        }
        drawOpts(); draw();
      });
      /* 貼った写真・PDF を右に90度回す（2026-12-07 ユーザー指示）。絵そのものを回して新しい key にする。真ん中の位置はそのまま、切り取りも一緒に回す */
      var rotBusy = false;
      function rotImg(o) {
        var im = imgs[o.key]; if (!im || rotBusy) { if (!im) showHint('写真を読み込み中です'); return; }
        rotBusy = true;
        var iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, c = document.createElement('canvas'); c.width = ih; c.height = iw;
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, ih, iw); x.translate(ih, 0); x.rotate(Math.PI / 2); x.drawImage(im, 0, 0);
        var d = c.toDataURL('image/jpeg', 0.9), key = rid();
        loadImg(d).then(function (im2) {
          images[key] = d; imgs[key] = im2;
          snap();
          var cx = o.x + o.w / 2, cy = o.y + o.h / 2, w = o.h, h = o.w;
          o.x = cx - w / 2; o.y = cy - h / 2; o.w = w; o.h = h; o.key = key;
          if (o.cr) o.cr = { x: 1 - (o.cr.y + o.cr.h), y: o.cr.x, w: o.cr.h, h: o.cr.w };
          fitIn(o);
          drawOpts(); draw();
        }).catch(function () { showHint('回せませんでした'); }).then(function () { rotBusy = false; });
      }
      function cropDone() {
        if (st.tool !== 'crop') return;
        if (SHEET) {
          var o = cropIdx >= 0 ? st.objs[cropIdx] : null, r = cropWork;
          if (o && r) {
            var b = bbox(o);
            if (Math.abs(r.x - b.x) > 0.5 || Math.abs(r.y - b.y) > 0.5 || Math.abs(r.w - b.w) > 0.5 || Math.abs(r.h - b.h) > 0.5) {
              var c0 = o.cr || { x: 0, y: 0, w: 1, h: 1 };
              snap();
              o.cr = { x: c0.x + (r.x - b.x) / b.w * c0.w, y: c0.y + (r.y - b.y) / b.h * c0.h, w: r.w / b.w * c0.w, h: r.h / b.h * c0.h };
              o.x = r.x; o.y = r.y; o.w = r.w; o.h = r.h;
            }
          }
          cropIdx = -1; cropWork = null; return;
        }
        var c = cropWork, full = c.x <= 0.5 && c.y <= 0.5 && c.w >= W - 1 && c.h >= H - 1;
        var nc = full ? null : { x: Math.round(c.x), y: Math.round(c.y), w: Math.round(c.w), h: Math.round(c.h) };
        if (JSON.stringify(nc) !== snapCrop) { st.crop = JSON.parse(snapCrop || 'null'); snap(); }
        st.crop = nc;
      }
      /* 端末から選ぶ・その場で撮影（2026-12-07 ユーザー指示：写真は端末・写真タブ・その場で撮影の3つ） */
      fileIn.addEventListener('change', function () { onPick(fileIn); });
      camIn.addEventListener('change', function () { onPick(camIn); });
      function onPick(inp) {
        var f = inp.files && inp.files[0]; inp.value = ''; if (!f) return;
        var fix = null; try { fix = G.parent !== G && G.parent.heicFix; } catch (e) { }
        if (!fix) try { fix = G.heicFix; } catch (e) { }
        var go = function (f2) {
          var r = new FileReader();
          r.onload = function () {
            var u = String(r.result);
            if (/pdf/i.test(f2.type) && opt.pdfToImage) opt.pdfToImage(u).then(addImage).catch(function () { showHint('PDFを読み込めませんでした'); });
            else if (/pdf/i.test(f2.type)) showHint('ここではPDFは貼れません');
            else addImage(u);
          };
          r.readAsDataURL(f2);
        };
        if (fix && (/\.hei[cf]$/i.test(f.name || '') || /hei[cf]/i.test(f.type || ''))) { showHint('写真を変換しています…'); fix(f).then(go); } else go(f);
      }
      /* 貼る写真は長い辺 1200 にそろえる（データを軽くする） */
      function addImage(u) {
        if (!u) return;
        loadImg(u).then(function (im) {
          var k = Math.min(1, (opt.maxImg || 1200) / Math.max(im.naturalWidth, im.naturalHeight)), cvs = document.createElement('canvas');
          cvs.width = Math.round(im.naturalWidth * k); cvs.height = Math.round(im.naturalHeight * k);
          cvs.getContext('2d').drawImage(im, 0, 0, cvs.width, cvs.height);
          var d = cvs.toDataURL('image/jpeg', 0.85), key = rid();
          return loadImg(d).then(function (im2) {
            images[key] = d; imgs[key] = im2;
            if (MULTI && vis !== pi) setActive(vis);   // 見えているページに貼る
            var cr = st.crop || { x: 0, y: 0, w: W, h: H }, w = cr.w * 0.45, h = w * cvs.height / cvs.width;
            if (h > cr.h * 0.6) { h = cr.h * 0.6; w = h * cvs.width / cvs.height; }
            if (SHEET && !PG[pi].noFill && !st.objs.some(function (o) { return o.t === 'img'; })) { w = cr.w; h = w * cvs.height / cvs.width; if (h > cr.h) { h = cr.h; w = h * cvs.width / cvs.height; } }   // 白紙の1枚目は枠いっぱい
            snap(); st.objs.push({ t: 'img', key: key, x: cr.x + (cr.w - w) / 2, y: cr.y + (cr.h - h) / 2, w: w, h: h }); fitIn(st.objs[st.objs.length - 1]);
            st.tool = 'move'; st.sel = st.objs.length - 1; drawTools(); drawOpts(); draw();
            showHint('貼りました。右下の丸で大きさ、中を押して動かせます');
          });
        }).catch(function () { showHint('写真を読み込めませんでした'); });
      }
      function askText(v) {
        return new Promise(function (ok) {
          var d = document.createElement('div'); d.className = 'pe-dlg';
          d.innerHTML = '<div class="bx"><b>文字を入れる</b><textarea></textarea><div class="row"><button type="button" class="pe-btn" data-x="0">キャンセル</button><button type="button" class="pe-btn dark" data-x="1">決定</button></div></div>';
          root.appendChild(d);
          var ta = d.querySelector('textarea'); ta.value = v || ''; setTimeout(function () { ta.focus(); }, 30);
          d.addEventListener('click', function (e) { var b = e.target.closest('[data-x]'); if (!b) return; var val = b.dataset.x === '1' ? ta.value : null; d.remove(); ok(val); });
          d.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
        });
      }

      /* ===== 指・ペン・マウス ===== */
      var ptrs = {}, cur = null, drag = null, pinch = null;
      cv.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        try { cv.setPointerCapture(e.pointerId); } catch (x) { }
        ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
        var ids = Object.keys(ptrs);
        if (ids.length === 2) {   // 指2本：拡大・移動（書きかけはやめる）
          cur = null; drag = null;
          var a = ptrs[ids[0]], b = ptrs[ids[1]];
          pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, s: view.s, tx: view.tx, ty: view.ty };
          draw(); return;
        }
        if (ids.length > 2) return;
        if (e.button === 1 || (e.pointerType === 'mouse' && e.button === 2)) { drag = { k: 'pan', sx: e.clientX, sy: e.clientY, tx: view.tx, ty: view.ty }; return; }
        if (MULTI) { var hp = pageAt(worldOf(e)); if (hp >= 0 && hp !== pi) { setActive(hp); draw(); } }   // 押したページに書く
        var p = toImg(e), tol = 12 / view.s, t = st.tool;
        if (t === 'crop' && SHEET) {
          if (cropIdx >= 0 && cropWork) {
            var cw = cropWork, hj = -1;
            cornersOf(cw).forEach(function (q, i) { if (Math.hypot(q[0] - p.x, q[1] - p.y) <= 24 / view.s) hj = i; });
            if (hj >= 0) { drag = { k: 'crop', i: hj, o: clone(cw) }; return; }
            if (p.x > cw.x && p.x < cw.x + cw.w && p.y > cw.y && p.y < cw.y + cw.h) { drag = { k: 'cropmove', p: p, o: clone(cw) }; return; }
          }
          var fi = -1;
          for (var m = st.objs.length - 1; m >= 0; m--) if (st.objs[m].t === 'img' && hit(st.objs[m], p.x, p.y, tol)) { fi = m; break; }
          if (fi >= 0 && fi !== cropIdx) { cropDone(); st.tool = 'crop'; cropIdx = fi; cropWork = clone(bbox(st.objs[fi])); drawOpts(); draw(); return; }
          drag = { k: 'pan', sx: e.clientX, sy: e.clientY, tx: view.tx, ty: view.ty }; return;
        }
        if (t === 'crop') {
          var c = cropWork, cs = cornersOf(c), hi = -1;
          cs.forEach(function (q, i) { if (Math.hypot(q[0] - p.x, q[1] - p.y) <= 24 / view.s) hi = i; });
          if (hi >= 0) drag = { k: 'crop', i: hi, o: clone(c) };
          else if (p.x > c.x && p.x < c.x + c.w && p.y > c.y && p.y < c.y + c.h) drag = { k: 'cropmove', p: p, o: clone(c) };
          else drag = { k: 'pan', sx: e.clientX, sy: e.clientY, tx: view.tx, ty: view.ty };
          return;
        }
        if (t === 'move') {
          if (st.sel >= 0) {
            var so = st.objs[st.sel], hs = handlesOf(so);
            for (var i = 0; i < hs.length; i++) if (Math.hypot(hs[i].x - p.x, hs[i].y - p.y) <= 22 / view.s) { drag = { k: 'handle', h: hs[i].k, o: clone(so), p: p, snapped: false }; return; }
          }
          var found = -1;
          for (var j = st.objs.length - 1; j >= 0; j--) if (hit(st.objs[j], p.x, p.y, tol)) { found = j; break; }
          st.sel = found; drawOpts();
          if (found >= 0) drag = { k: 'move', o: clone(st.objs[found]), p: p, snapped: false };
          else drag = { k: 'pan', sx: e.clientX, sy: e.clientY, tx: view.tx, ty: view.ty };
          draw(); return;
        }
        if (t === 'eraser') { drag = { k: 'erase', any: false }; eraseAt(p, tol); return; }
        if (!inArea(p)) { drag = { k: 'pan', sx: e.clientX, sy: e.clientY, tx: view.tx, ty: view.ty }; return; }   // 紙の外は書かない（押して動かすと画面が動く）
        if (t === 'image') { showHint('上のボタンから写真を選んでください'); return; }
        if (t === 'text') {
          var fs = curSize();
          askText('').then(function (v) {
            if (v == null || !v.trim()) return;
            snap(); st.objs.push({ t: 'text', x: p.x, y: p.y - fs * 0.6, text: v, size: fs, c: st.color, bg: st.bg }); fitIn(st.objs[st.objs.length - 1]);
            st.tool = 'move'; st.sel = st.objs.length - 1; drawTools(); drawOpts(); draw();
          });
          return;
        }
        var w = curW(), pen = e.pointerType === 'pen';
        if (t === 'pen' || t === 'marker') cur = { t: 'path', c: st.color, w: t === 'marker' ? w * 3.2 : w, a: t === 'marker' ? 0.4 : 1, mk: t === 'marker' || undefined, pr: pen && t === 'pen' || undefined, pts: [pen && t === 'pen' ? [p.x, p.y, e.pressure || 0.5] : [p.x, p.y]] };
        else if (t === 'line' || t === 'arrow') cur = { t: t, c: st.color, w: w, x1: p.x, y1: p.y, x2: p.x, y2: p.y };
        else if (t === 'rect' || t === 'ellipse') cur = { t: t, c: st.color, lw: w, fill: st.fill || undefined, x: p.x, y: p.y, w: 0, h: 0 };
        draw();
      });
      cv.addEventListener('pointermove', function (e) {
        if (!ptrs[e.pointerId]) return;
        e.preventDefault();
        ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
        if (pinch) {
          var ids = Object.keys(ptrs); if (ids.length < 2) return;
          var a = ptrs[ids[0]], b = ptrs[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
          var r = cv.getBoundingClientRect(), ns = zoomLim(pinch.s * d / Math.max(1, pinch.d));
          var ix = (pinch.cx - r.left - pinch.tx) / pinch.s, iy = (pinch.cy - r.top - pinch.ty) / pinch.s;
          view.s = ns; view.tx = cx - r.left - ix * ns; view.ty = cy - r.top - iy * ns; clampView(); draw(); return;
        }
        var p = toImg(e);
        if (cur) {
          if (cur.t === 'path') {
            var lp = cur.pts[cur.pts.length - 1];
            if (Math.hypot(lp[0] - p.x, lp[1] - p.y) * view.s >= 1.5) cur.pts.push(cur.pr ? [p.x, p.y, e.pressure || 0.5] : [p.x, p.y]);
          } else if (cur.t === 'line' || cur.t === 'arrow') { var q = clampP(p); cur.x2 = q.x; cur.y2 = q.y; }
          else { var q2 = clampP(p); cur.w = q2.x - cur.x; cur.h = q2.y - cur.y; }
          draw(); return;
        }
        if (!drag) return;
        if (drag.k === 'pan') { view.tx = drag.tx + e.clientX - drag.sx; view.ty = drag.ty + e.clientY - drag.sy; clampView(); draw(); return; }
        if (drag.k === 'erase') { eraseAt(p, 12 / view.s); return; }
        if (drag.k === 'crop') {
          var o = drag.o, x0 = o.x, y0 = o.y, x1 = o.x + o.w, y1 = o.y + o.h, mn = M * 0.04;
          var A0 = SHEET && st.objs[cropIdx] ? bbox(st.objs[cropIdx]) : { x: 0, y: 0, w: W, h: H };
          var px = Math.max(A0.x, Math.min(A0.x + A0.w, p.x)), py = Math.max(A0.y, Math.min(A0.y + A0.h, p.y));
          if (drag.i === 0 || drag.i === 2) x0 = Math.min(px, x1 - mn); else x1 = Math.max(px, x0 + mn);
          if (drag.i === 0 || drag.i === 1) y0 = Math.min(py, y1 - mn); else y1 = Math.max(py, y0 + mn);
          cropWork.x = x0; cropWork.y = y0; cropWork.w = x1 - x0; cropWork.h = y1 - y0; draw(); return;
        }
        if (drag.k === 'cropmove') {
          var dx = p.x - drag.p.x, dy = p.y - drag.p.y;
          var A1 = SHEET && st.objs[cropIdx] ? bbox(st.objs[cropIdx]) : { x: 0, y: 0, w: W, h: H };
          cropWork.x = Math.max(A1.x, Math.min(A1.x + A1.w - drag.o.w, drag.o.x + dx)); cropWork.y = Math.max(A1.y, Math.min(A1.y + A1.h - drag.o.h, drag.o.y + dy)); draw(); return;
        }
        if (drag.k === 'move' || drag.k === 'handle') {
          var so = st.objs[st.sel]; if (!so) return;
          var mx = p.x - drag.p.x, my = p.y - drag.p.y;
          if (!drag.snapped) { if (Math.hypot(mx, my) * view.s < 3) return; var keep = JSON.stringify(st.objs); st.objs[st.sel] = drag.o; snap(); st.objs = JSON.parse(keep); so = st.objs[st.sel]; drag.snapped = true; }
          var o0 = drag.o;
          if (drag.k === 'move') {
            var lm = limMove(bbox(o0), mx, my); mx = lm[0]; my = lm[1];
            if (so.t === 'path') so.pts = o0.pts.map(function (q) { return q.length > 2 ? [q[0] + mx, q[1] + my, q[2]] : [q[0] + mx, q[1] + my]; });
            else if (so.t === 'line' || so.t === 'arrow') { so.x1 = o0.x1 + mx; so.y1 = o0.y1 + my; so.x2 = o0.x2 + mx; so.y2 = o0.y2 + my; }
            else { so.x = o0.x + mx; so.y = o0.y + my; }
          } else {
            var A = areaOf();
            if (drag.h === 'p1') { var q1 = clampP({ x: o0.x1 + mx, y: o0.y1 + my }); so.x1 = q1.x; so.y1 = q1.y; }
            else if (drag.h === 'p2') { var q3 = clampP({ x: o0.x2 + mx, y: o0.y2 + my }); so.x2 = q3.x; so.y2 = q3.y; }
            else if (so.t === 'text') { var b0 = textBox(o0), bb0 = bbox(o0), nh = Math.max(o0.size * 0.3, b0.h + my), kx = Math.max(1, (A.x + A.w - bb0.x) / bb0.w), ky = Math.max(1, (A.y + A.h - bb0.y) / bb0.h), k0 = Math.max(Math.min(nh / b0.h, kx, ky), Math.min(1, nh / b0.h)); so.size = Math.max(8, o0.size * k0); }
            else if (so.t === 'img') { var b1 = bbox(o0), wmax = Math.max(b1.w, Math.min(A.x + A.w - b1.x, (A.y + A.h - b1.y) * b1.w / b1.h)), nw = Math.max(20, Math.min(wmax, b1.w + mx)); so.x = b1.x; so.y = b1.y; so.w = nw; so.h = nw * b1.h / b1.w; }
            else { var b2 = bbox(o0); so.x = b2.x; so.y = b2.y; so.w = Math.max(6, Math.min(Math.max(b2.w, A.x + A.w - b2.x), b2.w + mx)); so.h = Math.max(6, Math.min(Math.max(b2.h, A.y + A.h - b2.y), b2.h + my)); }
          }
          draw();
        }
      });
      function eraseAt(p, tol) {
        for (var j = st.objs.length - 1; j >= 0; j--) if (hit(st.objs[j], p.x, p.y, tol)) {
          if (!drag.any) { snap(); drag.any = true; }
          st.objs.splice(j, 1); draw(); return;
        }
      }
      function up(e) {
        if (!ptrs[e.pointerId]) return;
        delete ptrs[e.pointerId];
        if (pinch) { if (Object.keys(ptrs).length < 2) pinch = null; return; }
        if (cur) {
          var ok = cur.t === 'path' || (cur.t === 'line' || cur.t === 'arrow' ? Math.hypot(cur.x2 - cur.x1, cur.y2 - cur.y1) * view.s > 4 : Math.abs(cur.w) * view.s > 4 && Math.abs(cur.h) * view.s > 4);
          if (ok) {
            if (cur.t === 'rect' || cur.t === 'ellipse') { var b = bbox(cur); cur.x = b.x; cur.y = b.y; cur.w = b.w; cur.h = b.h; }
            snap(); st.objs.push(cur);
          }
          cur = null; draw();
        }
        drag = null;
      }
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      cv.addEventListener('wheel', function (e) {   // パソコン：ホイールで拡大・縮小（ページが並ぶメモは、ホイールで上下・Ctrl＋ホイールで拡大）
        e.preventDefault();
        if (MULTI && !e.ctrlKey) { var dy = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY, dx = e.deltaMode === 1 ? e.deltaX * 30 : e.deltaX; if (e.shiftKey && !dx) { dx = dy; dy = 0; } view.tx -= dx; view.ty -= dy; clampView(); draw(); return; }
        var r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, k = Math.exp(-e.deltaY * 0.0015);
        var ix = (mx - view.tx) / view.s, iy = (my - view.ty) / view.s; view.s = zoomLim(view.s * k); view.tx = mx - ix * view.s; view.ty = my - iy * view.s; clampView(); draw();
      }, { passive: false });
      function onKey(e) {
        if (root.querySelector('.pe-dlg')) return;
        if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); }
        else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'Z'))) { e.preventDefault(); redo(); }
        else if ((e.key === 'Delete' || e.key === 'Backspace') && st.sel >= 0 && st.tool === 'move') { e.preventDefault(); snap(); st.objs.splice(st.sel, 1); st.sel = -1; drawOpts(); draw(); }
      }
      document.addEventListener('keydown', onKey);
      function pageOfSnap(j) { var x = JSON.parse(j); return x.pi != null ? x.pi : pi; }
      function undo() { if (st.tool === 'crop') cropDone(); if (!hist.length) return; setActive(pageOfSnap(hist[hist.length - 1])); fut.push(snapOf()); restore(hist.pop()); if (st.tool === 'crop') setTool('pen'); btnState(); }
      function redo() { if (!fut.length) return; setActive(pageOfSnap(fut[fut.length - 1])); hist.push(snapOf()); restore(fut.pop()); btnState(); }
      var onResize = function () { size(); fit(); };
      G.addEventListener('resize', onResize);

      function finish(save, go) {
        if (st.tool === 'crop') cropDone();
        if (!save) {
          if (hist.length || opt.dirty) { confirmBox('書き込んだ内容を捨てて閉じますか？').then(function (y) { if (y) close(null); }); return; }
          close(null); return;
        }
        PG[pi].objs = st.objs;
        function usedOf(objs) { var u = {}; objs.forEach(function (o) { if (o.t === 'img' && images[o.key]) u[o.key] = images[o.key]; }); return u; }
        if (!MULTI) {
          var used = usedOf(st.objs);
          render(base, st.objs, st.crop, used, opt.maxOut || 2400).then(function (c) {
            close({ objs: st.objs, crop: st.crop, images: used, dataUrl: c.toDataURL('image/jpeg', 0.88), w: c.width, h: c.height, changed: hist.length > 0, go: go || '' });
          });
          return;
        }
        /* ページが並ぶとき：書いたページだけ絵を作り直す */
        showHint('ページを用意しています…', 20000);
        var out = PG.map(function (g) { return { objs: g.objs, images: usedOf(g.objs) }; }), chain = Promise.resolve();
        PG.forEach(function (g, i) {
          if (!g.dirty) return;
          chain = chain.then(function () { return render(g.base, g.objs, null, out[i].images, g.maxOut).then(function (c) { out[i].dataUrl = c.toDataURL('image/jpeg', 0.88); out[i].w = c.width; out[i].h = c.height; }); });
        });
        chain.then(function () { close({ pages: out, cur: vis, changed: hist.length > 0 || PG.some(function (g) { return g.dirty; }), go: go || '' }); });
      }
      function confirmBox(msg) {
        return new Promise(function (ok) {
          var d = document.createElement('div'); d.className = 'pe-dlg';
          d.innerHTML = '<div class="bx"><b></b><div class="row"><button type="button" class="pe-btn" data-x="0">戻る</button><button type="button" class="pe-btn dark" data-x="1">捨てて閉じる</button></div></div>';
          d.querySelector('b').textContent = msg; root.appendChild(d);
          d.addEventListener('click', function (e) { var b = e.target.closest('[data-x]'); if (!b) return; d.remove(); ok(b.dataset.x === '1'); });
        });
      }
      function close(v) { document.removeEventListener('keydown', onKey); G.removeEventListener('resize', onResize); root.remove(); resolve(v); }
      root.querySelector('.pe-top').addEventListener('click', function (e) {
        var b = e.target.closest('[data-a]'); if (!b) return;
        var k = b.dataset.a;
        if (k === 'cancel') finish(false); else if (k === 'done') finish(true); else if (k === 'pgprev') goPage(vis - 1); else if (k === 'pgnext') goPage(vis + 1); else if (k === 'pgadd') finish(true, 'add'); else if (k === 'undo') undo(); else if (k === 'redo') redo(); else if (k === 'fit') { if (st.tool === 'crop') fitAll(); else if (MULTI) goPage(vis); else fit(); }
      });

      var start = MULTI ? Math.max(0, Math.min(PG.length - 1, opt.start || 0)) : 0; setActive(start); vis = start;
      if (opt.selectLast && st.objs.length) { st.tool = 'move'; st.sel = st.objs.length - 1; }
      else if (opt.tool) st.tool = opt.tool;
      drawTools(); drawOpts(); btnState();
      pagerState();
      requestAnimationFrame(function () { size(); fit(); showHint(MULTI && PG.length > 1 ? (G.matchMedia && G.matchMedia('(pointer:fine)').matches ? 'ホイールで上下のページへ・Ctrl＋ホイールで拡大' : '指2本で上下に動かすと次のページ') : '指1本で書く・指2本で拡大と移動', 2600); });
      G.__peTest = { st: st, view: view, PG: PG, page: function () { return { pi: pi, vis: vis }; }, W: W, H: H, crop: function () { return { idx: cropIdx, work: cropWork }; } };   // 確かめ用（画面の外からは使わない）
    });
  }
  G.PEditor = { open: open, render: render, loadImg: loadImg };
})(window);
