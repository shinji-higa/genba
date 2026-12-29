/* 現場管理ポータル：事業者パトロール（セムリンクスの「協力会社店社パトロール表」）2026-12-28
   ・工務 → 安全書類 → 事業者パトロール。始めるのはマスターだけ（ユーザー決定）。点検者は現場の外の人も選べる
   ・点検者が ○× と内容を入れる → 職長に頼む → 職長が自分の端末でサイン → 表のPDFを「資料／安全書類／事業者パトロール」へ
   ・× は「是正にも入れる」を押した分だけ、サインのあとで「進捗・是正」の是正に入る（図面なし）
   ・サインの画面は、安全協議会のサイン受付（gas-kyogikai の makePad）と同じ形：横長4:1、縦持ちは90°回す
   データ：patrols/{番号}。サインが済んでPDFを保存したら消す（溜めない）。終わった分は資料のPDFから一覧にする
   表の下地 patrol_bg.webp は元の点検表そのもの（1800×2547）。年度の重点取組事項が変わったら下地を入れ替える */
(function (G) {
  'use strict';
  const ITEMS = [['朝礼時の作業内容とあってますか？', '朝礼時の作業内容'], ['作業足場は打合せ通りですか？', '作業足場'], ['ひとりKYの項目は適切ですか？', 'ひとりKY'], ['危険作業は何ですか？', '危険作業'], ['予定外作業は報告しましたか？', '予定外作業'], ['社会保険加入状況は適切ですか？', '社会保険の加入']];
  const NAME = '事業者パトロール', MARU = '○', BATSU = '×', W = 1800, H = 2547;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const skip = t => '<span data-i18n-skip>' + esc(t) + '</span>';
  const el = (h, p) => { const t = document.createElement('template'); t.innerHTML = h.trim(); const e = t.content.firstElementChild; if (p) p.appendChild(e); return e; };
  const p2 = n => String(n).padStart(2, '0'), today = () => { const d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  const md = s => { const m = /^(\d+)-(\d+)-(\d+)$/.exec(s || ''); return m ? +m[2] + '/' + +m[3] : ''; };
  const errT = e => e && e.code === 'permission-denied' ? '権限がありません。' : (e && e.message) || '送れませんでした。';
  const libs = {}, lib = u => libs[u] || (libs[u] = new Promise((ok, ng) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { delete libs[u]; ng(new Error('部品を読み込めませんでした。電波のある所でもう一度お試しください。')); }; document.head.appendChild(s); }));
  let C = null;

  const CSS = `
.pt{--i:var(--kInk,#111827);--i2:var(--kInk2,#374151);--c:var(--kCard,#fff);--b:var(--kBg,#eef0f3);--l:var(--kLine,#9ca3af);--l2:var(--kLine2,#d1d5db);--lk:var(--kLink,#1d4ed8);color:var(--i);font-size:16px;line-height:1.55}
.pt *{box-sizing:border-box}.pt button{font:inherit;color:inherit;cursor:pointer}
.pt-ov{position:fixed;inset:0;z-index:3600;display:flex;flex-direction:column;background:var(--b)}
.pt-top{flex:none;display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top) + 8px) 12px 8px;background:var(--c);border-bottom:1px solid var(--l2);font-weight:800;font-size:17px}.pt-top .t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pt-body{flex:1;overflow:auto;padding:12px;-webkit-overflow-scrolling:touch}.pt-in{max-width:760px;margin:0 auto}
.pt-card{padding:14px;margin-bottom:12px;border-radius:14px;background:var(--c)}.pt-card h3{display:flex;align-items:center;gap:8px;margin:0 0 8px;font-size:16px;font-weight:800}.pt-card h3 .sp{flex:1}
.pt-btn{min-height:44px;padding:0 16px;border:1px solid var(--l);border-radius:11px;background:var(--c);font-weight:700!important}.pt-btn.main{background:#1f5f8b;border-color:#1f5f8b;color:#fff!important}.pt-btn.ng{color:var(--kNgT,#991b1b)}.pt-btn:disabled{opacity:.5}
.pt-lk{flex:none;white-space:nowrap;padding:6px 0;border:0;background:none;color:var(--lk)!important;font-weight:700!important;text-decoration:underline}
.pt-foot{flex:none;padding:10px 12px calc(env(safe-area-inset-bottom) + 10px);background:var(--c);border-top:1px solid var(--l2)}.pt-foot>div{display:flex;gap:10px;max-width:760px;margin:0 auto}.pt-foot .pt-btn{flex:1;min-height:50px}.pt-foot .main{flex:1.7}
.pt-q{padding:11px 0;border-top:1px solid var(--l2)}.pt-q:first-of-type{border-top:0}.pt-q .l{display:flex;align-items:center;gap:8px}.pt-q .l>span{flex:1;font-weight:700}
.pt-m{flex:none;width:52px;height:46px;border:1.5px solid var(--l);border-radius:11px;background:var(--c);font-size:21px!important;font-weight:800!important;line-height:1}.pt-m.on{background:#1f5f8b;border-color:#1f5f8b;color:#fff!important}.pt-m.x.on{background:#b3261e;border-color:#b3261e}
.pt textarea,.pt input[type=text],.pt input[type=number],.pt input[type=date]{display:block;width:100%;min-height:46px;padding:10px 12px;border:1px solid var(--l);border-radius:10px;background:var(--c);color:inherit;font:inherit;font-size:16px}.pt textarea{resize:vertical}
.pt-q textarea{margin-top:8px}.pt-z{display:flex;align-items:center;gap:10px;margin-top:8px;font-weight:700}.pt-z input{width:24px;height:24px;flex:none}
.pt label.k{display:block;margin:12px 0 5px;font-weight:800;font-size:15px}.pt label.k:first-child{margin-top:0}
.pt-ch{display:flex;flex-wrap:wrap;gap:8px}.pt-ch button{min-height:42px;padding:0 14px;border:1px solid var(--l);border-radius:99px;background:var(--c);font-weight:700}.pt-ch button.on{background:#1f5f8b;border-color:#1f5f8b;color:#fff}
.pt-r{padding:12px 0;border-top:1px solid var(--l2)}.pt-r:first-of-type{border-top:0}.pt-r .h{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-weight:800}.pt-r .a{display:flex;flex-wrap:wrap;gap:4px 18px}
.pt-st{padding:1px 10px;border-radius:99px;font-size:14px;font-weight:700;background:#ffe9b8;color:#5c3d00}.pt-st.ok{background:#cfeedd;color:#0c4a2c}
.pt-none{padding:14px 0;color:var(--i2)}.pt-bad{color:var(--kNgT,#991b1b);font-weight:800}
.pt-pv{display:block;width:100%;background:#fff;border:1px solid var(--l)}.pt-pvw{overflow:auto;touch-action:pan-x pan-y pinch-zoom}
.pt-sg{border:1.5px solid var(--l);border-radius:10px;background:#fff;height:96px;display:flex;align-items:center;justify-content:center;padding:8px}.pt-sg img{max-width:100%;max-height:100%}
.pt-home{margin:14px 12px 12px;padding:12px 14px;border-radius:14px;background:var(--kCard,#fff);border:2px solid #1f5f8b;color:var(--kInk,#111827)}.pt-home b{display:block;margin-bottom:4px}.pt-home button{display:flex;align-items:center;gap:10px;width:100%;padding:9px 0;border:0;border-top:1px solid var(--kLine2,#d1d5db);background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}.pt-home button>span:first-child{flex:1;min-width:0}.pt-home small{display:block;color:var(--kInk2,#374151);font-size:14px}.pt-home .go{flex:none;padding:7px 14px;border-radius:9px;background:#1f5f8b;color:#fff;font-weight:700}
.pt-busy{position:fixed;inset:0;z-index:3900;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);color:#fff;font-size:18px;font-weight:800;text-align:center;white-space:pre-line}
@media(min-width:1000px){.pt-in.w{max-width:1500px;display:grid;grid-template-columns:1fr 1.25fr;gap:0 14px;align-items:start}.pt-foot.w>div{max-width:1500px}}
#ptSign{position:fixed;inset:0;height:100dvh;z-index:3800;background:#fff;color:#111;display:flex;flex-direction:column;padding:12px 68px 24px;font-size:16px}#ptSign,#ptSign *{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;box-sizing:border-box}
#ptSign.rot{inset:auto;top:0;left:100%;transform-origin:0 0;transform:rotate(90deg)}#ptSign .h{flex:none;display:flex;align-items:center;gap:12px;font-weight:800}#ptSign .h span{flex:1}#ptSign .f{flex:none;display:flex;justify-content:flex-end;gap:12px}
#ptSign button{min-height:46px;padding:0 20px;border:1.5px solid #555;border-radius:10px;background:#fff;color:#111;font:inherit;font-weight:700}#ptSign button.main{background:#1f5f8b;border-color:#1f5f8b;color:#fff}#ptSign button:disabled{opacity:.45}
#ptSign .w{position:relative;flex:1;min-height:0;margin:10px 0}#ptSign .pad{position:absolute;border:2px solid #111;border-radius:10px;overflow:hidden}#ptSign canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
#ptSign .sm{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;white-space:nowrap;color:#d5d9de;font-family:"HGSeikaishotaiPRO","Yu Mincho","Hiragino Mincho ProN",serif}#ptSign .ex{position:absolute;left:12px;top:6px;font-size:13px;color:#667}#ptSign .pad.drawn .sm,#ptSign .pad.drawn .ex{display:none}`;
  const css = () => { if (!document.getElementById('pt-css')) { const s = document.createElement('style'); s.id = 'pt-css'; s.textContent = CSS; document.head.appendChild(s); } };

  /* ---------- 表を描く（元の表の下地に、入れた内容を重ねる。長い文は枠に入る大きさまで小さくする） ---------- */
  const FONT = '"MS PGothic","Hiragino Kaku Gothic ProN","Hiragino Sans","Noto Sans CJK JP","Noto Sans JP",sans-serif';
  const image = u => new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ng(new Error('表を読み込めませんでした。電波のある所でもう一度お試しください。')); i.src = u; });
  const lines = (x, t, w) => { const o = []; for (const p of String(t).split('\n')) { let s = ''; for (const c of p) { if (s && x.measureText(s + c).width > w) { o.push(s); s = ''; } s += c; } o.push(s); } return o; };
  function put(x, t, X, Y, w, h, max, o) {   // 枠 X,Y,w,h の中に収める
    t = String(t == null ? '' : t).trim(); if (!t) return true; o = o || {}; let s = max, l, one = o.one, lh;
    for (;; s -= .5) { x.font = s + 'px ' + FONT; lh = s * 1.24; l = one ? [t.replace(/\n/g, ' ')] : lines(x, t, w); if ((l.length * lh <= h && l.every(q => x.measureText(q).width <= w + 1)) || s <= 9) break; }
    const y0 = o.mid ? Y + (h - l.length * lh) / 2 : Y; x.textAlign = o.al || 'left'; x.textBaseline = 'middle';
    l.forEach((q, k) => x.fillText(q, o.al === 'center' ? X + w / 2 : o.al === 'right' ? X + w : X, y0 + (k + .5) * lh)); return l.length * lh <= h + 1;
  }
  async function draw(d, sign) {
    const bg = await image('patrol_bg.webp'), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), v = d.v || {}, t = /^(\d+)-(\d+)-(\d+)$/.exec(d.date || '') || [], M = { mid: 1 };
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(bg, 0, 0, W, H); x.fillStyle = '#000';
    if (t[1]) put(x, t[1] + '年　' + +t[2] + '月　' + +t[3] + '日', 1300, 288, 370, 40, 26, { mid: 1, al: 'right', one: 1 });
    put(x, d.formName, 350, 338, 1326, 46, 26, { mid: 1, al: 'center' }); put(x, d.co, 350, 390, 432, 46, 26, { mid: 1, al: 'center' });
    put(x, '自社　次、1次(エクスケアダクト株式会社)、2次(' + (d.co2 || '　　　　') + ')、3次(' + (d.co3 || '　　　　') + ')', 800, 390, 876, 46, 18, { mid: 1, al: 'center' });
    put(x, d.inspectorName, 347, 443, 1330, 46, 26, M); put(x, d.foremanName, 347, 496, 740, 45, 26, M); put(x, v.n, 1396, 496, 62, 45, 26, { mid: 1, al: 'right', one: 1 });
    const mk = (m, X, Y) => { if (!m) return; x.lineWidth = 2.6; x.strokeStyle = '#000'; x.beginPath(); if (m === MARU) x.arc(X, Y, 10.5, 0, 7); else { x.moveTo(X - 9, Y - 9); x.lineTo(X + 9, Y + 9); x.moveTo(X + 9, Y - 9); x.lineTo(X - 9, Y + 9); } x.stroke(); };
    mk((v.doc || {}).m, 395, 1043); put(x, (v.doc || {}).t, 564, 974, 1110, 90, 25);
    const w = String(v.work || '').trim(); if (w) { x.font = '25px ' + FONT; const l = lines(x, w, 1326); if (l.length <= 2) { put(x, l[0], 347, 1072, 1330, 48, 25, M); put(x, l[1], 347, 1125, 1330, 48, 25, M); } else put(x, w, 347, 1074, 1330, 98, 25, M); }
    (v.items || []).forEach((q, k) => { const Y = 1280 + k * 105; mk(q.m, 583, Y + 26); put(x, q.t, 684, Y + 6, 992, 92, 25); });
    if (sign) { const i = await image(sign), k = Math.min(440 / i.naturalWidth, 88 / i.naturalHeight), a = i.naturalWidth * k, b = i.naturalHeight * k; x.drawImage(i, 340 + (440 - a) / 2, 1919 + (88 - b) / 2, a, b); }
    put(x, v.memo, 123, 2068, 1552, 202, 25); return c;
  }

  /* ---------- 手書きの欄（安全協議会のサイン受付と同じ） ---------- */
  function signPad(name) {
    return new Promise(done => {
      const sg = el('<div id="ptSign"><div class="h"><span>' + 'サイン（氏名）を書いてください' + '</span><button type="button" data-x="no">閉じる</button></div><div class="w"><div class="pad"><span class="sm">生涯　ダクト工</span><span class="ex">記入例（この大きさで横1行に）</span><canvas></canvas></div></div><div class="f"><button type="button" data-x="clr">書き直す</button><button type="button" class="main" data-x="ok" disabled>サインしました</button></div></div>', document.body);
      const box = sg.querySelector('.pad'), cv = sg.querySelector('canvas'), x = cv.getContext('2d'), okB = sg.querySelector('[data-x=ok]'); let st = [], cur = null, w = 0, h = 0, lw = 3;
      const line = (c, s, q) => { c.lineCap = c.lineJoin = 'round'; c.lineWidth = q; c.strokeStyle = c.fillStyle = '#000'; c.beginPath(); if (s.length === 1) { c.arc(s[0][0], s[0][1], q / 2, 0, 7); c.fill(); return; } c.moveTo(s[0][0], s[0][1]); for (let i = 1; i < s.length; i++) c.lineTo(s[i][0], s[i][1]); c.stroke(); };
      const redraw = () => { x.clearRect(0, 0, w, h); st.forEach(s => line(x, s, lw)); box.classList.toggle('drawn', st.length > 0); okB.disabled = !st.length; };
      const lay = () => {
        const vw = innerWidth, vh = innerHeight, rot = vh > vw; sg.classList.toggle('rot', rot); sg.style.width = rot ? vh + 'px' : ''; sg.style.height = rot ? vw + 'px' : '';
        const b = sg.querySelector('.w'), A = b.clientWidth, B = b.clientHeight; let pw = A, ph = A / 4; if (ph > B) { ph = B; pw = B * 4; }
        Object.assign(box.style, { width: pw + 'px', height: ph + 'px', left: (A - pw) / 2 + 'px', top: (B - ph) / 2 + 'px' }); sg.querySelector('.sm').style.fontSize = Math.floor(Math.min(ph * .5, pw * .88 / 7)) + 'px';
        const nw = cv.clientWidth, nh = cv.clientHeight; if (!nw || (nw === w && nh === h)) return;
        if (w && st.length) { const k = Math.min(nw / w, nh / h); st.forEach(s => s.forEach(p => { p[0] *= k; p[1] *= k; })); }
        w = nw; h = nh; lw = Math.max(3, Math.min(6, h * .022)); const r = devicePixelRatio || 1; cv.width = Math.round(w * r); cv.height = Math.round(h * r); x.setTransform(r, 0, 0, r, 0, 0); redraw();
      };
      const pt = e => { const r = cv.getBoundingClientRect(); return sg.classList.contains('rot') ? [e.clientY - r.top, r.right - e.clientX] : [e.clientX - r.left, e.clientY - r.top]; };
      cv.addEventListener('pointerdown', e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (q) {} cur = [pt(e)]; st.push(cur); redraw(); });
      cv.addEventListener('pointermove', e => { if (!cur) return; e.preventDefault(); const l = (e.getCoalescedEvents && e.getCoalescedEvents()) || []; (l.length ? l : [e]).forEach(q => cur.push(pt(q))); redraw(); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => cv.addEventListener(t, () => { cur = null; }));
      ['touchstart', 'touchmove'].forEach(t => cv.addEventListener(t, e => e.preventDefault(), { passive: false })); ['contextmenu', 'selectstart', 'dragstart'].forEach(t => sg.addEventListener(t, e => e.preventDefault()));
      const png = () => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; st.forEach(s => s.forEach(([X, Y]) => { a = Math.min(a, X); b = Math.min(b, Y); c = Math.max(c, X); d = Math.max(d, Y); })); const q = Math.max(lw, (d - b) * .05), m = q + 2; a -= m; b -= m; c += m; d += m; const k = Math.min(4, 160 / (d - b)), o = document.createElement('canvas'); o.width = Math.max(1, Math.round((c - a) * k)); o.height = Math.max(1, Math.round((d - b) * k)); const y = o.getContext('2d'); y.setTransform(k, 0, 0, k, -a * k, -b * k); st.forEach(s => line(y, s, q)); return o.toDataURL('image/png'); };
      const end = v => { removeEventListener('resize', lay); sg.remove(); done(v); };
      sg.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x === 'clr') { st = []; redraw(); } else if (b.dataset.x === 'no') end(''); else if (st.length) end(png()); });
      addEventListener('resize', lay); lay(); requestAnimationFrame(lay);
    });
  }

  /* ---------- 送る・読む ---------- */
  const F = () => C.f, col = () => F().collection(C.db, 'patrols'), ref = id => id ? F().doc(col(), id) : F().doc(col());
  const DK = id => 'patrol:' + id, keep = (id, v) => { try { localStorage.setItem(DK(id), JSON.stringify(v)); } catch (e) {} }, kept = id => { try { return JSON.parse(localStorage.getItem(DK(id)) || 'null'); } catch (e) { return null; } }, drop = id => { try { localStorage.removeItem(DK(id)); } catch (e) {} };
  const turn = d => d.state === 'サイン' ? d.foreman : d.inspector;
  const mine = d => turn(d) === C.me.uid, canFill = d => d.inspector === C.me.uid;
  const say = d => d.state === 'サイン' ? '事業者パトロールのサインをお願いします。（点検者 ' + d.inspectorName + '）' : '事業者パトロールの点検をお願いします。';
  const tell = (d, uid, text) => C.notify({ site: d.site, siteName: d.siteName, members: [uid], text, go: { t: 'patrol', id: d.id } });
  const busy = t => { const b = el('<div class="pt-busy">' + esc(t) + '</div>', document.body); return { say: q => { b.textContent = q; }, end: () => b.remove() }; };
  const net = () => { if (C.offline()) { C.alert('電波のある所で行ってください。入れた内容は、この端末に残っています。'); return false; } return true; };

  /* ---------- 大きな画面 ---------- */
  const ovs = [];
  function over(title) {
    css(); const o = el('<div class="pt pt-ov"><div class="pt-top"><span class="t"></span><button type="button" class="pt-btn" data-x="close">閉じる</button></div><div class="pt-body"><div class="pt-in"></div></div><div class="pt-foot"><div></div></div></div>', document.body);
    o.querySelector('.t').textContent = title; document.body.style.overflow = 'hidden'; const me = { o, box: o.querySelector('.pt-in'), foot: o.querySelector('.pt-foot>div'), close() { const i = ovs.indexOf(me); if (i >= 0) ovs.splice(i, 1); o.remove(); if (!ovs.length) document.body.style.overflow = ''; if (me.gone) me.gone(); } }; ovs.push(me);
    o.querySelector('[data-x=close]').onclick = () => me.close(); return me;
  }

  /* 新しいパトロール（マスターだけ） */
  async function make(s, after) {
    if (!net()) return; const w = over('新しいパトロール'); w.box.innerHTML = '<div class="pt-card"><div class="pt-none">読み込んでいます…</div></div>';
    let P; try { P = await C.people(s); } catch (e) { w.close(); C.alert('読み込めませんでした：' + errT(e)); return; }
    const S = { ins: C.me.uid, fore: '', date: today(), co3: '' };
    const fores = () => P.fore.filter(p => p.id !== S.ins);
    const ui = () => {
      const f = fores(); if (!f.some(p => p.id === S.fore)) S.fore = f.length === 1 ? f[0].id : ''; const i3 = w.box.querySelector('.co3'), dd = w.box.querySelector('.dt'); if (i3) S.co3 = i3.value; if (dd) S.date = dd.value;
      const ch = (k, l) => '<div class="pt-ch">' + l.map(p => `<button type="button" data-${k}="${esc(p.id)}" class="${S[k] === p.id ? 'on' : ''}">${p.id === C.me.uid ? skip(p.name) + '<span>（自分）</span>' : skip(p.name)}</button>`).join('') + '</div>';
      w.box.innerHTML = '<div class="pt-card"><label class="k">日付</label><input type="date" class="dt" value="' + esc(S.date) + '"><label class="k">点検者</label>' + ch('ins', P.ins) + '<label class="k">職長（サインする人）</label>' + (f.length ? ch('fore', f) : '<div class="pt-bad">この現場に、点検者のほかに現場管理者・マスターがいません。「担当」で足してください。</div>') + '<label class="k">3次の会社（あれば）</label><input type="text" class="co3" maxlength="40" value="' + esc(S.co3) + '"></div>';
      w.foot.innerHTML = '<button type="button" class="pt-btn main" data-x="go"' + (S.fore && S.date ? '' : ' disabled') + '>' + (S.ins === C.me.uid ? '点検を始める' : '点検を頼む') + '</button>';
    };
    ui(); let on = false;
    w.o.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b || on) return; if (b.dataset.ins) { S.ins = b.dataset.ins; ui(); return; } if (b.dataset.fore) { S.fore = b.dataset.fore; ui(); return; } if (b.dataset.x !== 'go') return;
      ui(); if (!S.date) { C.alert('日付を入れてください。'); return; } if (!net()) return; on = true; const p = P.ins.find(q => q.id === S.ins), f = fores().find(q => q.id === S.fore), r = ref(), now = Date.now();
      const d = { site: s.id, siteName: s.siteName || '', formName: s.officialName || s.siteName || '', date: S.date, co: p.co, co2: p.co2, co3: S.co3.trim(), inspector: p.id, inspectorName: p.name, foreman: f.id, foremanName: f.name, by: C.me.uid, byName: C.me.name || C.me.uid, people: [...new Set([p.id, f.id, C.me.uid])], masters: P.masters, state: '記入', v: {}, at: now, upd: now };
      try { await F().setDoc(r, d); d.id = r.id; if (p.id !== C.me.uid) tell(d, p.id, say(d)); w.close(); if (after) after(); if (p.id === C.me.uid) fill(d); else C.alert(p.name + ' さんに頼みました。'); } catch (er) { on = false; C.alert('始められませんでした：' + errT(er)); }
    });
  }

  /* 点検を入れる */
  const blank = v => { v = v || {}; return { n: v.n || '', doc: { m: '', t: '', ...(v.doc || {}) }, work: v.work || '', items: ITEMS.map((_, k) => ({ m: '', t: '', z: false, ...((v.items || [])[k] || {}) })), memo: v.memo || '' }; };
  function lack(v) {
    if (!(+v.n > 0)) return '当日の作業員数を入れてください。'; if (!v.doc.m) return '「労務・安全衛生 書類の状況」の ○× を押してください。'; if (v.doc.m === BATSU && !v.doc.t.trim()) return '「労務・安全衛生 書類の状況」が × です。状況を書いてください。'; if (!v.work.trim()) return '本日の作業を入れてください。';
    for (let k = 0; k < 6; k++) { const q = v.items[k]; if (!q.m) return '「' + ITEMS[k][0] + '」の ○× を押してください。'; if (q.m === BATSU && !q.t.trim()) return '「' + ITEMS[k][0] + '」が × です。内容を書いてください。'; } return '';
  }
  function fill(d) {
    const v = blank(kept(d.id) || d.v), w = over(NAME), open = new Set(v.items.map((q, k) => q.t ? k : -1)); open.add(3);
    const head = '<div class="pt-card"><h3>' + skip(d.siteName) + '</h3><div>' + skip(md(d.date)) + '　<span>点検者</span> ' + skip(d.inspectorName) + '　<span>職長</span> ' + skip(d.foremanName) + '</div><label class="k">当日の作業員数</label><input type="number" inputmode="numeric" min="1" max="999" class="n" style="max-width:140px" value="' + esc(v.n) + '"></div>';
    const m = (a, k, q) => `<button type="button" class="pt-m${q === MARU ? ' on' : ''}" data-m="${MARU}" data-k="${k}" aria-label="${esc(a)} ○" aria-pressed="${q === MARU}">○</button><button type="button" class="pt-m x${q === BATSU ? ' on' : ''}" data-m="${BATSU}" data-k="${k}" aria-label="${esc(a)} ×" aria-pressed="${q === BATSU}">×</button>`;
    const row = k => { const q = v.items[k]; return `<div class="l"><span>${ITEMS[k][0]}</span>${m(ITEMS[k][0], k, q.m)}</div>` + (q.m === BATSU || open.has(k) ? `<textarea rows="2" maxlength="300" data-t="${k}" placeholder="${q.m === BATSU ? '指導・教育・是正の内容' : '内容'}">${esc(q.t)}</textarea>` : `<button type="button" class="pt-lk" data-w="${k}">＋ 内容を書く</button>`) + (q.m === BATSU ? `<label class="pt-z"><input type="checkbox" data-z="${k}"${q.z ? ' checked' : ''}><span>是正にも入れる</span></label>` : ''); };
    w.box.classList.add('w'); w.foot.parentElement.classList.add('w');
    w.box.innerHTML = '<div>' + head + '<div class="pt-card"><h3>労務・安全衛生 書類の状況</h3><div class="pt-q dq"></div></div><div class="pt-card"><h3>本日の作業</h3><textarea class="work" rows="2" maxlength="300">' + esc(v.work) + '</textarea></div></div><div><div class="pt-card"><h3><span>点検項目（職長に聞く）</span><span class="sp"></span><button type="button" class="pt-lk" data-x="all">全部 ○</button></h3>' + ITEMS.map((_, k) => '<div class="pt-q" data-q="' + k + '"></div>').join('') + '</div><div class="pt-card"><h3>指導事項、その他</h3><textarea class="memo" rows="4" maxlength="1000" placeholder="直近の安全衛生協議会資料よりの現場作業員への指導事項、その他">' + esc(v.memo) + '</textarea></div></div>';
    w.foot.innerHTML = '<button type="button" class="pt-btn" data-x="pv">表を見る</button><button type="button" class="pt-btn main" data-x="go">職長にサインを頼む</button>';
    const dq = () => { w.box.querySelector('.dq').innerHTML = `<div class="l"><span>書類はそろっている</span>${m('書類の状況', 'd', v.doc.m)}</div><textarea rows="2" maxlength="300" data-t="d" placeholder="状況">${esc(v.doc.t)}</textarea>`; }, one = k => { w.box.querySelector('[data-q="' + k + '"]').innerHTML = row(k); }; dq(); ITEMS.forEach((_, k) => one(k));
    const save = () => keep(d.id, v);
    w.box.addEventListener('input', e => { const t = e.target; if (t.dataset.t) (t.dataset.t === 'd' ? v.doc : v.items[+t.dataset.t]).t = t.value; else if (t.dataset.z) v.items[+t.dataset.z].z = t.checked; else if (t.classList.contains('n')) v.n = t.value.replace(/\D/g, '').slice(0, 3); else if (t.classList.contains('work')) v.work = t.value; else if (t.classList.contains('memo')) v.memo = t.value; save(); });
    let on = false;
    w.o.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b || on) return; const x = b.dataset;
      if (x.m) { const q = x.k === 'd' ? v.doc : v.items[+x.k]; q.m = q.m === x.m ? '' : x.m; if (q.m !== BATSU) q.z = false; save(); if (x.k === 'd') dq(); else { one(+x.k); if (q.m === BATSU && !q.t) w.box.querySelector('[data-t="' + x.k + '"]').focus(); } return; }
      if (x.w) { open.add(+x.w); one(+x.w); w.box.querySelector('[data-t="' + x.w + '"]').focus(); return; }
      if (x.x === 'all') { v.items.forEach((q, k) => { if (!q.m) { q.m = MARU; one(k); } }); save(); return; }
      if (x.x === 'pv') { view({ ...d, v }); return; } if (x.x !== 'go') return;
      const l = lack(v); if (l) { C.alert(l); return; } if (!net()) return; if (!await C.confirm(d.foremanName + ' さんに、サインを頼みます。', 'サインを頼む')) return;
      on = true; const now = Date.now(); try { await F().updateDoc(ref(d.id), { v, state: 'サイン', upd: now }); drop(d.id); const n = { ...d, v, state: 'サイン' }; tell(n, d.foreman, say(n)); w.close(); C.alert(d.foremanName + ' さんに、サインを頼みました。'); } catch (er) { on = false; C.alert('送れませんでした：' + errT(er) + '\n入れた内容は、この端末に残っています。'); }
    });
  }

  /* 表を見る */
  async function view(d, sign) { const w = over('パトロール表'); w.foot.parentElement.remove(); w.box.style.maxWidth = '900px'; w.box.innerHTML = '<div class="pt-none">作っています…</div>'; try { const c = await draw(d, sign); c.className = 'pt-pv'; w.box.innerHTML = '<div class="pt-pvw"></div>'; const z = w.box.firstChild; z.appendChild(c); let big = false; c.onclick = e => { const r = c.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height; big = !big; c.style.width = big ? '220%' : ''; if (big) { const q = c.getBoundingClientRect(); z.scrollLeft = q.width * fx - z.clientWidth / 2; w.o.querySelector('.pt-body').scrollTop = q.height * fy - innerHeight / 2; } }; } catch (e) { w.box.innerHTML = '<div class="pt-none">' + esc(errT(e)) + '</div>'; } }

  /* 職長のサイン */
  function signing(d) {
    const v = blank(d.v), w = over('パトロールのサイン'); let sign = '', on = false; const bad = v.items.map((q, k) => [q, ITEMS[k][0]]).concat([[v.doc, '労務・安全衛生 書類の状況']]).filter(q => q[0].m === BATSU);
    w.box.innerHTML = '<div class="pt-card"><h3>' + skip(d.siteName) + '</h3><div>' + skip(md(d.date)) + '　<span>点検者</span> ' + skip(d.inspectorName) + '　<span>職長</span> ' + skip(d.foremanName) + '</div>' + (bad.length ? bad.map(q => '<div style="margin-top:8px"><span class="pt-bad">× <span>' + q[1] + '</span></span><br>' + skip(q[0].t) + (q[0].z ? '<br><span>（サインのあと、是正に入ります）</span>' : '') + '</div>').join('') : '<div style="margin-top:8px">× の項目はありません。</div>') + (v.memo ? '<div style="margin-top:8px"><b>指導事項、その他</b><br><span style="white-space:pre-wrap" data-i18n-skip>' + esc(v.memo) + '</span></div>' : '') + '<button type="button" class="pt-btn" data-x="pv" style="margin-top:12px">表を全部見る</button></div><div class="pt-card"><h3><span>職長サイン</span><span class="sp"></span><button type="button" class="pt-lk" data-x="sg" hidden>書き直す</button></h3><div class="sgb"><button type="button" class="pt-btn main" data-x="sg" style="width:100%;min-height:56px">サインを書く</button></div></div>';
    w.foot.innerHTML = '<button type="button" class="pt-btn main" data-x="go" disabled>サインして送る</button>';
    w.o.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b || on) return; const x = b.dataset.x;
      if (x === 'pv') { view({ ...d, v }, sign); return; }
      if (x === 'sg') { const r = await signPad(d.foremanName); if (r) { sign = r; w.box.querySelector('.sgb').innerHTML = '<div class="pt-sg"><img alt="サイン" src="' + r + '"></div>'; w.box.querySelector('.pt-lk[data-x=sg]').hidden = false; w.foot.querySelector('button').disabled = false; } return; }
      if (x !== 'go' || !sign || !net()) return; on = true; const g = busy('PDFを作っています…');
      try { const n = await finish(d, v, sign, t => g.say(t)); g.end(); w.close(); C.alert('サインを送りました。\n' + n); } catch (er) { on = false; g.end(); C.alert('送れませんでした：' + errT(er) + '\nもう一度「サインして送る」を押してください。'); }
    });
  }
  async function finish(d, v, sign, say_) {
    const now = await F().getDoc(ref(d.id)).catch(e => { if (e && e.code === 'permission-denied') return { exists: () => false }; throw e; }); if (!now.exists() || now.data().state !== 'サイン') throw new Error('このパトロールは、取り消されたか、点検者が直しています。'); 
    await lib('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'); const c = await draw({ ...d, v }, sign), P = new G.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true }); P.setProperties({ title: '協力会社店社パトロール表', author: '', creator: '' }); P.addImage(c.toDataURL('image/jpeg', .9), 'JPEG', 0, 0, 210, 297);
    const ng = v.items.filter(q => q.m === BATSU).length + (v.doc.m === BATSU ? 1 : 0), name = d.date.replace(/-/g, '') + (d.siteName || '') + 'パトロール_' + String(d.inspectorName).replace(/[\s\u3000]/g, '');
    let r = kept(d.id + ':済'); if (!r) { say_('PDFを保存しています…'); r = await C.store(d.site, P.output('datauristring').split(',')[1], name, { id: d.id, date: d.date, ins: d.inspectorName, fore: d.foremanName, ng }); keep(d.id + ':済', { name: r.name, pdfId: r.pdfId }); }   // 途中で切れてもPDFを2つ作らない
    const zs = v.items.map((q, k) => q.m === BATSU && q.z ? { k, text: ITEMS[k][1] + '：' + q.t.trim() + '（' + md(d.date) + ' 事業者パトロール）' } : null).filter(Boolean); if (zs.length) { say_('是正に入れています…'); await zesei(d, zs); }
    const done = [...new Set([d.inspector, d.by, ...(d.masters || [])])].filter(u => u !== C.me.uid); if (done.length) C.notify({ site: d.site, siteName: d.siteName, members: done, text: '事業者パトロールの職長サインが済みました。「' + r.name + '」', go: { t: 'doc', ids: [r.pdfId] } });
    await F().deleteDoc(ref(d.id)); drop(d.id + ':済'); drop(d.id); return '「' + r.name + '」を、資料の「安全書類／' + NAME + '」に保存しました。' + (zs.length ? '\n是正に ' + zs.length + '件入れました。' : '');
  }
  /* × を是正へ。図面の無い是正として入れる（番号は図面ごとと同じ決まりで続き番号）。同じ物を2回入れない */
  async function zesei(d, zs) {
    const S = n => F().collection(C.db, 'sites', d.site, n), sr = F().doc(S('shinchoku'), 'patrol'), now = Date.now();
    await F().runTransaction(C.db, async t => {
      const rs = zs.map(z => F().doc(S('shinPins'), 'patrol_' + d.id + '_' + z.k)), s = await t.get(sr), had = []; for (const r of rs) had.push((await t.get(r)).exists()); let no = s.exists() ? s.data().zN || 0 : 0;
      zs.forEach((z, i) => { if (had[i]) return; no++; t.set(rs[i], { t: 'Z', sheet: 'patrol', no, x: 0, y: 0, ang: 0, text: z.text, photos: [], after: [], co: '', person: '', due: '', state: '未', by: C.me.uid, byName: C.me.name || C.me.uid, at: now, deleted: false }); });
      if (s.exists()) t.update(sr, { zN: no }); else t.set(sr, { name: NAME + '（図面なし）', noMap: true, img: '', thumb: '', mw: 1, mh: 1, tot: 0, pct: {}, pN: 0, zN: no, by: C.me.uid, byName: C.me.name || C.me.uid, at: now, deleted: false });
    });
  }

  /* ---------- 現場の中の一覧 ---------- */
  let un = null; const dispose = () => { if (un) { un(); un = null; } };
  function list(root, s, c) {
    C = c; css(); dispose(); let live = [], done = null, bad = '';
    root.className = 'pt'; root.innerHTML = '<div class="pt-card"><div class="pt-none">読み込んでいます…</div></div>';
    const ui = () => {
      if (!document.contains(root)) { dispose(); return; } const rows = live.filter(d => d.site === s.id).sort((a, b) => b.at - a.at);
      root.innerHTML = '<div class="pt-card"><h3><span>' + NAME + '</span><span class="sp"></span><button type="button" class="pt-btn" data-x="back">戻る</button></h3>' + (C.me.isMaster ? '<button type="button" class="pt-btn main" data-x="new" style="width:100%;min-height:50px;margin:4px 0 10px">＋ 新しいパトロール</button>' : '') + (bad ? '<div class="pt-bad">' + esc(bad) + '</div>' : '') +
        rows.map(d => `<div class="pt-r"><div class="h">${skip(md(d.date))}<span class="pt-st">${d.state === 'サイン' ? 'サイン待ち' : '点検中'}</span></div><div><span>点検者</span> ${skip(d.inspectorName)}　<span>職長</span> ${skip(d.foremanName)}</div><div class="a">${d.state === 'サイン' && d.foreman === C.me.uid ? `<button type="button" class="pt-btn main" data-sg="${d.id}">サインする</button>` : ''}${canFill(d) ? d.state === '記入' ? `<button type="button" class="pt-btn main" data-fl="${d.id}">点検を入れる</button>` : `<button type="button" class="pt-lk" data-re="${d.id}">直す</button>` : ''}${d.state === 'サイン' ? `<button type="button" class="pt-lk" data-pv="${d.id}">表を見る</button>` : ''}${!mine(d) ? `<button type="button" class="pt-lk" data-ag="${d.id}">もう一度知らせる</button>` : ''}${C.me.isMaster ? `<button type="button" class="pt-lk" data-rm="${d.id}">取り消す</button>` : ''}</div></div>`).join('') +
        (done === null ? '<div class="pt-none">読み込んでいます…</div>' : done.map(f => `<div class="pt-r"><div class="h">${skip(md((f.patrol || {}).date) || f.name)}<span class="pt-st ok">完了</span>${(f.patrol || {}).ng ? '<span class="pt-bad">× ' + f.patrol.ng + '件</span>' : ''}</div><div><span>点検者</span> ${skip((f.patrol || {}).ins || '')}　<span>職長</span> ${skip((f.patrol || {}).fore || '')}</div><button type="button" class="pt-lk" data-op="${f.id}">PDFを開く</button></div>`).join('')) + (done && !done.length && !rows.length ? '<div class="pt-none">パトロールはまだありません。' + (C.me.isMaster ? '' : '始めるのはマスターです。') + '</div>' : '') + '</div>';
    };
    const files = () => C.pdfs(s.id).then(l => { done = l.sort((a, b) => ((b.patrol || {}).date || '') < ((a.patrol || {}).date || '') ? -1 : 1); ui(); }).catch(() => { done = []; ui(); });
    const q = C.me.isMaster ? F().query(col(), F().where('site', '==', s.id)) : F().query(col(), F().where('people', 'array-contains', C.me.uid));
    let n = -1; un = F().onSnapshot(q, x => { live = x.docs.map(d => ({ id: d.id, ...d.data() })); if (n >= 0 && live.length < n) files(); n = live.length; ui(); }, e => { bad = '進んでいるパトロールを読み込めませんでした：' + errT(e); ui(); }); files();
    root.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return; const x = b.dataset, d = live.find(q => q.id === (x.sg || x.fl || x.re || x.pv || x.ag || x.rm));
      if (x.x === 'back') { dispose(); C.back(); } else if (x.x === 'new') make(s); else if (x.op) C.openPdf(done.find(f => f.id === x.op)); else if (!d) return;
      else if (x.sg) signing(d); else if (x.fl) fill(d); else if (x.pv) view(d);
      else if (x.re) { if (!net() || !await C.confirm('点検に戻して直します。職長には、もう一度サインを頼んでください。', '直す')) return; try { await F().updateDoc(ref(d.id), { state: '記入', upd: Date.now() }); fill({ ...d, state: '記入' }); } catch (er) { C.alert(errT(er)); } }
      else if (x.ag) { if (!net()) return; tell(d, turn(d), say(d)); C.alert((d.state === 'サイン' ? d.foremanName : d.inspectorName) + ' さんに知らせました。'); }
      else if (x.rm) { if (!net() || !await C.confirm('このパトロールを取り消します。入れた内容も消えます。よろしいですか？', '取り消す')) return; try { await F().deleteDoc(ref(d.id)); drop(d.id); } catch (er) { C.alert(errT(er)); } }
    };
  }

  /* ---------- 頼まれた人のホーム（現場の外の人も、ここから入る） ---------- */
  function home(box, todo, c) { if (!ovs.length) C = c; css(); box.innerHTML = '<div class="pt-home"><b>あなたへのお願い</b>' + todo.sort((a, b) => a.at - b.at).map(d => `<button type="button" data-p="${d.id}"><span>${d.state === 'サイン' ? 'パトロールのサイン' : 'パトロールの点検'}　${skip(md(d.date))}<small data-i18n-skip>${esc(d.siteName)}</small></span><span class="go">${d.state === 'サイン' ? 'サインする' : '点検を入れる'}</span></button>`).join('') + '</div>'; box.onclick = e => { const b = e.target.closest('[data-p]'), d = b && todo.find(q => q.id === b.dataset.p); if (d) { C = c; go(d); } }; }
  const go = d => { if (ovs.length) return; if (d.state === 'サイン') signing(d); else fill(d); };
  async function open(id, c) { C = c; css(); try { const r = await F().getDoc(ref(id)); if (!r.exists()) { C.alert('このパトロールは、もう済んでいるか、取り消されています。'); return; } const d = { id, ...r.data() }; if (mine(d)) go(d); else C.alert(d.state === 'サイン' ? '職長のサインを待っています。' : '点検者が入れているところです。'); } catch (e) { C.alert(e && e.code === 'permission-denied' ? 'このパトロールは、もう済んでいるか、取り消されています。' : '開けませんでした：' + errT(e)); } }

  G.Patrol = { list, home, open, dispose, _t: { draw, lack, blank } };
})(window);
