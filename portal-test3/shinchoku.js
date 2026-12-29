/* 現場管理ポータル：進捗状況（進捗・是正）2026-12-27
   ・現場のタブ「進捗」の中身。index.html が Shin.mount(置き場, つなぎ) で呼ぶ
   ・資料タブの図面（PDF）→ 範囲 → ダクトの線の色 → 灰色に自動で塗る → 押して足す・外す → 登録。登録した図面を色でなぞる
   ・図面に写真は貼らない。番号と撮った向きの矢印だけ（進捗＝P1〜、是正＝Z1〜。図面ごとに1から自動）
   ・なぞる・図面の登録・是正を書く・確認済み＝現場管理者とマスターだけ。担当者は直した後の写真を入れて「直した」にするだけ（2026-12-27 ユーザー決定）
   データ：sites/{s}/shinchoku/{図面}（名前・色・割合）、shinchokuBody/{図面}（塗りの中身。1枚に1つで上書き）、shinPins/{番号}
     塗りの中身は1点1数字：255＝ダクトではない、0＝灰色（まだ）、1〜＝色の番号。同じ数字の続く長さで縮めて文字にする
     図面の絵と写真は、注文の写真と同じ置き場（orderPhotos）。現場が終わると、今の仕組みでドライブへ移る */
(function (G) {
  'use strict';
  const NO = 255, KEEP = 254, HI = 3200;   // HI：自動で塗るときの図面の長い辺（点）。塗りはその半分の細かさで持つ
  const DEF = [{ id: 1, name: '吊り込み', c: '#e0a100' }, { id: 2, name: '取付', c: '#2277c4' }, { id: 3, name: '保温', c: '#8a4fb0' }, { id: 4, name: '完了', c: '#2f8f4e' }];
  const MORE = ['#d0561f', '#0b8d92', '#c2367c', '#5c6b2f', '#7a4a21', '#3b4cc0', '#b3261e', '#e0a100', '#2277c4', '#8a4fb0', '#2f8f4e'];
  const ZS = ['未', '直した', '確認済み'], ZC = { '未': '#c62828', '直した': '#a86400', '確認済み': '#237a3f' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const el = (h, p) => { const t = document.createElement('template'); t.innerHTML = h.trim(); const e = t.content.firstElementChild; if (p) p.appendChild(e); return e; };
  const p2 = n => String(n).padStart(2, '0'), ymd = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  const md = t => { const d = new Date(t); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + d.getHours() + ':' + p2(d.getMinutes()); };
  const due = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? (+m[2]) + '/' + (+m[3]) : ''; };
  const rgb = h => [1, 3, 5].map(k => parseInt(h.substr(k, 2), 16));
  const late = z => z.due && z.state === '未' && z.due < ymd(new Date());

  const CSS = `
.sg{--i:var(--kInk,#111827);--i2:var(--kInk2,#374151);--c:var(--kCard,#fff);--b:var(--kBg,#eef0f3);--l:var(--kLine,#9ca3af);--l2:var(--kLine2,#d1d5db);--s:var(--kSoft,#f3f4f6);--tr:var(--kTrough,#e5e7eb);--lk:var(--kLink,#1d4ed8);color:var(--i);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Yu Gothic UI","Hiragino Sans",Meiryo,sans-serif;font-size:15px;line-height:1.45}
.sg *{box-sizing:border-box}.sg button{font:inherit;color:inherit;cursor:pointer}
.sg-btn{min-height:42px;padding:0 14px;border:1px solid var(--l);border-radius:10px;background:var(--c);font-weight:700!important;white-space:nowrap}.sg-btn.on,.sg-btn.main{background:#1f5f8b;border-color:#1f5f8b;color:#fff!important}.sg-btn.ng{color:var(--kNgT,#991b1b)!important;border-color:var(--kNgT,#991b1b)}.sg-btn.ok{background:#237a3f;border-color:#237a3f;color:#fff!important}.sg-btn:disabled{opacity:.4;cursor:default}
.sg-seg{display:flex;gap:3px;padding:4px;border-radius:12px;background:var(--tr)}.sg-seg button{flex:1;min-height:40px;padding:0 16px;border:0;border-radius:9px;background:none;font-weight:700;white-space:nowrap}.sg-seg button.on{background:#1f5f8b;color:#fff}select.sg-btn{width:auto!important;color:inherit;font:inherit}
.sg-n{display:inline-block;min-width:22px;margin-left:6px;padding:1px 7px;border-radius:99px;background:#c62828;color:#fff;font-size:13px;text-align:center}
.sg-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:12px 0}
.sg-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px}
.sg-card{display:block;width:100%;padding:0;text-align:left;border:1px solid var(--l2);border-radius:14px;background:var(--c);overflow:hidden}.sg-card:hover{border-color:var(--l)}.sg-card img{display:block;width:100%;height:150px;object-fit:contain;background:#fff;border-bottom:1px solid var(--l2)}.sg-card>div{padding:10px 12px 12px}.sg-card b{font-size:16px;word-break:break-all}.sg-card .p{display:flex;align-items:baseline;gap:8px;margin:4px 0}.sg-card .p strong{font-size:26px;line-height:1.1}
.sg-bar{display:flex;height:12px;border-radius:6px;overflow:hidden;background:#b7bdc4}.sg-bar i{display:block}
.sg-sub{font-size:13px;color:var(--i2)}.sg-none{padding:26px 8px;text-align:center;color:var(--i2)}
.sg-list{display:grid;gap:8px}.sg-z{display:grid;grid-template-columns:auto 1fr auto;gap:4px 10px;align-items:start;width:100%;padding:10px 12px;text-align:left;border:1px solid var(--l2);border-radius:12px;background:var(--c)}.sg-z.on{outline:3px solid var(--lk);outline-offset:-1px}.sg-z b.no{font-size:16px}.sg-z .t{font-weight:700;word-break:break-word}.sg-z .sg-sub{grid-column:2/4}
.sg-st{display:inline-block;padding:2px 10px;border-radius:99px;color:#fff;font-weight:700;font-size:13px;white-space:nowrap}.sg-late{color:var(--kNgT,#991b1b);font-weight:800}
.sg-chip{min-height:38px;padding:0 13px;border:1px solid var(--l);border-radius:99px;background:var(--c);font-weight:700}.sg-chip.on{background:#1f5f8b;border-color:#1f5f8b;color:#fff}
.sg-ov{position:fixed;inset:0;z-index:3600;display:flex;flex-direction:column;background:var(--b);overscroll-behavior:contain}
.sg-top{flex:none;display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top) + 8px) 12px 8px;background:var(--c);border-bottom:1px solid var(--l2)}.sg-top .t{flex:1;min-width:0;font-size:17px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sg-main{flex:1;display:flex;min-height:0}.sg-l{flex:1;min-width:0;display:flex;flex-direction:column}
.sg-view{position:relative;flex:1;min-height:0;overflow:hidden;touch-action:none;background:#c9ced5;cursor:grab;user-select:none;-webkit-user-select:none}.sg-view.tool{cursor:crosshair}
.sg-stage{position:absolute;left:0;top:0;transform-origin:0 0;background:#fff;box-shadow:0 0 0 1px #8d96a0}.sg-stage>img,.sg-stage>canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;-webkit-user-drag:none}
.sg-boxr{position:absolute;border:2px dashed #111;background:rgba(31,95,139,.14);pointer-events:none;border-width:calc(2px*var(--iv,1))}
.sg-bub{position:absolute;border:2px solid #111;border-radius:50%;pointer-events:none;box-shadow:0 0 0 1px #fff}
.sg-zoom{position:absolute;right:10px;bottom:10px;display:flex;flex-direction:column;gap:6px;z-index:3}.sg-zoom button{width:44px;height:44px;border:1px solid #6b7580;border-radius:10px;background:#fff;color:#111827!important;font-size:20px!important;font-weight:700;padding:0}.sg-zoom .w{font-size:13px!important}
.sg-tools{flex:none;display:flex;gap:6px;align-items:center;padding:8px 10px;background:var(--c);border-bottom:1px solid var(--l2);overflow-x:auto;scrollbar-width:none}.sg-tools>*{flex:none}
.sg-hint{flex:none;padding:6px 12px;background:var(--s);font-size:14px;font-weight:600;border-bottom:1px solid var(--l2)}
.sg-side{flex:none;width:330px;display:flex;flex-direction:column;background:var(--c);border-left:1px solid var(--l2);overflow:auto;padding:12px;-webkit-overflow-scrolling:touch}
.sg-side h4{margin:14px 0 8px;font-size:15px}.sg-side h4:first-child{margin-top:0}
.sg-col{display:flex;width:100%;align-items:center;gap:9px;min-height:44px;margin-bottom:6px;padding:0 10px;border:1px solid var(--l2);border-radius:10px;background:var(--c);text-align:left}.sg-col.on{border-color:#1f5f8b;box-shadow:inset 0 0 0 2px #1f5f8b}.sg-col i{flex:none;width:30px;height:15px;border-radius:7px}.sg-col span{flex:1;min-width:0;font-weight:700;word-break:break-all}.sg-col em{font-style:normal;font-weight:800}
.sg-cr{display:flex;gap:6px}.sg-cr .sg-col{flex:1;min-width:0}.sg-cr .e{flex:none;width:44px;height:44px;border:1px solid var(--l2);border-radius:10px;background:var(--c)}
.sg-big{font-size:42px;font-weight:800;line-height:1.1}
.sg-pin{position:absolute;width:0;height:0;padding:0;border:0;background:none;transform:scale(var(--iv,1));z-index:1}.sg-pin b{position:absolute;left:-17px;top:-17px;width:34px;height:34px;border:2px solid #fff;border-radius:50%;background:var(--pc);color:#fff;font:800 13px/30px "Segoe UI",sans-serif;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,.45)}.sg-pin i{position:absolute;left:0;top:0;width:0;height:0}.sg-pin i::after{content:'';position:absolute;left:19px;top:-9px;border:9px solid transparent;border-left:15px solid var(--pc);border-right:0;filter:drop-shadow(0 0 1px #fff)}.sg-pin.on{z-index:2}.sg-pin.on b{box-shadow:0 0 0 4px #111}.sg-view.tool .sg-pin{pointer-events:none}
.sg-fb{position:fixed;inset:0;z-index:3700;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(0,0,0,.5)}.sg-f{width:100%;max-width:560px;max-height:100%;overflow:auto;padding:16px;border-radius:14px;background:var(--c)}.sg-f h3{margin:0 0 10px;font-size:18px;display:flex;align-items:center;gap:8px}.sg-f h3 .sp{flex:1}
.sg-f label.k{display:block;margin:12px 0 5px;font-weight:800;font-size:14px}.sg-f input[type=text],.sg-f input[type=date],.sg-f textarea,.sg-f select{width:100%;min-height:44px;padding:9px 10px;border:1px solid var(--l);border-radius:9px;background:var(--c);color:inherit;font:16px/1.4 inherit;font-family:inherit}.sg-f textarea{min-height:76px;resize:vertical}
.sg-ph{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;margin-bottom:8px}.sg-ph div{position:relative;aspect-ratio:4/3;border-radius:9px;background:#8d96a0 center/cover;overflow:hidden}.sg-ph img{width:100%;height:100%;object-fit:cover;cursor:zoom-in;display:block}.sg-ph button{position:absolute;right:4px;top:4px;width:34px;height:34px;border:0;border-radius:50%;background:rgba(0,0,0,.72);color:#fff!important}
.sg-foot{position:sticky;bottom:-16px;display:flex;gap:8px;flex-wrap:wrap;margin:16px -16px -16px;padding:12px 16px;background:var(--c);border-top:1px solid var(--l2)}.sg-foot .sp{flex:1}
.sg-two{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}
.sg-sw{display:flex;gap:6px;flex-wrap:wrap}.sg-sw button{width:40px;height:40px;border:2px solid var(--l2);border-radius:10px}.sg-sw button.on{border-color:var(--i);box-shadow:0 0 0 2px var(--i)}
.sg-lc{display:inline-flex;align-items:center;gap:7px}.sg-lc i{width:26px;height:6px;border-radius:3px}
.sg-pg{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px;padding:14px;overflow:auto;flex:1;align-content:start}.sg-pg button{padding:6px;border:1px solid var(--l);border-radius:10px;background:var(--c)}.sg-pg canvas{width:100%;display:block;background:#fff}
.sg-wait{position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);z-index:5;padding:14px 20px;border-radius:12px;background:#111827;color:#fff;font-weight:700;text-align:center;max-width:86%}
.sg-lb{position:fixed;inset:0;z-index:3800;background:#000;display:flex;align-items:center;justify-content:center;cursor:zoom-out}.sg-lb img{max-width:100%;max-height:100%}
.sg-more{display:none}
@media (max-width:760px){.sg-main{flex-direction:column}.sg-side{width:auto;max-height:36vh;border-left:0;border-top:1px solid var(--l2);padding:10px 12px calc(10px + env(safe-area-inset-bottom))}.sg-side.min{max-height:calc(52px + env(safe-area-inset-bottom));overflow:hidden}.sg-more{display:block}.sg-top .sg-seg button{padding:0 11px}.sg-big{font-size:30px}.sg-cols{display:grid;grid-template-columns:1fr 1fr;gap:0 6px}.sg-cols .sg-col{padding:0 7px}.sg-cols .e{display:none}.sg-cards{grid-template-columns:1fr}.sg-tools .sg-btn{padding:0 11px}}
`;

  /* ---------- 塗りの中身を短い文字にする・戻す ---------- */
  function enc(a) {
    const o = [];
    for (let i = 0, n = a.length; i < n;) { const v = a[i]; let j = i + 1; while (j < n && a[j] === v) j++; let r = j - i; o.push(v); while (r > 127) { o.push(r & 127 | 128); r >>>= 7; } o.push(r); i = j; }
    let s = ''; for (let i = 0; i < o.length; i += 8192) s += String.fromCharCode.apply(null, o.slice(i, i + 8192));
    return btoa(s);
  }
  function dec(t, n) {
    const s = atob(t || ''), a = new Uint8Array(n).fill(NO);
    for (let i = 0, p = 0; i < s.length && p < n;) { const v = s.charCodeAt(i++); let r = 0, k = 0, b; do { b = s.charCodeAt(i++); r |= (b & 127) << k; k += 7; } while (b & 128); a.fill(v, p, p + r); p += r; }
    return a;
  }
  const count = a => { const n = new Array(256).fill(0); for (let i = 0; i < a.length; i++) n[a[i]]++; return n; };
  const total = n => { let t = 0; for (let i = 0; i < KEEP; i++) t += n[i]; return t; };
  const pctOf = n => { const o = {}; for (let i = 0; i < KEEP; i++) if (n[i]) o[i] = n[i]; return o; };
  const per = (v, t) => t ? (v && v / t < .005 ? '1%未満' : v < t && v / t >= .995 ? '99%' : Math.round(v / t * 100) + '%') : '－';

  /* ---------- 図面を動かす・大きくする（指2本・マウスの輪・＋−）。道具があるときは指1本で道具 ---------- */
  function mkView(box, w, h) {
    const st = el('<div class="sg-stage"></div>', box); st.style.width = w + 'px'; st.style.height = h + 'px';
    const v = { box, st, w, h, x: 0, y: 0, k: 1, tool: null }, P = new Map(); let mode = '', g = null;
    v.apply = () => { st.style.transform = `translate(${v.x}px,${v.y}px) scale(${v.k})`; st.style.setProperty('--iv', 1 / v.k); };
    v.fit = () => { const r = box.getBoundingClientRect(); v.k = Math.min((r.width - 16) / w, (r.height - 16) / h) || 1; v.min = v.k * .6; v.x = (r.width - w * v.k) / 2; v.y = (r.height - h * v.k) / 2; v.fitted = true; v.apply(); };
    v.zoom = (f, cx, cy) => { const r = box.getBoundingClientRect(); if (cx == null) { cx = r.width / 2; cy = r.height / 2; } const k = Math.max(v.min || .05, Math.min(12, v.k * f)); v.x = cx - (cx - v.x) * k / v.k; v.y = cy - (cy - v.y) * k / v.k; v.k = k; v.fitted = false; v.apply(); };
    v.center = (x, y) => { const r = box.getBoundingClientRect(); if (v.k < v.min / .6 * 1.6) v.k = v.min / .6 * 1.6; v.x = r.width / 2 - x * v.k; v.y = r.height / 2 - y * v.k; v.fitted = false; v.apply(); };
    v.setTool = t => { v.tool = t; box.classList.toggle('tool', !!t); };
    const rel = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, at = p => [(p[0] - v.x) / v.k, (p[1] - v.y) / v.k];
    const pinch = () => { const [a, b] = [...P.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
    box.addEventListener('pointerdown', e => {
      if (e.target.closest('.sg-zoom,.sg-pin')) return;
      e.preventDefault(); try { box.setPointerCapture(e.pointerId); } catch (x) {}
      P.set(e.pointerId, rel(e));
      if (P.size === 2) { if (mode === 'tool' && v.tool && v.tool.cancel) v.tool.cancel(); mode = 'pinch'; g = pinch(); return; }
      if (P.size > 2) return;
      if (v.tool && e.button === 0) { mode = 'tool'; v.tool.down(at(rel(e))); } else { mode = 'pan'; g = rel(e); }
    });
    box.addEventListener('pointermove', e => {
      if (v.tool && v.tool.hover && e.pointerType === 'mouse') v.tool.hover(at(rel(e)));
      if (!P.has(e.pointerId)) return;
      P.set(e.pointerId, rel(e));
      if (mode === 'pinch' && P.size >= 2) { const n = pinch(); v.x += n.x - g.x; v.y += n.y - g.y; v.zoom(n.d / g.d, n.x, n.y); g = n; }
      else if (mode === 'pan') { const p = rel(e); v.x += p[0] - g[0]; v.y += p[1] - g[1]; g = p; v.fitted = false; v.apply(); }
      else if (mode === 'tool' && v.tool) (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).concat(e).forEach(q => v.tool.move(at(rel(q))));
    });
    const up = e => { if (!P.delete(e.pointerId)) return; if (mode === 'tool' && v.tool) { e.type === 'pointercancel' && v.tool.cancel ? v.tool.cancel() : v.tool.up(at(rel(e))); mode = ''; } if (!P.size) mode = ''; else if (mode === 'pinch' && P.size === 1) { mode = ''; } };
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    box.addEventListener('contextmenu', e => e.preventDefault());
    box.addEventListener('wheel', e => { e.preventDefault(); const p = rel(e); v.zoom(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * .0022), p[0], p[1]); }, { passive: false });
    const z = el('<div class="sg-zoom"><button type="button" aria-label="大きく">＋</button><button type="button" aria-label="小さく">−</button><button type="button" class="w">全体</button></div>', box), b = z.children;
    b[0].onclick = () => v.zoom(1.4); b[1].onclick = () => v.zoom(1 / 1.4); b[2].onclick = v.fit;
    if (window.ResizeObserver) { v.ro = new ResizeObserver(() => { if (v.fitted) v.fit(); }); v.ro.observe(box); }
    v.fit(); return v;
  }
  /** 塗りの絵。a（1点1数字）を色にして canvas へ。直した所だけ描き直す */
  function mkPaint(st, w, h, lut) {
    const c = el('<canvas></canvas>', st); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h), d = new Uint32Array(im.data.buffer);
    return { c, draw(a, x0 = 0, y0 = 0, x1 = w, y1 = h) { x0 = Math.max(0, x0 | 0); y0 = Math.max(0, y0 | 0); x1 = Math.min(w, Math.ceil(x1)); y1 = Math.min(h, Math.ceil(y1)); if (x1 <= x0 || y1 <= y0) return; const L = lut(); for (let y = y0; y < y1; y++) for (let i = y * w + x0, e = y * w + x1; i < e; i++) d[i] = L[a[i]]; x.putImageData(im, 0, 0, x0, y0, x1 - x0, y1 - y0); } };
  }
  const px32 = (r, g, b, a) => (a << 24 | b << 16 | g << 8 | r) >>> 0;
  const lutOf = cols => { const L = new Uint32Array(256).fill(px32(105, 113, 123, 120)); L[NO] = L[KEEP] = 0; (cols || []).forEach(k => { const q = rgb(k.c); L[k.id] = px32(q[0], q[1], q[2], 165); }); return L; };
  /** 筆・囲みの道具。set(i) が1点を直して true を返す */
  function brush(v, o) {
    let last = null, box = null, bub = null; const w = v.w, h = v.h;
    const dab = (x, y) => { const r = o.r(), x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(w, Math.ceil(x + r) + 1), y0 = Math.max(0, Math.floor(y - r)), y1 = Math.min(h, Math.ceil(y + r) + 1); for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) if ((i - x) ** 2 + (j - y) ** 2 <= r * r) o.set(j * w + i); return [x0, y0, x1, y1]; };
    const line = (a, b) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.max(1, o.r() / 3))); let q = [w, h, 0, 0]; for (let k = 0; k <= n; k++) { const z = dab(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); q = [Math.min(q[0], z[0]), Math.min(q[1], z[1]), Math.max(q[2], z[2]), Math.max(q[3], z[3])]; } o.draw(...q); };
    const rect = p => { const x = Math.min(last[0], p[0]), y = Math.min(last[1], p[1]); box.style.cssText = `left:${x}px;top:${y}px;width:${Math.abs(last[0] - p[0])}px;height:${Math.abs(last[1] - p[1])}px`; };
    const drop = () => { if (box) box.remove(); box = last = null; };
    const show = p => { if (o.rect()) { if (bub) bub.style.display = 'none'; return; } if (!bub) bub = el('<div class="sg-bub"></div>', v.st); const r = o.r(); bub.style.cssText = `left:${p[0] - r}px;top:${p[1] - r}px;width:${2 * r}px;height:${2 * r}px;border-width:${2 / v.k}px`; };
    return {
      down(p) { o.begin(); last = p; if (o.rect()) { box = el('<div class="sg-boxr"></div>', v.st); rect(p); } else line(p, p); },
      move(p) { if (!last) return; if (box) rect(p); else { line(last, p); last = p; } },
      up(p) { if (!last) return; if (box) { const x0 = Math.max(0, Math.floor(Math.min(last[0], p[0]))), x1 = Math.min(w, Math.ceil(Math.max(last[0], p[0]))), y0 = Math.max(0, Math.floor(Math.min(last[1], p[1]))), y1 = Math.min(h, Math.ceil(Math.max(last[1], p[1]))); for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) o.set(j * w + i); o.draw(x0, y0, x1, y1); } drop(); o.end(); },
      cancel() { if (!last) return; drop(); o.undo(); }, hover: show, gone() { if (bub) bub.remove(); bub = null; }
    };
  }

  /* ---------- PDF から、選んだ色の線だけを描かせる ---------- */
  const hx = s => { const m = /^rgba?\((\d+), ?(\d+), ?(\d+)/.exec(s); return m ? '#' + [1, 2, 3].map(i => (+m[i]).toString(16).padStart(2, '0')).join('') : String(s).toLowerCase(); };
  async function render(page, scale, X0, Y0, w, h, want, seen) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
    const P = CanvasRenderingContext2D.prototype, o = {}, back = () => { for (const k in o) P[k] = o[k]; };
    if (want || seen) {
      ['stroke', 'fill', 'fillText', 'strokeText'].forEach(k => { o[k] = P[k]; });
      P.stroke = function (...a) { const s = hx(this.strokeStyle); if (seen) seen.add(s); if (want && s !== want) return; return o.stroke.apply(this, a); };
      if (want) ['fill', 'fillText', 'strokeText'].forEach(k => { P[k] = function () {}; });
    }
    try { await page.render({ canvasContext: x, viewport: page.getViewport({ scale, offsetX: -X0, offsetY: -Y0 }) }).promise; } finally { back(); }
    return { c, x };
  }
  /** 線 → 線で囲まれた所に番号を付け、それぞれの太さ（面積×2÷まわり）を出す */
  function regions(M, w, h) {
    const n = w * h, L = new Int32Array(n), q = new Int32Array(n), th = [0], area = [0], edge = [false]; let id = 0;
    for (let a = 0; a < n; a++) {
      if (M[a] || L[a]) continue;
      let qh = 0, qt = 0, e = false, pr = 0; id++; q[qt++] = a; L[a] = id;
      while (qh < qt) {
        const i = q[qh++], z = i % w; let b = false;
        if (z) { if (M[i - 1]) b = true; else if (!L[i - 1]) { L[i - 1] = id; q[qt++] = i - 1; } } else e = true;
        if (z < w - 1) { if (M[i + 1]) b = true; else if (!L[i + 1]) { L[i + 1] = id; q[qt++] = i + 1; } } else e = true;
        if (i >= w) { if (M[i - w]) b = true; else if (!L[i - w]) { L[i - w] = id; q[qt++] = i - w; } } else e = true;
        if (i < n - w) { if (M[i + w]) b = true; else if (!L[i + w]) { L[i + w] = id; q[qt++] = i + w; } } else e = true;
        if (b) pr++;
      }
      th.push(2 * qt / Math.max(1, pr)); area.push(qt); edge.push(e);
    }
    return { L, th, area, edge };
  }
  function fat(M, w, h, R) {   // 線を少し太らせて、すき間をふさぐ
    for (const s of [1, w]) { const n = new Uint8Array(M); for (let i = R * w; i < w * h - R * w; i++) if (M[i]) for (let k = -R; k <= R; k++) n[i + k * s] = 1; M = n; }
    return M;
  }

  /* ================= 本体 ================= */
  let A = null;   // 今開いているタブ
  const libs = {};
  const lib = u => libs[u] || (libs[u] = new Promise((ok, ng) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { delete libs[u]; ng(new Error('部品を読み込めませんでした。電波のある所でもう一度お試しください。')); }; document.head.appendChild(s); }));
  const col = n => A.C.f.collection(A.C.db, 'sites', A.C.s.id, n), ref = (n, id) => id ? A.C.f.doc(col(n), id) : A.C.f.doc(col(n));
  const who = () => ({ by: A.C.me.uid, byName: A.C.me.name || A.C.me.uid });
  const denied = e => e && e.code === 'permission-denied' ? '権限がありません。' : /Invalid PDF|PasswordException|No password/i.test(String(e && (e.name + e.message))) ? 'このPDFは開けません（壊れているか、パスワードが付いています）。' : (e && e.message) || '保存できませんでした。';
  const call = (fn, a) => A.C.host.call(fn, a);
  const PH = new Map();
  const photo = p => { if (!PH.has(p)) PH.set(p, call('getDenpyoPhotos', [A.C.host.site, [p]]).then(r => { const u = (r.photos || {})[p]; if (!u) PH.delete(p); return u || ''; }).catch(() => { PH.delete(p); return ''; })); return PH.get(p); };
  const upload = u => call('uploadDenpyoPhoto', [A.C.host.site, u]).then(r => { PH.set(r.id, Promise.resolve(u)); return r.id; });
  const sheetOf = id => A.sheets.find(x => x.id === id), colsOf = m => (m.colors || DEF).filter(c => !c.del);
  const pinsOf = (id, t) => A.pins.filter(p => p.sheet === id && (!t || p.t === t)).sort((a, b) => a.no - b.no);
  const doneOf = m => { const c = colsOf(m); return c.find(x => x.id === m.done) || c[c.length - 1]; };
  const skip = t => '<span data-i18n-skip>' + esc(t) + '</span>';

  function dispose() { if (!A) return; A.un.forEach(f => { try { f(); } catch (e) {} }); if (A.S) closeSheet(true); document.querySelectorAll('.sg-ov,.sg-fb,.sg-lb').forEach(e => e.remove()); document.body.style.overflow = ''; A = null; }
  function mount(root, C) {
    dispose(); PH.clear();
    if (!document.getElementById('sg-css')) { const s = document.createElement('style'); s.id = 'sg-css'; s.textContent = CSS; document.head.appendChild(s); }
    const a = A = { root, C, sheets: [], pins: [], tab: mount.tab || 'shin', st: '残り', co: '', un: [], S: null, ready: 0 };
    root.className = 'sg'; root.innerHTML = '<div class="sg-none">読み込んでいます…</div>';
    const on = (n, k) => C.f.onSnapshot(col(n), q => {
      if (A !== a) return;
      if (!document.contains(root)) { dispose(); return; }
      a[k] = q.docs.map(d => ({ id: d.id, ...d.data() })).filter(x => !x.deleted); a.ready |= k === 'sheets' ? 1 : 2;
      if (k === 'sheets') a.sheets.sort((x, y) => String(x.name).localeCompare(String(y.name), 'ja', { numeric: true }));
      if (a.ready === 3) { home(); if (a.S) sheetChanged(); }
    }, e => { if (A === a) root.innerHTML = '<div class="sg-none">' + esc('読み込めませんでした：' + denied(e)) + '</div>'; });
    a.un.push(on('shinchoku', 'sheets'), on('shinPins', 'pins'));
    const net = () => { if (A === a) flush(); }; window.addEventListener('online', net); a.un.push(() => window.removeEventListener('online', net));
    const key = e => { if (e.key !== 'Escape' || A !== a) return; const l = document.querySelector('.sg-lb'); if (l) l.remove(); else if (!document.querySelector('.sg-fb') && a.S) closeSheet(); }; document.addEventListener('keydown', key); a.un.push(() => document.removeEventListener('keydown', key));
    flush();
  }

  /* ---------- タブの中：図面の一覧・是正の一覧 ---------- */
  const bar = m => { const t = m.tot || 0; return '<div class="sg-bar">' + colsOf(m).map(c => (m.pct || {})[c.id] && t ? `<i style="width:${m.pct[c.id] / t * 100}%;background:${esc(c.c)}"></i>` : '').join('') + '</div>'; };
  const zLeft = () => A.pins.filter(p => p.t === 'Z' && p.state !== '確認済み' && sheetOf(p.sheet)).length;
  const zRow = (z, withSheet, on) => `<button type="button" class="sg-z${on ? ' on' : ''}" data-z="${z.id}"><b class="no" data-i18n-skip>Z${z.no}</b><span class="t" data-i18n-skip>${esc(z.text || '')}</span><span class="sg-st" style="background:${ZC[z.state]}">${z.state}</span><span class="sg-sub">${[withSheet ? skip((sheetOf(z.sheet) || {}).name || '') : '', skip([z.co, z.person].filter(Boolean).join(' ')) , z.due ? `<span class="${late(z) ? 'sg-late' : ''}"><span>期限</span> ${due(z.due)}${late(z) ? ' <span>過ぎています</span>' : ''}</span>` : ''].filter(x => x && x !== skip('')).join('　')}</span></button>`;
  function home() {
    const { root, C } = A, n = zLeft(); let h = `<div class="sg-seg"><button type="button" data-t="shin" class="${A.tab === 'shin' ? 'on' : ''}">進捗</button><button type="button" data-t="zesei" class="${A.tab === 'zesei' ? 'on' : ''}"><span>是正</span>${n ? `<span class="sg-n">${n}</span>` : ''}</button></div>`;
    if (A.tab === 'shin') {
      if (C.mgr) h += '<div class="sg-row"><button type="button" class="sg-btn main" data-x="add">＋ 図面を登録</button></div>'; else h += '<div style="height:12px"></div>';
      const maps = A.sheets.filter(m => !m.noMap);   // noMap：図面の無い是正の入れ物（事業者パトロールの ×。2026-12-28）
      h += maps.length ? '<div class="sg-cards">' + maps.map(m => { const d = doneOf(m), z = pinsOf(m.id, 'Z').filter(p => p.state !== '確認済み').length; return `<button type="button" class="sg-card" data-s="${m.id}"><img alt="" src="${esc(m.thumb || '')}"><div><b data-i18n-skip>${esc(m.name)}</b><div class="p"><strong>${per((m.pct || {})[d.id] || 0, m.tot)}</strong>${skip(d.name)}${z ? `<span style="flex:1"></span><span>是正</span><span class="sg-n" style="margin:0">${z}</span>` : ''}</div>${bar(m)}<div class="sg-sub" style="margin-top:6px">${m.paintAt ? md(m.paintAt) + '　' + skip(m.paintByName || '') : 'まだなぞっていません'}</div></div></button>`; }).join('') + '</div>'
        : `<div class="sg-none">${C.mgr ? '図面がまだありません。「＋ 図面を登録」から、資料タブの図面（PDF）を選んでください。' : '図面がまだありません。図面は現場管理者が登録します。'}</div>`;
    } else {
      const all = A.pins.filter(p => p.t === 'Z' && sheetOf(p.sheet)), cos = [...new Set(all.map(z => z.co || ''))].sort((a, b) => a.localeCompare(b, 'ja'));
      if (A.co && !cos.includes(A.co)) A.co = '';
      const ok = z => A.st === '全部' || (A.st === '残り' ? z.state !== '確認済み' : z.state === A.st), inCo = all.filter(z => !A.co || z.co === A.co), l = inCo.filter(ok).sort((a, b) => (a.due || '9') < (b.due || '9') ? -1 : (a.due || '9') > (b.due || '9') ? 1 : (a.at || 0) - (b.at || 0));
      h += '<div class="sg-row">' + ['残り', ...ZS, '全部'].map(s => `<button type="button" class="sg-chip${A.st === s ? ' on' : ''}" data-st="${s}"><span>${s}</span> ${inCo.filter(z => s === '全部' || (s === '残り' ? z.state !== '確認済み' : z.state === s)).length}</button>`).join('') + '</div>';
      if (cos.filter(Boolean).length) h += '<div class="sg-row">' + ['', ...cos.filter(Boolean)].map(c => `<button type="button" class="sg-chip${A.co === c ? ' on' : ''}" data-co="${esc(c)}">${c ? skip(c) : '全部の業者'}</button>`).join('') + '</div>';
      if (all.length) h += '<div class="sg-row"><button type="button" class="sg-btn" data-x="pdf">業者別の一覧をPDFにする</button></div>';
      h += l.length ? '<div class="sg-list">' + l.map(z => zRow(z, true)).join('') + '</div>' : `<div class="sg-none">${all.length ? 'この条件の是正はありません。' : C.mgr ? '是正はまだありません。「進捗」で図面を開き、「是正」に切り替えて、直してほしい所に番号を置いてください。' : '是正はまだありません。'}</div>`;
    }
    root.innerHTML = h;
    root.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.t) { A.tab = mount.tab = d.t; home(); } else if (d.st) { A.st = d.st; home(); } else if ('co' in d) { A.co = d.co; home(); }
      else if (d.s) openSheet(d.s, 'shin'); else if (d.z) { const z = A.pins.find(p => p.id === d.z); if ((sheetOf(z.sheet) || {}).noMap) pinForm(z); else openSheet(z.sheet, 'zesei', z.id); }
      else if (d.x === 'add') wizard(); else if (d.x === 'pdf') pdfForm();
    };
  }

  /* ---------- 塗りを送る。ほかの人の塗りは消さず、自分が直した点だけを重ねる。電波がなければ端末に残して、戻ったら送る ---------- */
  const sKey = id => 'shin:' + A.C.s.id + ':' + id;
  const diffOf = (a, b) => { const d = new Uint8Array(a.length).fill(KEEP); let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { d[i] = b[i]; n++; } return n ? d : null; };
  async function push(id, d) {
    const C = A.C, mr = ref('shinchoku', id), br = ref('shinchokuBody', id), me = who(); let out = null;
    await C.f.runTransaction(C.db, async t => {
      const m = await t.get(mr), b = await t.get(br); out = null;
      if (!m.exists() || m.data().deleted || !b.exists()) return;
      const x = m.data(), a = dec(b.data().d, x.mw * x.mh); if (d.length !== a.length) return;
      for (let i = 0; i < a.length; i++) if (d[i] !== KEEP) a[i] = d[i];
      const s = enc(a), n = count(a), rev = (b.data().rev || 0) + 1; if (s.length > 950000) throw new Error('塗りが細かすぎて保存できません。範囲をせまくして、図面を分けて登録してください。');
      t.set(br, { d: s, rev }); t.update(mr, { pct: pctOf(n), tot: total(n), paintAt: Date.now(), paintBy: me.by, paintByName: me.byName });
      out = { a, rev };
    });
    return out;
  }
  let flushing = false;
  async function flush() {   // 前に送れなかった塗り
    if (flushing || !A || A.C.offline()) return; flushing = true; const a = A;
    try {
      for (const k of Object.keys(localStorage).filter(k => k.startsWith('shin:' + a.C.s.id + ':'))) {
        const id = k.split(':').pop(); if (A !== a) break; if (a.S && a.S.id === id) { if (a.S.cur) save(); continue; }
        const o = JSON.parse(localStorage.getItem(k)), t = localStorage.getItem(k);
        try { await push(id, dec(o.d, o.n)); if (localStorage.getItem(k) === t) localStorage.removeItem(k); } catch (e) { if (e && e.code === 'permission-denied') localStorage.removeItem(k); }
      }
    } catch (e) {} finally { flushing = false; }
  }
  const status = t => { const e = A && A.S && A.S.ov.querySelector('.sg-save'); if (e) e.textContent = t; };
  function later() { const S = A.S; S.dirty = true; status('保存しています…'); clearTimeout(S.tm); S.tm = setTimeout(save, 900); }
  async function save() {
    const a = A, S = A && A.S; if (!S || !S.cur) return; clearTimeout(S.tm);
    if (S.saving) { S.again = true; return; }
    const my = S.cur.slice(), d = diffOf(S.syn, my), k = sKey(S.id); S.dirty = false;
    if (!d) { localStorage.removeItem(k); status(''); return; }
    try { localStorage.setItem(k, JSON.stringify({ d: enc(d), n: d.length })); } catch (e) {}
    if (a.C.offline()) { status('電波なし（戻ったら送ります）'); return; }
    S.saving = true;
    try {
      const r = await Promise.race([push(S.id, d), new Promise((_, ng) => setTimeout(() => ng({ code: 'timeout' }), 15000))]);
      if (!r) { localStorage.removeItem(k); if (A === a && a.S === S) { a.C.alert('この図面は、ほかの人が外しました。'); closeSheet(true); } return; }
      const other = r.rev !== S.rev + 1; S.rev = r.rev; S.syn = r.a;
      if (other) { for (let i = 0; i < my.length; i++) if (S.cur[i] === my[i]) S.cur[i] = r.a[i]; if (A === a && a.S === S) { S.undo = []; recount(); S.paint.draw(S.cur); } }
      if (!S.dirty) { localStorage.removeItem(k); if (A === a && a.S === S) status('保存しました'); }
    } catch (e) {
      if (e && e.code === 'permission-denied') { localStorage.removeItem(k); if (A === a) a.C.alert('なぞれるのは、現場管理者とマスターだけです。'); }
      else if (A === a && a.S === S) { status('まだ送れていません（端末に残しています）'); if (e && !e.code && e.message) a.C.alert(e.message); else S.tm = setTimeout(save, 20000); }
    } finally { S.saving = false; if (S.again) { S.again = false; if (A === a && a.S === S) save(); } }
  }

  /* ---------- 図面を開く ---------- */
  const wait = (box, t) => { const w = box.querySelector('.sg-wait'); if (w) w.remove(); if (t) el('<div class="sg-wait">' + esc(t) + '</div>', box); };
  const top_ = (t, mid) => `<div class="sg-top"><button type="button" class="sg-btn" data-x="close">← <span>戻る</span></button><div class="t">${t}</div>${mid || ''}</div>`;
  async function openSheet(id, mode, pin) {
    const a = A, m = sheetOf(id); if (!m) return; if (A.S) closeSheet(true);
    const ov = el('<div class="sg sg-ov"></div>', document.body); document.body.style.overflow = 'hidden';
    const S = A.S = { id, mode, pin: pin || '', ov, tool: '', color: doneOf(m).id, size: 1, undo: [], n: [], tot: 0, rev: 0 };
    ov.innerHTML = top_('<span data-i18n-skip class="nm"></span>', '<span class="sg-save sg-sub"></span><div class="sg-seg"><button type="button" data-m="shin">進捗</button><button type="button" data-m="zesei">是正</button></div>') +
      '<div class="sg-main"><div class="sg-l"><div class="sg-tools"></div><div class="sg-hint"></div><div class="sg-view"></div></div><div class="sg-side"></div></div>';
    ov.addEventListener('click', sheetClick);
    const box = ov.querySelector('.sg-view'); tools(); S.view = mkView(box, m.mw, m.mh); el('<img alt="">', S.view.st);
    wait(box, '図面を読み込んでいます…'); side();
    try {
      const br = ref('shinchokuBody', id), b = await a.C.read(() => a.C.f.getDoc(br), () => a.C.f.getDocFromCache(br)); if (A !== a || a.S !== S) return;
      if (!b.exists()) throw new Error('図面の中身がありません。');
      load(b.data()); S.paint = mkPaint(S.view.st, m.mw, m.mh, () => S.lut); S.lut = lutOf(m.colors || DEF); S.paint.draw(S.cur);
      const old = localStorage.getItem(sKey(id));   // 送れていない塗りが端末にあれば重ねる
      if (old) try { const o = JSON.parse(old), d = dec(o.d, o.n); if (d.length === S.cur.length) { for (let i = 0; i < d.length; i++) if (d[i] !== KEEP) S.cur[i] = d[i]; S.paint.draw(S.cur); later(); } } catch (e) {}
      recount(); side(); showPins();
      S.un = a.C.f.onSnapshot(br, d => { if (A !== a || a.S !== S || !d.exists()) return; const x = d.data(); if (x.rev > S.rev && !S.saving && !S.dirty && !S.drawing) { load(x); S.undo = []; S.paint.draw(S.cur); recount(); side(); } }, () => {});
      const u = await photo(m.img); if (A !== a || a.S !== S) return;
      if (u) S.view.st.querySelector('img').src = u; wait(box, u ? '' : '図面の絵を読み込めませんでした。電波のある所で開き直してください。');
      if (pin) { const z = a.pins.find(p => p.id === pin); if (z) S.view.center(z.x * m.mw, z.y * m.mh); pinForm(z); }
    } catch (e) { if (A === a && a.S === S) wait(box, a.C.offline() ? '電波がないため開けません。電波のある所で一度開くと、次からは電波がなくても見られます。' : '開けませんでした：' + denied(e)); }
  }
  function load(b) { const S = A.S, m = sheetOf(S.id); S.syn = dec(b.d, m.mw * m.mh); S.cur = S.syn.slice(); S.rev = b.rev || 0; }
  function recount() { const S = A.S; S.n = count(S.cur); S.tot = total(S.n); }
  function closeSheet(now) {
    const S = A && A.S; if (!S) return; if (!now && S.cur) save(); clearTimeout(S.tm);
    if (S.un) S.un(); if (S.view && S.view.ro) S.view.ro.disconnect(); S.ov.remove(); A.S = null; document.body.style.overflow = ''; home();
  }
  function sheetChanged() { const S = A.S, m = sheetOf(S.id); if (!m) { if (!S.saving) closeSheet(true); return; } S.ov.querySelector('.nm').textContent = m.name; if (S.paint) { const l = lutOf(m.colors || DEF); if (l.some((v, i) => v !== S.lut[i])) { S.lut = l; S.paint.draw(S.cur); } showPins(); } side(); }

  const HINT = { '': '指1本（マウスは押したまま）で図面を動かし、指2本（マウスの輪）で大きくできます。', t: '灰色のダクトの上だけに色が付きます。図面を動かすときは指2本で。', r: '四角で囲んだ中の灰色に、まとめて色が付きます。', e: 'なぞった色を消して、灰色（まだ）に戻します。', p: '写真を撮った所を押し、そのまま撮った向きへ指を動かして離してください。', z: '直してほしい所を押し、そのまま見る向きへ指を動かして離してください。', ga: '灰色（ダクト）を筆で足します。', gr: '四角で囲んだ中を灰色（ダクト）にします。', gc: 'ダクトではない所の灰色を、筆で外します。' };
  function tools() {
    const S = A.S, m = sheetOf(S.id), g = A.C.mgr, B = (k, t) => `<button type="button" class="sg-btn${S.tool === k ? ' on' : ''}" data-tool="${k}">${t}</button>`;
    S.ov.querySelector('.nm').textContent = m.name; S.ov.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === S.mode));
    const t = S.ov.querySelector('.sg-tools'); t.style.display = g ? '' : 'none';
    const gray = /^g/.test(S.tool), size = '<select class="sg-btn" data-size aria-label="筆の太さ">' + [['.5', '筆 細い'], ['1', '筆 ふつう'], ['2', '筆 太い']].map(x => `<option value="${x[0]}"${+x[0] === S.size ? ' selected' : ''}>${x[1]}</option>`).join('') + '</select>';
    t.innerHTML = S.mode === 'zesei' ? B('', '見る') + B('z', '＋ 番号を置く') : gray ? B('ga', '灰色を足す') + B('gr', '囲んで足す') + B('gc', '灰色を外す') + size + '<button type="button" class="sg-btn" data-x="undo">1つ戻す</button><button type="button" class="sg-btn main" data-tool="">終わる</button>'
      : B('', '見る') + B('t', 'なぞる') + B('r', '囲んで塗る') + B('e', '消す') + size + '<button type="button" class="sg-btn" data-x="undo">1つ戻す</button>' + B('p', '＋ 写真の番号') + '<button type="button" class="sg-btn" data-tool="ga">灰色を直す</button>';
    const sz = t.querySelector('[data-size]'); if (sz) sz.onchange = () => { S.size = +sz.value; };
    S.ov.querySelector('.sg-hint').textContent = HINT[S.tool];
    if (S.view) setTool();
  }
  function setTool() {
    const S = A.S, v = S.view, k = S.tool, w = v.w; if (v.tool && v.tool.gone) v.tool.gone();
    if (!k || !S.cur) { v.setTool(null); return; }
    if (k === 'p' || k === 'z') { v.setTool(aim(v, (x, y, ang) => { const p = S.moving; S.moving = null; S.tool = ''; tools(); if (p) { p.x = x; p.y = y; p.ang = ang; pinForm(p, p.draft); } else pinForm({ t: k === 'p' ? 'P' : 'Z', sheet: S.id, x, y, ang, photos: [], after: [], state: '未', text: '', co: '', person: '', due: '' }); })); return; }
    const to = { t: () => S.color, r: () => S.color, e: () => 0, ga: () => 0, gr: () => 0, gc: () => NO }[k], gray = k === 'ga' || k === 'gr'; let val = 0, a = null, n = null;
    v.setTool(brush(v, {
      r: () => w * .014 * S.size, rect: () => k === 'r' || k === 'gr',
      begin() { S.drawing = true; val = to(); a = S.cur; n = S.n; S.undo.push(a.slice()); if (S.undo.length > 12) S.undo.shift(); },
      set(i) { const o = a[i]; if (o === val || (gray ? o !== NO : o === NO)) return; a[i] = val; n[o]--; n[val]++; },
      draw: (...q) => S.paint.draw(S.cur, ...q),
      end() { S.drawing = false; S.tot = total(S.n); side(); later(); },
      undo() { S.drawing = false; S.cur = S.undo.pop(); recount(); S.paint.draw(S.cur); }
    }));
  }
  /** 場所と向きを1回の動きで決める */
  function aim(v, done) {
    let s = null, e = null; const ang = p => Math.round(Math.atan2(p[1] - s[1], p[0] - s[0]) * 180 / Math.PI), far = p => Math.hypot(p[0] - s[0], p[1] - s[1]) * v.k > 14; let last = -90;
    return { down(p) { s = [Math.max(0, Math.min(v.w, p[0])), Math.max(0, Math.min(v.h, p[1]))]; last = -90; e = el('<div class="sg-pin on" style="--pc:#111827"><i></i><b></b></div>', v.st); e.style.left = s[0] + 'px'; e.style.top = s[1] + 'px'; e.firstChild.style.transform = 'rotate(-90deg)'; }, move(p) { if (s && far(p)) { last = ang(p); e.firstChild.style.transform = `rotate(${last}deg)`; } }, up() { if (!s) return; e.remove(); const q = s; s = null; done(q[0] / v.w, q[1] / v.h, last); }, cancel() { if (e) e.remove(); s = null; } };
  }
  const pinCol = p => p.t === 'P' ? '#1b62a8' : ZC[p.state];
  function showPins() {
    const S = A.S; S.view.st.querySelectorAll('button.sg-pin').forEach(e => e.remove());
    pinsOf(S.id, S.mode === 'shin' ? 'P' : 'Z').forEach(p => { const e = el(`<button type="button" class="sg-pin${p.id === S.pin ? ' on' : ''}" data-pin="${p.id}" style="--pc:${pinCol(p)};left:${p.x * 100}%;top:${p.y * 100}%"><i style="transform:rotate(${+p.ang || 0}deg)"></i><b data-i18n-skip>${p.t}${p.no}</b></button>`, S.view.st); e.title = p.text || ''; });
  }
  function side() {
    const S = A.S, m = sheetOf(S.id), g = A.C.mgr, e = S.ov.querySelector('.sg-side'), y = e.scrollTop; let h = '<button type="button" class="sg-btn sg-more" data-x="min" style="width:100%;min-height:34px;margin-bottom:8px">' + (e.classList.contains('min') ? '▲ 開く' : '▼ 小さくする') + '</button>';
    if (S.mode === 'shin') {
      const cs = colsOf(m), d = doneOf(m), n = i => S.cur ? S.n[i] : (m.pct || {})[i] || 0, t = S.cur ? S.tot : m.tot;
      let rest = t; cs.forEach(c => { rest -= n(c.id); });
      h += `<div class="sg-big">${per(n(d.id), t)}</div><div class="sg-sub">${skip(d.name)}　<span>灰色の面積に対する割合</span></div><h4>${g ? 'なぞる色' : '色'}</h4><div class="sg-cols">` +
        cs.map(c => `<div class="sg-cr"><button type="button" class="sg-col${g && S.color === c.id ? ' on' : ''}" data-c="${c.id}"><i style="background:${esc(c.c)}"></i><span data-i18n-skip>${esc(c.name)}</span><em>${per(n(c.id), t)}</em></button>${g ? `<button type="button" class="e" data-ce="${c.id}" aria-label="色と名前を直す">✎</button>` : ''}</div>`).join('') +
        `<div class="sg-col" style="border-color:transparent"><i style="background:#9aa2ab"></i><span>まだ</span><em>${per(rest, t)}</em></div></div>` + (g ? '<button type="button" class="sg-btn" style="width:100%" data-x="cadd">＋ 色を追加</button>' : '');
      const ps = pinsOf(S.id, 'P'); h += `<h4><span>写真の番号</span> ${ps.length}</h4>` + (ps.length ? '<div class="sg-list">' + ps.map(p => `<button type="button" class="sg-z${p.id === S.pin ? ' on' : ''}" data-z="${p.id}"><b class="no" data-i18n-skip>P${p.no}</b><span class="t" data-i18n-skip>${esc(p.text || '')}</span><span class="sg-sub" style="grid-column:auto">${md(p.at)}</span></button>`).join('') + '</div>' : '<div class="sg-sub">まだありません</div>');
      if (g) h += '<h4>図面</h4><div class="sg-row" style="margin:0"><button type="button" class="sg-btn" data-x="name">名前を変える</button><button type="button" class="sg-btn ng" data-x="del">図面を外す</button></div>';
    } else {
      const zs = pinsOf(S.id, 'Z'); h += `<h4><span>是正</span> ${zs.length}<span>件</span>（<span>残り</span> ${zs.filter(z => z.state !== '確認済み').length}）</h4>` + (zs.length ? '<div class="sg-list">' + zs.map(z => zRow(z, false, z.id === S.pin)).join('') + '</div>' : `<div class="sg-sub">${g ? '上の「＋ 番号を置く」から書きます。' : 'まだありません'}</div>`);
    }
    e.innerHTML = h; e.scrollTop = y;
  }
  async function sheetClick(e) {
    const b = e.target.closest('button'); if (!b || !A || !A.S) return; const S = A.S, d = b.dataset, C = A.C, m = sheetOf(S.id);
    if (d.x === 'close') closeSheet(); else if (d.m) { S.mode = d.m; S.tool = ''; S.pin = ''; tools(); showPins(); side(); }
    else if ('tool' in d) { S.tool = d.tool; S.moving = null; tools(); }
    else if (d.x === 'undo') { if (S.undo.length) { S.cur = S.undo.pop(); recount(); S.paint.draw(S.cur); side(); later(); } }
    else if (d.x === 'min') { S.ov.querySelector('.sg-side').classList.toggle('min'); side(); }
    else if (d.pin || d.z) { const p = A.pins.find(x => x.id === (d.pin || d.z)); if (!p) return; S.pin = p.id; showPins(); side(); if (d.z) S.view.center(p.x * S.view.w, p.y * S.view.h); pinForm(p); }
    else if (d.c && C.mgr) { S.color = +d.c; if (S.tool !== 'r') S.tool = 't'; tools(); side(); } else if (d.ce) colorForm(+d.ce); else if (d.x === 'cadd') colorForm(0);
    else if (d.x === 'name') { const n = await C.prompt('図面の名前', m.name); if (n && n.trim()) C.fire(C.f.updateDoc(ref('shinchoku', m.id), { name: n.trim().slice(0, 60) }), '図面の名前'); }
    else if (d.x === 'del') { const k = pinsOf(m.id).length; if (await C.confirm('「' + m.name + '」を進捗・是正から外します。' + (k ? '\n写真の番号と是正 ' + k + '件も見えなくなります。' : '') + '\n資料タブの図面（PDF）は残ります。', '外す')) { localStorage.removeItem(sKey(m.id)); C.fire(C.f.updateDoc(ref('shinchoku', m.id), { deleted: true, deletedAt: Date.now(), ...who() }), '図面を外す'); closeSheet(true); } }
  }
  function form(html) { const f = el('<div class="sg sg-fb"><div class="sg-f" role="dialog" aria-modal="true">' + html + '</div></div>', document.body); return f; }
  function colorForm(id) {
    const S = A.S, C = A.C, m = sheetOf(S.id), cs = m.colors || DEF, c = cs.find(x => x.id === id), used = colsOf(m).map(x => x.c); let pick = c ? c.c : MORE.find(x => !used.includes(x)) || MORE[0];
    if (!c && colsOf(m).length >= 12) { C.alert('色は12個までです。'); return; }
    const f = form(`<h3>${c ? '色と名前を直す' : '色を追加'}</h3><label class="k">名前</label><input type="text" class="n" maxlength="20" value="${esc(c ? c.name : '')}"><label class="k">色</label><div class="sg-sw">${[...new Set(DEF.map(x => x.c).concat(MORE))].map(x => `<button type="button" data-w="${x}" style="background:${x}" class="${x === pick ? 'on' : ''}"></button>`).join('')}</div><label style="display:flex;gap:10px;align-items:center;margin-top:16px;font-weight:700"><input type="checkbox" class="d" style="width:22px;height:22px"${c && doneOf(m).id === id ? ' checked' : ''}><span>この色の割合を、図面の進み具合として出す</span></label><div class="sg-foot">${c && colsOf(m).length > 1 ? '<button type="button" class="sg-btn ng" data-x="rm">この色をなくす</button>' : ''}<span class="sp"></span><button type="button" class="sg-btn" data-x="no">やめる</button><button type="button" class="sg-btn main" data-x="ok">決定</button></div>`);
    f.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return; if (b.dataset.w) { pick = b.dataset.w; f.querySelectorAll('[data-w]').forEach(x => x.classList.toggle('on', x === b)); return; }
      const x = b.dataset.x; if (x === 'no') { f.remove(); return; }
      const name = f.querySelector('.n').value.trim(); if (x === 'ok' && !name) { C.alert('名前を入れてください。'); return; }
      if (x === 'rm' && S.n[id] && !await C.confirm('「' + c.name + '」でなぞった所は、灰色（まだ）に戻ります。', 'なくす')) return;
      const done = f.querySelector('.d').checked;
      try {
        let nid = id;
        await C.f.runTransaction(C.db, async t => { const r = ref('shinchoku', m.id), q = (await t.get(r)).data(), l = (q.colors || DEF).map(y => ({ ...y })); nid = id || Math.max(...l.map(y => y.id)) + 1; if (x === 'rm') { const o = l.find(y => y.id === id); if (o) o.del = true; } else { const o = l.find(y => y.id === nid); if (o) { o.name = name; o.c = pick; } else l.push({ id: nid, name, c: pick }); } const live = l.filter(y => !y.del); t.update(r, { colors: l, done: x === 'ok' && done ? nid : (live.some(y => y.id === q.done) ? q.done : live[live.length - 1].id) }); });
        f.remove(); if (!A || A.S !== S) return;
        if (x === 'rm') { S.undo.push(S.cur.slice()); for (let i = 0; i < S.cur.length; i++) if (S.cur[i] === id) S.cur[i] = 0; recount(); S.paint.draw(S.cur); if (S.color === id) S.color = doneOf(sheetOf(S.id)).id; later(); } else S.color = nid;
        side();
      } catch (er) { C.alert(C.offline() ? '色を変えるのは、電波のある所で行ってください。' : denied(er)); }
    };
  }

  /* ---------- 番号の中身（写真・是正） ---------- */
  async function shrink(file) {
    file = await A.C.heic(file); const u = URL.createObjectURL(file);
    try { const im = await new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ng(new Error('この写真は読み込めません：' + (file.name || ''))); i.src = u; }), s = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .8); } finally { URL.revokeObjectURL(u); }
  }
  /** 写真の欄。list は 置き場の文字 か { u: まだ送っていない写真 } */
  function photoBox(box, list, can, canRm) {
    const draw = () => {
      box.innerHTML = '<div class="sg-ph">' + list.map((p, i) => `<div data-i="${i}">${can && canRm(p) ? '<button type="button" aria-label="外す">✕</button>' : ''}</div>`).join('') + '</div>' + (can && list.length < 8 ? '<div class="sg-row" style="margin:0"><button type="button" class="sg-btn" data-a="f">📷 写真を入れる</button><button type="button" class="sg-btn" data-a="t">写真タブから</button><input type="file" accept="image/*,.heic,.heif" multiple hidden></div>' : list.length ? '' : '<div class="sg-sub">写真はありません</div>');
      list.forEach(async (p, i) => { const u = typeof p === 'string' ? await photo(p) : p.u, d = box.querySelector(`[data-i="${i}"]`); if (!d || list[i] !== p) return; if (u) { const im = el('<img alt="">'); im.src = u; im.onclick = () => { const l = el('<div class="sg-lb"><img alt=""></div>', document.body); l.firstChild.src = u; l.onclick = () => l.remove(); }; d.prepend(im); } else d.prepend(el('<span class="sg-sub" style="position:absolute;inset:auto 4px 4px;color:#fff">まだ読み込めません</span>')); });
      const inp = box.querySelector('input'); if (!inp) return;
      const take = async fs => { for (const x of fs) { if (list.length >= 8) break; try { list.push({ u: await shrink(x) }); } catch (e) { A.C.alert(e.message); } } draw(); };
      inp.onchange = () => take([...inp.files]);
    };
    box.onclick = async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a === 'f') box.querySelector('input').click(); else if (b.dataset.a === 't') { await lib('picker.js'); const r = await G.PPick.open({ host: A.C.host, kind: 'photo', over: true }); if (r) { try { list.push({ u: await shrink(await (await fetch(r.dataUrl)).blob()) }); } catch (x) { A.C.alert(x.message); } draw(); } } else { list.splice(+b.parentElement.dataset.i, 1); draw(); } };
    draw();
  }
  function pinForm(p, draft) {
    const S = A.S, C = A.C, g = C.mgr, Z = p.t === 'Z', isNew = !p.id, d = draft || { photos: (p.photos || []).slice(), after: (p.after || []).slice(), text: p.text || '', co: p.co || '', person: p.person || '', due: p.due || '' };
    const cos = Z ? [...new Map(A.pins.map(x => x.co).concat(C.companies()).filter(Boolean).map(c => [c.replace(/株式会社|有限会社|（株）|\(株\)|㈱|[\s\u3000]/g, ''), c]).reverse()).values()].reverse() : [], canFix = Z && !isNew && p.state !== '確認済み', ro = g ? '' : ' disabled';
    const line = (k, v) => v ? `<div><b>${k}</b>　${skip(v)}</div>` : '';
    const f = form(`<h3>${isNew ? (Z ? '是正を書く' : '写真の番号') : `<span data-i18n-skip>${p.t}${p.no}</span>`}${Z && !isNew ? `<span class="sg-st" style="background:${ZC[p.state]}">${p.state}</span>` : ''}<span class="sp"></span><button type="button" class="sg-btn" data-x="no">閉じる</button></h3>` +
      (Z ? (g ? `<label class="k">直してほしい内容</label><textarea class="text" maxlength="500">${esc(d.text)}</textarea><label class="k">直す前の写真</label><div class="ph1"></div><label class="k">業者</label>${cos.length ? '<div class="sg-row" style="margin:0 0 8px">' + cos.map(c => `<button type="button" class="sg-chip" data-co="${esc(c)}" data-i18n-skip>${esc(c)}</button>`).join('') + '</div>' : ''}<input type="text" class="co" maxlength="40" placeholder="会社名" value="${esc(d.co)}"><div class="sg-two"><div><label class="k">担当の人</label><input type="text" class="person" maxlength="30" value="${esc(d.person)}"></div><div><label class="k">期限</label><input type="date" class="due" value="${esc(d.due)}"></div></div>`
        : `<div style="font-size:17px;font-weight:700;white-space:pre-wrap" data-i18n-skip>${esc(p.text)}</div><div style="margin-top:8px">${line('業者', p.co)}${line('担当の人', p.person)}${line('期限', due(p.due))}</div><label class="k">直す前の写真</label><div class="ph1"></div>`) + (isNew ? '' : '<label class="k">直した後の写真</label><div class="ph2"></div>')
        : '<label class="k">写真</label><div class="ph1"></div><label class="k">メモ</label>' + (g ? `<textarea class="text" maxlength="500">${esc(d.text)}</textarea>` : `<div style="white-space:pre-wrap" data-i18n-skip>${esc(p.text || '')}</div>`)) +
      (isNew ? '' : `<div class="sg-sub" style="margin-top:12px"><div><span>書いた人</span>　${skip(p.byName)}　${md(p.at)}</div>${p.fixedAt ? `<div><span>直した人</span>　${skip(p.fixedByName)}　${md(p.fixedAt)}</div>` : ''}${p.okAt ? `<div><span>確認した人</span>　${skip(p.okByName)}　${md(p.okAt)}</div>` : ''}</div>`) +
      `<div class="sg-foot">${g && !isNew ? '<button type="button" class="sg-btn ng" data-x="del">消す</button>' : ''}${g && S ? '<button type="button" class="sg-btn" data-x="move">場所を直す</button>' : ''}<span class="sp"></span>${canFix && p.state === '未' ? '<button type="button" class="sg-btn ok" data-x="fix">「直した」にする</button>' : ''}${canFix && !g && p.state === '直した' ? '<button type="button" class="sg-btn main" data-x="fix">写真を足す</button>' : ''}${g && canFix && p.state === '直した' ? '<button type="button" class="sg-btn" data-x="back">「未」に戻す</button><button type="button" class="sg-btn ok" data-x="okz">「確認済み」にする</button>' : ''}${g && Z && p.state === '確認済み' ? '<button type="button" class="sg-btn" data-x="unok">「直した」に戻す</button>' : ''}${g ? '<button type="button" class="sg-btn main" data-x="save">保存</button>' : ''}</div>`);
    const q = s => f.querySelector(s), first = JSON.stringify(d);
    photoBox(q('.ph1'), d.photos, g, () => true); if (q('.ph2')) photoBox(q('.ph2'), d.after, g || canFix, x => g || typeof x !== 'string');
    const read = () => { ['text', 'co', 'person', 'due'].forEach(k => { if (q('.' + k)) d[k] = q('.' + k).value.trim(); }); return d; };
    const mark = () => f.querySelectorAll('[data-co]').forEach(b => b.classList.toggle('on', q('.co') && b.dataset.co === q('.co').value.trim())); mark(); if (q('.co')) q('.co').oninput = mark;
    const ups = async l => { const o = []; for (const x of l) o.push(typeof x === 'string' ? x : await upload(x.u)); return o; };
    let busy = false;
    f.onclick = async e => {
      const b = e.target.closest('button'); if (!b || busy) return; if (b.dataset.co) { q('.co').value = b.dataset.co; mark(); return; }
      const x = b.dataset.x; if (!x) return; read();
      if (x === 'no') { if (first !== JSON.stringify(d) && !await C.confirm('まだ保存していません。閉じますか？', '保存しないで閉じる')) return; f.remove(); return; }
      if (x === 'move') { S.moving = Object.assign({}, p, { draft: d }); S.tool = Z ? 'z' : 'p'; f.remove(); tools(); return; }
      if (x === 'del') { if (!await C.confirm(p.t + p.no + ' を消します。よろしいですか？', '消す')) return; C.fire(C.f.updateDoc(ref('shinPins', p.id), { deleted: true, deletedAt: Date.now() }), p.t + p.no + ' を消す'); f.remove(); return; }
      if (g && Z && !d.text) { C.alert('直してほしい内容を入れてください。'); return; }
      if (g && !Z && !d.photos.length) { C.alert('写真を入れてください。'); return; }
      if (x === 'fix' && !g && !d.after.some(y => typeof y !== 'string') && !(p.state === '未' && d.after.length)) { C.alert('直した後の写真を入れてください。'); return; }
      if (isNew && C.offline()) { C.alert('番号を付けるので、電波のある所で「保存」を押してください。入力した内容は、この画面に残っています。'); return; }
      busy = true; b.disabled = true;
      try {
        const now = Date.now(), me = who(), after = await ups(d.after), fixed = { state: '直した', fixedBy: me.by, fixedByName: me.byName, fixedAt: now };
        if (!g) { C.fire(C.f.updateDoc(ref('shinPins', p.id), { after, ...fixed }), 'Z' + p.no + ' の直し'); f.remove(); return; }
        const o = { photos: await ups(d.photos), text: d.text, x: p.x, y: p.y, ang: p.ang }; if (Z) Object.assign(o, { after, co: d.co, person: d.person, due: d.due });
        if (isNew) {
          const r = ref('shinPins'), sr = ref('shinchoku', p.sheet), k = Z ? 'zN' : 'pN'; let no = 0;
          await C.f.runTransaction(C.db, async t => { const s = await t.get(sr); if (!s.exists() || s.data().deleted) throw new Error('この図面は、ほかの人が外しました。'); no = (s.data()[k] || 0) + 1; t.update(sr, { [k]: no }); t.set(r, { t: p.t, sheet: p.sheet, no, ...o, ...(Z ? { state: '未' } : {}), ...me, at: now, deleted: false }); });
          if (S && A && A.S === S) S.pin = r.id;
        } else {
          if (x === 'fix') Object.assign(o, fixed); if (x === 'back') o.state = '未'; if (x === 'unok') o.state = '直した';
          if (x === 'okz') Object.assign(o, { state: '確認済み', okBy: me.by, okByName: me.byName, okAt: now });
          C.fire(C.f.updateDoc(ref('shinPins', p.id), { ...o, updated: now }), p.t + p.no + ' の保存');
        }
        f.remove(); if (S && A && A.S === S) { showPins(); side(); }
      } catch (er) { busy = false; b.disabled = false; C.alert(denied(er)); }
    };
  }

  /* ---------- 図面を登録する ---------- */
  async function wizard() {
    const a = A, C = A.C; if (C.offline()) { C.alert('図面の登録は、電波のある所で行ってください。'); return; }
    let ov = null, pdf = null, v = null;
    const quit = () => { if (v && v.ro) v.ro.disconnect(); if (ov) ov.remove(); if (pdf) pdf.destroy(); document.body.style.overflow = ''; };
    try {
      await lib('picker.js'); const r = await G.PPick.open({ host: C.host, kind: 'doc', over: true, title: '図面（PDF）を選ぶ' }); if (!r || A !== a) return;
      ov = el('<div class="sg sg-ov">' + top_('図面を登録') + '<div class="sg-main"><div class="sg-l"><div class="sg-view"><div class="sg-wait">図面を読み込んでいます…</div></div></div></div></div>', document.body); document.body.style.overflow = 'hidden';
      ov.addEventListener('click', async e => { if (e.target.closest('[data-x=close]') && await C.confirm('図面の登録をやめますか？', '登録をやめる')) quit(); });
      const L = await C.pdfjs(), bin = atob(r.dataUrl.split(',')[1]), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      pdf = await L.getDocument({ data: u8, ...C.pdfOpts }).promise;
      const main = ov.querySelector('.sg-main'), page = await pdf.getPage(pdf.numPages > 1 ? await pickPage(main, pdf) : 1);
      const crop = await pickCrop(main, page, x => { if (v && v.ro) v.ro.disconnect(); v = x; });
      await grayStep(main, page, crop, r, x => { if (v && v.ro) v.ro.disconnect(); v = x; }); quit();
    } catch (e) { quit(); if (e !== 'quit') C.alert('図面を登録できませんでした：' + denied(e)); }
  }
  const pickPage = (main, pdf) => new Promise(ok => {
    main.innerHTML = '<div class="sg-l"><div class="sg-hint">使うページを押してください。</div><div class="sg-pg"></div></div>'; const g = main.querySelector('.sg-pg');
    (async () => { for (let i = 1; i <= Math.min(80, pdf.numPages); i++) { if (!document.contains(g)) return; const b = el(`<button type="button"><canvas></canvas><b>${i}</b></button>`, g); b.onclick = () => ok(i); const p = await pdf.getPage(i), w = p.getViewport({ scale: 1 }).width, vp = p.getViewport({ scale: 320 / w }), c = b.firstChild; c.width = vp.width; c.height = vp.height; try { await p.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; } catch (e) {} } })();
  });
  /** 範囲：図面の点の割合 [左, 上, 右, 下] */
  const pickCrop = (main, page, keep) => new Promise((ok, ng) => (async () => {
    main.innerHTML = '<div class="sg-l"><div class="sg-tools"><button type="button" class="sg-btn on" data-k="r">範囲を囲む</button><button type="button" class="sg-btn" data-k="">図面を動かす</button><button type="button" class="sg-btn" data-k="all">全体に戻す</button><span style="flex:1 0 8px"></span><button type="button" class="sg-btn main" data-k="ok">次へ</button></div><div class="sg-hint">使う所を四角で囲んでください。表題や余白を外すと、きれいに塗れます。囲まなければ図面全体です。</div><div class="sg-view"></div></div>';
    const box = main.querySelector('.sg-view'), b = page.getViewport({ scale: 1 }), s = 2000 / Math.max(b.width, b.height), w = Math.round(b.width * s), h = Math.round(b.height * s), v = mkView(box, w, h); keep(v); wait(box, '図面を読み込んでいます…');
    const { c } = await render(page, s, 0, 0, w, h); v.st.appendChild(c); wait(box, ''); let R = null, st = null, e = null;
    const show = () => { if (e) e.remove(); e = null; if (R) { e = el('<div class="sg-boxr"></div>', v.st); e.style.cssText = `left:${R[0]}px;top:${R[1]}px;width:${R[2] - R[0]}px;height:${R[3] - R[1]}px`; } };
    const cl = (n, m) => Math.max(0, Math.min(m, n)), tool = { down(p) { st = p; }, move(p) { if (st) { R = [cl(Math.min(st[0], p[0]), w), cl(Math.min(st[1], p[1]), h), cl(Math.max(st[0], p[0]), w), cl(Math.max(st[1], p[1]), h)]; show(); } }, up() { st = null; if (R && (R[2] - R[0] < w * .03 || R[3] - R[1] < h * .03)) { R = null; show(); } }, cancel() { st = null; R = null; show(); } };
    v.setTool(tool);
    main.querySelector('.sg-tools').onclick = x => { const t = x.target.closest('button'); if (!t) return; const k = t.dataset.k; if (k === 'ok') { const q = R || [0, 0, w, h]; ok([q[0] / w, q[1] / h, q[2] / w, q[3] / h]); return; } if (k === 'all') { R = null; show(); return; } v.setTool(k ? tool : null); main.querySelectorAll('[data-k=r],[data-k=""]').forEach(y => y.classList.toggle('on', y === t)); };
  })().catch(ng));
  /** 灰色を作る：線の色 → 自動 → 押して足す・外す → 登録 */
  const grayStep = (main, page, cr, file, keep) => new Promise((ok, ng) => (async () => {
    const C = A.C, b = page.getViewport({ scale: 1 }), cw = (cr[2] - cr[0]) * b.width, ch = (cr[3] - cr[1]) * b.height, s = HI / Math.max(cw, ch), w = Math.round(cw * s / 2) * 2, h = Math.round(ch * s / 2) * 2, X = Math.round(cr[0] * b.width * s), Y = Math.round(cr[1] * b.height * s), mw = w / 2, mh = h / 2;
    main.innerHTML = '<div class="sg-l"><div class="sg-tools"></div><div class="sg-hint"></div><div class="sg-view"></div></div><div class="sg-side"></div>';
    const box = main.querySelector('.sg-view'), v = mkView(box, mw, mh), sd = main.querySelector('.sg-side'), tl = main.querySelector('.sg-tools'); keep(v); wait(box, '図面を読み込んでいます…');
    const seen = new Set(), base = await render(page, s, X, Y, w, h, null, seen); v.st.appendChild(base.c);
    const D = base.x.getImageData(0, 0, w, h).data;
    // 図面にある線の色を、見えている点の多い順に
    const cand = [...seen].filter(c => /^#[0-9a-f]{6}$/.test(c)).map(c => ({ c, q: rgb(c), n: 0 })).filter(c => c.q[0] + c.q[1] + c.q[2] < 700);
    for (let i = 0; i < w * h; i += 3) { const r = D[i * 4], g = D[i * 4 + 1], u = D[i * 4 + 2]; if (r + g + u > 690) continue; let m = null, best = 60; for (const c of cand) { const t = Math.abs(c.q[0] - r) + Math.abs(c.q[1] - g) + Math.abs(c.q[2] - u); if (t < best) { best = t; m = c; } } if (m) m.n++; }
    const cols = cand.filter(c => c.n > 40).sort((x, y) => y.n - x.n).slice(0, 14).map(c => c.c); cols.push('*');   // *：濃い線ぜんぶ（黒1色・スキャンの図面のため）
    const sel = new Set(), lines = {}; let RG = null, M = null, mwid = 90, over = new Map(), man = new Uint8Array(mw * mh), cur = new Uint8Array(mw * mh).fill(NO), undo = [], tool = 'c', busy = false, name = String(file.name || '').replace(/\.pdf$/i, '').slice(0, 60);
    const L = lutOf([]), paint = mkPaint(v.st, mw, mh, () => L); L[0] = px32(70, 90, 115, 135);
    const auto = id => over.has(id) ? over.get(id) : !sel.has('*') && RG.area[id] < w * h * .04 && !RG.edge[id] && RG.th[id] < mwid && RG.area[id] > 24;
    function build() {
      const on = new Uint8Array(w * h);
      if (RG) { const A1 = RG.th.map((_, i) => i ? auto(i) : false); for (let i = 0; i < w * h; i++) if (A1[RG.L[i]]) on[i] = 1; const k = 5; for (let y = k; y < h - k; y++) for (let i = y * w + k, e = y * w + w - k; i < e; i++) if (M[i]) { let q = 0; for (let d = 1; d <= k && !q; d++) if (on[i - d] === 1 || on[i + d] === 1 || on[i - d * w] === 1 || on[i + d * w] === 1) q = 1; if (q) on[i] = 2; } }
      for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) { const j = y * mw + x, i = 2 * y * w + 2 * x, n = !!on[i] + !!on[i + 1] + !!on[i + w] + !!on[i + w + 1]; cur[j] = man[j] === 1 ? 0 : man[j] === 2 ? NO : n > 1 ? 0 : NO; }
      paint.draw(cur);
    }
    async function lineOf(c) {
      if (lines[c]) return lines[c]; const m = new Uint8Array(w * h);
      if (c === '*') { for (let i = 0; i < w * h; i++) if (D[i * 4] + D[i * 4 + 1] + D[i * 4 + 2] < 480) m[i] = 1; } else { const d = (await render(page, s, X, Y, w, h, c)).x.getImageData(0, 0, w, h).data; for (let i = 0; i < w * h; i++) if (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2] < 700) m[i] = 1; }
      return lines[c] = m;
    }
    async function remake() {
      if (busy) return; busy = true; wait(box, '塗っています…'); await new Promise(r => setTimeout(r, 30)); over = new Map(); undo = [];
      try { if (sel.size) { let m = new Uint8Array(w * h); for (const c of sel) { const l = await lineOf(c); for (let i = 0; i < l.length; i++) if (l[i]) m[i] = 1; } M = fat(m, w, h, 2); RG = regions(M, w, h); } else RG = null; build(); } finally { busy = false; wait(box, ''); }
      ui();
    }
    const snap = () => { undo.push({ over: new Map(over), man: man.slice() }); if (undo.length > 12) undo.shift(); }, back = () => { const u = undo.pop(); if (u) { over = u.over; man = u.man; build(); } };
    const HT = { c: 'ダクトの線の色を選ぶか、図面のダクトの線を押してください。その色の線で囲まれた所が灰色になります。線が黒1色の図面は「濃い線ぜんぶ」を選び、ダクトを1つずつ押します。', f: '線で囲まれた所を押すと灰色になり、もう一度押すと外れます。', a: '灰色を筆で足します。', r: '四角で囲んだ中を灰色にします。', x: '灰色を筆で外します。', '': '指1本（マウスは押したまま）で図面を動かします。' };
    const near = (p, f) => { const cx = Math.round(p[0] * 2), cy = Math.round(p[1] * 2); let best = null, bd = 1e9; for (let y = -12; y <= 12; y++) for (let x = -12; x <= 12; x++) { const X1 = cx + x, Y1 = cy + y; if (X1 < 0 || Y1 < 0 || X1 >= w || Y1 >= h) continue; const r = f(Y1 * w + X1, x * x + y * y); if (r && r[0] < bd) { bd = r[0]; best = r[1]; } } return best; };
    const tap = f => { let d = null; return { down(p) { d = p; }, move() {}, up(p) { if (d && Math.hypot(p[0] - d[0], p[1] - d[1]) * v.k < 12) f(p); d = null; }, cancel() { d = null; } }; };
    const T = {
      '': () => null,
      c: () => tap(p => { const c = near(p, (i, d) => { const r = D[i * 4], g = D[i * 4 + 1], u = D[i * 4 + 2]; if (r + g + u > 690) return null; let m = null, t0 = 70; for (const x of cols) { if (x === '*') continue; const q = rgb(x), t = Math.abs(q[0] - r) + Math.abs(q[1] - g) + Math.abs(q[2] - u); if (t < t0) { t0 = t; m = x; } } return m ? [t0 * 4 + d, m] : null; }); if (c && !busy) { sel.has(c) ? sel.delete(c) : sel.add(c); remake(); } }),
      f: () => tap(p => { if (!RG) { C.alert('先に、ダクトの線の色を選んでください。'); return; } const id = near(p, (i, d) => RG.L[i] ? [d, RG.L[i]] : null); if (!id) return; if (RG.area[id] > w * h * .12 && !auto(id)) { C.alert('ここは広すぎるので、まとめて塗れません。「筆で足す」か「囲んで足す」を使ってください。'); return; } snap(); over.set(id, !auto(id)); for (let i = 0; i < w * h; i++) if (RG.L[i] === id) man[((i / w | 0) >> 1) * mw + ((i % w) >> 1)] = 0; build(); })
    };
    const pen = (val, rect) => brush(v, { r: () => mw * .012, rect: () => rect, begin: snap, set(i) { man[i] = val; cur[i] = val === 1 ? 0 : NO; }, draw: (...q) => paint.draw(cur, ...q), end() {}, undo: back });
    T.a = () => pen(1, false); T.r = () => pen(1, true); T.x = () => pen(2, false);
    function ui() {
      const Bt = (k, t) => `<button type="button" class="sg-btn${tool === k ? ' on' : ''}" data-k="${k}">${t}</button>`;
      tl.innerHTML = Bt('c', '線の色を選ぶ') + Bt('f', '押して足す・外す') + Bt('a', '筆で足す') + Bt('r', '囲んで足す') + Bt('x', '筆で外す') + Bt('', '図面を動かす') + '<button type="button" class="sg-btn" data-k="undo">1つ戻す</button>'; main.querySelector('.sg-hint').textContent = HT[tool];
      const keepName = sd.querySelector('.n'); if (keepName) name = keepName.value;
      sd.innerHTML = '<h4>ダクトの線の色</h4><div class="sg-row" style="margin:0">' + cols.map(c => `<button type="button" class="sg-chip${sel.has(c) ? ' on' : ''}" data-c="${c}"><span class="sg-lc">${c === '*' ? '<span>濃い線ぜんぶ</span>' : `<i style="background:${c};box-shadow:0 0 0 2px #fff"></i>`}</span></button>`).join('') + `</div><h4>どの太さのダクトまで塗るか</h4><div style="display:flex;align-items:center;gap:8px"><span class="sg-sub">細い</span><input type="range" min="10" max="300" value="${mwid}" style="flex:1;height:36px"><span class="sg-sub">太い</span></div><h4>図面の名前</h4><input type="text" class="n" maxlength="60" value="${esc(name)}" style="width:100%;min-height:44px;padding:8px 10px;border:1px solid var(--l);border-radius:9px;background:var(--c);color:inherit;font:16px inherit"><button type="button" class="sg-btn main" data-x="reg" style="width:100%;margin-top:12px;min-height:50px;flex:none">この図面を登録</button><div class="sg-sub" style="margin-top:8px">是正だけに使う図面は、灰色を塗らずに登録できます。灰色は登録した後でも筆で直せます。</div>`;
      sd.querySelector('input[type=range]').onchange = e => { mwid = +e.target.value; build(); };
      if (v.tool && v.tool.gone) v.tool.gone(); v.setTool(T[tool]());
    }
    tl.onclick = e => { const x = e.target.closest('button'); if (!x || busy) return; if (x.dataset.k === 'undo') back(); else { tool = x.dataset.k; ui(); } };
    sd.onclick = async e => {
      const x = e.target.closest('button'); if (!x || busy) return;
      if (x.dataset.c) { const c = x.dataset.c; sel.has(c) ? sel.delete(c) : sel.add(c); if (c === '*' && sel.has(c)) tool = 'f'; remake(); return; }
      name = sd.querySelector('.n').value.trim(); if (!name) { C.alert('図面の名前を入れてください。'); return; }
      const n = count(cur), t = total(n); if (!t && !await C.confirm('灰色がありません。このまま登録すると、進捗の割合は出ません（是正には使えます）。', 'このまま登録')) return;
      busy = true; x.disabled = true; wait(box, '登録しています…');
      try {
        const d = enc(cur); if (d.length > 950000) throw new Error('塗りが細かすぎて登録できません。範囲をせまくして、図面を分けてください。');
        const th = document.createElement('canvas'), q = 480 / Math.max(w, h); th.width = Math.round(w * q); th.height = Math.round(h * q); const tx = th.getContext('2d'); tx.imageSmoothingQuality = 'high'; tx.fillStyle = '#fff'; tx.fillRect(0, 0, th.width, th.height); tx.drawImage(base.c, 0, 0, th.width, th.height);
        const img = await upload(base.c.toDataURL('image/jpeg', .85)), r = ref('shinchoku'), now = Date.now();
        await C.f.runTransaction(C.db, async tr => { tr.set(r, { name, fileId: file.id || '', fileName: file.name || '', page: page.pageNumber || 1, img, thumb: th.toDataURL('image/jpeg', .7), mw, mh, colors: DEF, done: 4, pct: pctOf(n), tot: t, pN: 0, zN: 0, ...who(), at: now, deleted: false }); tr.set(ref('shinchokuBody', r.id), { d, rev: 1 }); });
        ok();
      } catch (er) { busy = false; x.disabled = false; wait(box, ''); C.alert('登録できませんでした：' + denied(er)); }
    };
    wait(box, ''); ui();
  })().catch(ng));

  /* ---------- 業者別の是正の一覧PDF（A4縦に4件ずつ、うしろに番号の入った図面） ---------- */
  const F = (x, px, bold) => { x.font = (bold ? '700 ' : '400 ') + px + 'px "Yu Gothic UI","Hiragino Sans","Noto Sans CJK JP",Meiryo,sans-serif'; };
  function wrap(x, t, w, max) { const o = []; for (const p of String(t).split('\n')) { let s = ''; for (const c of p) { if (x.measureText(s + c).width > w) { o.push(s); s = ''; } s += c; } o.push(s); } if (o.length > max) { let l = o[max - 1]; while (l && x.measureText(l + '…').width > w) l = l.slice(0, -1); return o.slice(0, max - 1).concat(l + '…'); } return o; }
  const img = u => new Promise(ok => { if (!u) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; });
  const cont = (x, i, X, Y, W, H) => { const k = Math.min(W / i.naturalWidth, H / i.naturalHeight), w = i.naturalWidth * k, h = i.naturalHeight * k; x.drawImage(i, X + (W - w) / 2, Y + (H - h) / 2, w, h); return [X + (W - w) / 2, Y + (H - h) / 2, w, h]; };
  function paper(W, H) { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#111'; x.textBaseline = 'alphabetic'; return { c, x, W, H }; }
  async function zPages(co, list) {
    const a = A, W = 1654, H = 2339, m = 100, out = [], today = new Date(), left = list.filter(z => z.state !== '確認済み').length; let miss = 0;
    const ids = [...new Set(list.map(z => z.sheet))].map(sheetOf).filter(s => s && !s.noMap), PG = Math.ceil(list.length / 4), all = PG + ids.length;
    const foot = p => { F(p.x, 24); p.x.fillStyle = '#333'; p.x.textAlign = 'center'; p.x.fillText((out.length + 1) + ' / ' + all, p.W / 2, p.H - 46); p.x.textAlign = 'left'; out.push(p.c); };
    for (let g = 0; g < PG; g++) {
      const p = paper(W, H), x = p.x; F(x, 52, 1); x.fillText('是正一覧', m, 140); F(x, 26); x.textAlign = 'right'; x.fillText(today.getFullYear() + '年' + (today.getMonth() + 1) + '月' + today.getDate() + '日', W - m, 140); x.textAlign = 'left';
      F(x, 30, 1); x.fillText(wrap(x, a.C.s.siteName || '', W - 2 * m, 1)[0], m, 200); x.fillText((co || '業者なし') + '　　' + list.length + '件（残り ' + left + '件）', m, 246); x.fillRect(m, 268, W - 2 * m, 4);
      for (let i = 0; i < 4; i++) {
        const z = list[g * 4 + i]; if (!z) break; const y = 290 + i * 488;
        x.fillStyle = '#111'; F(x, 34, 1); x.fillText('Z' + z.no, m, y + 38); x.textAlign = 'right'; x.fillStyle = ZC[z.state]; x.fillText(z.state, W - m, y + 38); x.textAlign = 'left'; x.fillStyle = '#111';
        F(x, 29, 1); wrap(x, z.text, W - 2 * m - 270, 2).forEach((l, k) => x.fillText(l, m + 100, y + 36 + k * 36));
        F(x, 24); x.fillStyle = '#333'; x.fillText(wrap(x, [(sheetOf(z.sheet) || {}).name, z.person && '担当 ' + z.person, z.due && '期限 ' + z.due.replace(/-/g, '/') + (late(z) ? '（過ぎています）' : '')].filter(Boolean).join('　　'), W - 2 * m - 100, 1)[0], m + 100, y + 108);
        const bw = (W - 2 * m - 30) / 2, bh = 316, yy = y + 128;
        for (const [k, t, l] of [[0, '直す前', z.photos || []], [1, '直した後', z.after || []]]) {
          const X = m + k * (bw + 30); x.fillStyle = '#f1f3f5'; x.fillRect(X, yy, bw, bh); const ims = (await Promise.all(l.slice(0, 2).map(async q => img(await photo(q))))); miss += ims.filter(q => !q).length; const ok = ims.filter(Boolean);
          if (!l.length) { x.fillStyle = '#5b6570'; F(x, 24); x.textAlign = 'center'; x.fillText('写真なし', X + bw / 2, yy + bh / 2 + 8); x.textAlign = 'left'; }
          ok.forEach((q, j) => cont(x, q, X + j * bw / ok.length + 2, yy + 2, bw / ok.length - 4, bh - 4)); x.fillStyle = 'rgba(17,24,39,.82)'; F(x, 22, 1); x.fillRect(X, yy, 118, 36); x.fillStyle = '#fff'; x.fillText(t, X + 12, yy + 26); if (l.length > 2) { x.fillStyle = '#111'; F(x, 22, 1); x.fillText('ほか' + (l.length - 2) + '枚', X + bw - 100, yy + bh - 12); }
        }
        if (i < 3 && list[g * 4 + i + 1]) { x.fillStyle = '#c4c9cf'; x.fillRect(m, y + 466, W - 2 * m, 2); }
      }
      foot(p);
    }
    for (const s of ids) {   // 図面（横）
      const p = paper(H, W), x = p.x; F(x, 36, 1); x.fillText(wrap(x, s.name, H - 2 * 80 - 500, 1)[0], 80, 90); F(x, 26); x.textAlign = 'right'; x.fillText(co || '業者なし', H - 80, 90); x.textAlign = 'left'; const i = await img(await photo(s.img)); if (!i) miss++;
      const r = i ? cont(x, i, 80, 120, H - 160, W - 210) : [80, 120, H - 160, W - 210]; x.strokeStyle = '#777'; x.lineWidth = 2; x.strokeRect(...r);
      list.filter(z => z.sheet === s.id).forEach(z => { const X = r[0] + z.x * r[2], Y = r[1] + z.y * r[3], n = (+z.ang || 0) * Math.PI / 180, R = 27; x.save(); x.translate(X, Y); x.save(); x.rotate(n); x.beginPath(); x.moveTo(R + 25, 0); x.lineTo(R + 1, -15); x.lineTo(R + 1, 15); x.closePath(); x.fillStyle = ZC[z.state]; x.fill(); x.restore(); x.beginPath(); x.arc(0, 0, R, 0, 7); x.fillStyle = ZC[z.state]; x.fill(); x.lineWidth = 3; x.strokeStyle = '#fff'; x.stroke(); F(x, 22, 1); x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText('Z' + z.no, 0, 8); x.restore(); });
      foot(p);
    }
    return { pages: out, miss };
  }
  function pdfForm() {
    const a = A, C = A.C, all = A.pins.filter(p => p.t === 'Z' && sheetOf(p.sheet)), cos = [...new Set(all.map(z => z.co || ''))].sort((x, y) => x.localeCompare(y, 'ja')); if (C.offline()) { C.alert('PDFを作るのは、電波のある所で行ってください。'); return; }
    let co = cos.includes(A.co) && A.co ? A.co : cos[0], ok = false, made = null, run = 0;
    const f = form(`<h3><span>業者別の是正一覧</span><span class="sp"></span><button type="button" class="sg-btn" data-x="no">閉じる</button></h3><div class="sg-row cs" style="margin-top:0"></div><label style="display:flex;gap:10px;align-items:center;font-weight:700"><input type="checkbox" style="width:22px;height:22px"><span>「確認済み」も入れる</span></label><div class="pv" style="margin-top:12px;display:grid;gap:10px"></div><div class="sg-foot"><span class="sg-sub sp"></span><button type="button" class="sg-btn main" data-x="save" disabled>資料タブに保存</button></div>`); f.firstChild.style.maxWidth = '760px';
    const pv = f.querySelector('.pv'), sv = f.querySelector('[data-x=save]'), nt = f.querySelector('.sg-foot .sp');
    const make = async () => {
      const k = ++run; made = null; sv.disabled = true; nt.textContent = ''; f.querySelector('.cs').innerHTML = cos.map((c, i) => `<button type="button" class="sg-chip${c === co ? ' on' : ''}" data-co="${i}">${c ? skip(c) : '業者なし'}</button>`).join('');
      const l = all.filter(z => (z.co || '') === co && (ok || z.state !== '確認済み')).sort((x, y) => { const p = A.sheets.findIndex(s => s.id === x.sheet) - A.sheets.findIndex(s => s.id === y.sheet); return p || x.no - y.no; });
      if (!l.length) { pv.innerHTML = '<div class="sg-none">残っている是正はありません。</div>'; return; }
      pv.innerHTML = '<div class="sg-none">作っています…</div>'; const r = await zPages(co, l); if (k !== run || !document.contains(f)) return;
      pv.innerHTML = ''; r.pages.forEach(c => { c.style.cssText = 'width:100%;border:1px solid #9ca3af;background:#fff'; pv.appendChild(c); }); if (r.miss) nt.textContent = '読み込めない写真が ' + r.miss + '枚あります。'; made = r.pages; sv.disabled = false;
    };
    f.querySelector('input').onchange = e => { ok = e.target.checked; make().catch(x => C.alert(denied(x))); };
    f.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return; if (b.dataset.co) { co = cos[+b.dataset.co]; make().catch(x => C.alert(denied(x))); return; } if (b.dataset.x === 'no') { f.remove(); return; } if (b.dataset.x !== 'save' || !made) return;
      sv.disabled = true; sv.textContent = '保存しています…';
      try {
        await lib('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'); const P = new G.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
        made.forEach((c, i) => { const ls = c.width > c.height; if (i) P.addPage('a4', ls ? 'landscape' : 'portrait'); P.addImage(c.toDataURL('image/jpeg', .85), 'JPEG', 0, 0, ls ? 297 : 210, ls ? 210 : 297); });
        const r = await call('storeShinPdf', [C.host.site, co, P.output('datauristring').split(',')[1], '是正一覧_' + (co || '業者なし') + '_' + ymd(new Date()).replace(/-/g, '')]); if (A === a) { f.remove(); C.alert(r.message); }
      } catch (er) { sv.disabled = false; C.alert('保存できませんでした：' + denied(er)); } finally { sv.textContent = '資料タブに保存'; }
    };
    make().catch(x => C.alert(denied(x)));
  }

  G.Shin = { mount, dispose, site(s) { if (A) A.C.s = s; }, on: () => !!A, _t: { enc, dec, regions, fat, get A() { return A; } } };
})(window);
