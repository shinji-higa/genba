/* 現場管理ポータル：出荷・納品の記録（荷札QR）2026-12-29
   ・注文書のQR（nifuda-qr.js）を読むと、その紙に載っている物だけが出る。「工場出荷」「現場納品」「取付済み」と「へこみ・傷等」を残す
   ・押せるのは、その現場の担当者全員（ユーザー決定）。だれが・いつ押したかも残る
   ・マスターの設定（meta/nifuda）：on＝この仕組みを使う、out＝「工場出荷」のボタンを出す。オフでも注文書のQRは印刷する
   ・消耗品には「取付済み」を出さない（ユーザー決定）
   データ：sites/{現場}/nifuda/{注文書}。注文書1つに1つだけ。押した記録は新しい60件まで。現場が終わると注文と一緒に片付く（溜めない）
     items/cur＝今の注文書の部材、pages＝紙の印→載っている部材、st＝部材ごとの数、log＝だれが何を押したか */
(function (G) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), skip = t => '<span data-i18n-skip>' + esc(t) + '</span>';
  const t = (ja, o) => { let s = G.T ? G.T(ja) : ja; for (const k in o || {}) s = s.split('{' + k + '}').join(o[k]); return s; };
  const el = (h, p) => { const x = document.createElement('template'); x.innerHTML = h.trim(); const e = x.content.firstElementChild; if (p) p.appendChild(e); return e; };
  const KIND = { kaku: '角ダクト', maru: '丸ダクト', cons: '消耗品', kana: '添付', hood: 'フード', kanagu: '金物' };
  const STEP = { out: '工場出荷', got: '現場納品', set: '取付済み' }, NG = 'へこみ・傷等', ALL = ['out', 'got', 'set'];
  const time = n => { const d = new Date(n); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const errT = e => e && e.code === 'permission-denied' ? t('この注文書は開けません。この現場の担当ではないか、現場が終わっています。') : (e && e.message) || t('送れませんでした。');
  const clean = x => JSON.parse(JSON.stringify(x));
  const CSS = `
.nf{--i:var(--kInk,#111827);--i2:var(--kInk2,#374151);--c:var(--kCard,#fff);--b:var(--kBg,#eef0f3);--l:var(--kLine,#9ca3af);--l2:var(--kLine2,#d1d5db);--lk:var(--kLink,#1d4ed8);--ng:var(--kNgT,#991b1b);color:var(--i);font-size:16px;line-height:1.5}
.nf *{box-sizing:border-box;min-width:0}.nf button{font:inherit;color:inherit;cursor:pointer}
.nf-ov{position:fixed;inset:0;z-index:3600;display:flex;flex-direction:column;background:var(--b)}
.nf-top{flex:none;display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top) + 8px) 12px 8px;background:var(--c);border-bottom:1px solid var(--l2);font-weight:800;font-size:17px}.nf-top .t{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nf-body{flex:1;overflow:auto;padding:12px;-webkit-overflow-scrolling:touch}
.nf-btn{min-height:46px;padding:6px 16px;border:1px solid var(--l);border-radius:11px;background:var(--c);font-weight:700!important}.nf-btn.main{background:#1f5f8b;border-color:#1f5f8b;color:#fff!important}.nf-btn:disabled{opacity:.5}
.nf-card{padding:14px;margin-bottom:12px;border-radius:14px;background:var(--c)}.nf-card h3{margin:0 0 6px;font-size:17px;font-weight:800}.nf-sub{color:var(--i2);font-size:15px}.nf-no{color:var(--ng);font-weight:800}.nf-ok{color:var(--kOkT,#0c5a34);font-weight:800}
.nf-nav,.nf-seg{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}.nf-nav button,.nf-seg button{flex:1 1 auto;min-height:44px;padding:4px 14px;border:1px solid var(--l);border-radius:11px;background:var(--c);font-weight:700}.nf-seg button{flex-basis:calc(50% - 8px);min-height:50px;font-size:17px}b.nf-w{display:block;margin-bottom:8px}.nf .on{background:#1f5f8b!important;border-color:#1f5f8b!important;color:#fff!important}
.nf-rows{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,430px),1fr));gap:0 28px}
.nf-r{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;align-items:center;padding:11px 0;border-top:1px solid var(--l2)}
.nf-lk{display:inline;padding:0;border:0;background:none;color:var(--lk)!important;font-weight:800!important;font-size:17px!important;text-align:left;text-decoration:underline;overflow-wrap:anywhere}
.nf-st{display:flex;align-items:center;gap:6px}.nf-st button{width:48px;height:48px;border:1px solid var(--l);border-radius:11px;background:var(--c);font-size:23px;font-weight:700;line-height:1}.nf-st button:disabled{opacity:.4}.nf-st output{min-width:66px;text-align:center;font-weight:800;font-size:18px}.nf-st label{display:grid;justify-items:center;font-size:14px;font-weight:700}
.nf input{width:100%;min-height:48px;padding:10px 12px;border:1px solid var(--l);border-radius:10px;background:var(--c);color:inherit;font:inherit;font-size:16px}.nf .nf-st input{width:74px;min-height:44px;padding:4px;text-align:center;font-weight:800}.nf label.k{display:block;margin:12px 0 5px;font-weight:800}
.nf-two{display:flex;gap:10px;margin:8px 0}.nf-two .nf-btn{flex:1}.nf-foot{flex:none;padding:10px 12px calc(env(safe-area-inset-bottom) + 10px);background:var(--c);border-top:1px solid var(--l2)}.nf-foot>div{display:flex;gap:10px;max-width:760px;margin:0 auto}.nf-foot .nf-btn{flex:1;min-height:56px;font-size:19px}
.nf-big{display:flex;text-align:center;font-weight:700;font-size:15px}.nf-big div{flex:1}.nf-big b{display:block;font-size:32px;line-height:1.2;font-weight:800}
.nf-sp{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:8px;align-items:center;padding:9px 0;border-top:1px solid var(--l2);font-weight:800}.nf-sp .nf-btn{height:48px;padding:0 12px}
.nf-say{display:flex;align-items:center;gap:12px;padding:12px 14px;margin-bottom:12px;border-radius:14px;background:#cfeedd;color:#0c4a2c;font-weight:800}.nf-say span{flex:1}.nf-say button{flex:none;min-height:42px;padding:0 14px;border:1px solid #0c4a2c;border-radius:10px;background:#fff;color:#0c4a2c!important;font-weight:700}
.nf-log{padding:7px 0;border-top:1px solid var(--l2);font-size:15px}.nf-none{padding:20px 0;text-align:center;color:var(--i2)}
@media(max-width:380px){.nf-st output{min-width:54px}.nf-st button{width:44px}}`;
  const css = () => { if (!document.getElementById('nf-css')) { const s = document.createElement('style'); s.id = 'nf-css'; s.textContent = CSS; document.head.appendChild(s); } };

  let ov = null, stop = null, C = null, off = null;
  const close = () => { if (stop) stop(); stop = null; if (ov) ov.remove(); ov = null; if (off) { const f = off; off = null; f(); } };

  /* ---------- QRを読んだとき・一覧から開いたとき ---------- */
  function open(q, c) {
    close(); css(); C = c; off = q.onClose || null;
    const ref = C.f.doc(C.db, 'sites', q.site, 'nifuda', q.order);
    let D = null, view = q.part || '', mode = '', wh = '', memo = '', say = null, busy = false, later = false; const picked = {};
    ov = el('<div class="nf nf-ov"><div class="nf-top"><button type="button" class="nf-btn" data-x="close">' + esc(t('閉じる')) + '</button><span class="t"></span></div><div class="nf-body"><div class="nf-in"><div class="nf-none">' + esc(t('読み込んでいます…')) + '</div></div></div><div class="nf-foot" hidden><div><button type="button" class="nf-btn main"></button></div></div></div>', document.body);
    const O = ov, box = O.querySelector('.nf-in'), body = O.querySelector('.nf-body'), foot = O.querySelector('.nf-foot'), go = foot.querySelector('button'), Q = s => box.querySelector(s), QA = s => [...box.querySelectorAll(s)];
    O.querySelector('.nf-top .t').textContent = t('出荷・納品の記録'); O.querySelector('[data-x=close]').onclick = close;
    const none = m => { foot.hidden = true; box.innerHTML = '<div class="nf-none">' + esc(m) + '</div>'; };
    stop = C.f.onSnapshot(ref, s => {
      if (ov !== O) return;
      if (!s.exists()) { if (!D) none(s.metadata.fromCache && C.offline() ? t('電波がないため開けません。電波のある所で一度開くと、次からは電波がなくても見られます。') : t('この注文書の記録が見つかりません。注文書をもう一度、印刷するかPDFにしてください。')); return; }
      D = s.data(); if (busy) { later = true; return; } const a = document.activeElement; if (a && a.tagName === 'INPUT' && O.contains(a)) { later = true; return; } draw();
    }, e => { if (ov === O && !D) none(errT(e)); });

    /* 部材と数 */
    const ks = () => ALL.filter(k => !(k === 'set' && D.kind === 'cons') && !(k === 'out' && !C.cfg().out)), wh_ = () => ['out', 'got'].filter(k => ks().includes(k));
    const it = k => D.items[k], of = k => ({ out: 0, got: 0, set: 0, ngo: '', ngg: '', ...((D.st || {})[k] || {}) }), qty = k => it(k).qty, u = k => it(k).unit;
    const have = (k, m) => Math.min(qty(k), of(k)[m]), room = (k, m) => m === 'ng' ? qty(k) : qty(k) - have(k, m), sum = (f, l) => l.reduce((a, k) => a + f(k), 0);
    const cur = () => (D.cur || []).filter(it), mix = () => new Set(cur().map(u)).size > 1, uni = () => mix() ? '品' : cur().length ? u(cur()[0]) : '個', count = (f, l) => mix() ? l.filter(k => f(k) > 0).length : sum(f, l);
    // 後ろの段を増やせば前の段も、前の段を減らせば後ろの段もそろえる
    const put = (s, q, k, v) => { const x = ALL.indexOf(k); v = Math.min(q, Math.max(0, v)); ALL.forEach((a, y) => { s[a] = y === x ? v : y < x ? Math.max(s[a] || 0, v) : Math.min(s[a] || 0, v); }); };
    // 初めに選ぶ数：前の段が記録してあればその分だけ、なければ残り全部
    const first = (L, m) => { const b = m === 'ng' ? '' : ks()[ks().indexOf(m) - 1], use = b && sum(k => have(k, b), L); return Object.fromEntries(L.map(k => [k, m === 'ng' ? 0 : use ? Math.max(0, have(k, b) - have(k, m)) : room(k, m)])); };
    const name = k => (it(k).no ? skip(it(k).no) + '　' : '') + skip(it(k).name), ttl = k => (it(k).no ? it(k).no + ' ' : '') + it(k).name, link = k => '<button type="button" class="nf-lk" data-go="' + k + '">' + name(k) + '</button>';
    const ngs = k => [['ngo', 'out'], ['ngg', 'got']].filter(a => of(k)[a[0]]).map(a => '<div class="nf-no">' + esc(t(STEP[a[1]] + 'のとき')) + '：' + skip(of(k)[a[0]]) + '</div>').join('');
    const SHORT = { out: '出荷', got: '納品', set: '取付' }, prog = k => ks().map(m => t(SHORT[m]) + have(k, m)).join('・');
    const seg = (a, on, d) => '<div class="nf-seg">' + a.map(k => '<button type="button" data-' + d + '="' + k + '" aria-pressed="' + (k === on) + '" class="' + (k === on ? 'on' : '') + '">' + esc(t(STEP[k] || NG)) + '</button>').join('') + '</div>';

    /* 送る：いつも一番新しい数に足す（2人が同時に押しても消し合わない）。電波がなければ端末に貯めて、戻ったら送る */
    async function commit(keys, fn, label, back) {
      const make = d => { const st = {}, p = { upd: Date.now(), by: C.me.uid }; keys.forEach(k => { st[k] = { out: 0, got: 0, set: 0, ngo: '', ngg: '', ...clean((d.st || {})[k] || {}) }; }); const before = clean(st); fn(st, d); keys.forEach(k => { p['st.' + k] = st[k]; }); p.log = clean(d.log || []).concat({ at: p.upd, by: C.me.name || C.me.uid, t: label }).slice(-60); return { p, before, after: st }; };
      busy = true; go.disabled = true; let r;
      try {
        if (C.offline()) { r = make(D); C.fire(C.f.updateDoc(ref, r.p), '出荷・納品の記録'); }
        else {
          try { r = await C.f.runTransaction(C.db, async x => { const s = await x.get(ref); if (!s.exists()) throw new Error(t('この注文書の記録が見つかりません。注文書をもう一度、印刷するかPDFにしてください。')); const m = make(s.data()); x.update(ref, m.p); return m; }); }
          catch (e) { if (e && (e.code === 'unavailable' || e.code === 'deadline-exceeded')) { r = make(D); C.fire(C.f.updateDoc(ref, r.p), '出荷・納品の記録'); } else throw e; }
        }
        D = { ...D, log: r.p.log, st: { ...(D.st || {}), ...r.after } }; for (const k in picked) delete picked[k]; memo = '';
        say = { text: label, undo: back ? null : { keys, before: r.before, after: r.after } };
        busy = later = false; if (ov === O) { draw(); body.scrollTop = 0; } return true;
      } catch (e) { busy = false; go.disabled = false; C.alert(errT(e)); if (later && ov === O) draw(); return false; }
    }
    const undo = o => commit(o.keys, st => { o.keys.forEach(k => { if (JSON.stringify(st[k]) !== JSON.stringify(o.after[k])) throw new Error(t('そのあとに別の記録が入ったので、まとめて取り消せません。部材の名前を押して、数を直してください。')); st[k] = clean(o.before[k]); }); }, t('取り消し：') + say.text, true);

    function headHtml() {
      const n = (D.pg || []).length;
      return (say ? '<div class="nf-say"><span data-i18n-skip>✓ ' + esc(say.text) + '</span>' + (say.undo ? '<button type="button" data-x="undo">' + esc(t('取り消す')) + '</button>' : '') + '</div>' : '') +
        '<div class="nf-nav"><button type="button" data-go="" class="' + (view ? '' : 'on') + '">' + esc(t('まとめ')) + '</button>' + (D.pg || []).map((p, i) => n > 12 && Math.abs(i - (D.pg || []).indexOf(view)) > 2 && i && i < n - 1 ? '' : '<button type="button" data-go="' + p + '" class="' + (view === p ? 'on' : '') + '">' + esc(t('{n}枚目', { n: i + 1 })) + '</button>').join('') + '</div>';
    }
    const about = () => '<div class="nf-sub">' + skip([C.siteName(q.site), D.room].filter(Boolean).join('／')) + '</div><div class="nf-sub">' + esc(t(KIND[D.kind] || '')) + (D.no ? '　NO.' + skip(D.no) : '') + '</div>';
    function draw() {
      later = false; if (view && !(D.pages || {})[view] && !(D.items || {})[view]) view = '';
      foot.hidden = true; it(view) ? item(view) : view ? page(view) : all();
      QA('[data-go]').forEach(b => { b.onclick = () => { view = b.dataset.go; say = null; wh = ''; memo = ''; draw(); body.scrollTop = 0; }; });
      const z = Q('[data-x=undo]'); if (z) z.onclick = () => undo(say.undo);
    }
    /* 紙1枚：載っている物をまとめて */
    function page(p) {
      const P = D.pages[p], L = P.k.filter(it), old = !(D.pg || []).includes(p), M = ks().concat('ng'); if (!M.includes(mode)) mode = M[0]; if (!wh_().includes(wh)) wh = mode === 'ng' && ks().includes('out') && !sum(k => have(k, 'got'), L) ? 'out' : 'got';
      const bad = mode === 'ng', w = bad ? NG : STEP[mode], pk = picked[p + mode] = picked[p + mode] || first(L, mode), R = L.filter(k => room(k, mode)); L.forEach(k => { pk[k] = Math.min(room(k, mode), pk[k] || 0); });
      box.innerHTML = headHtml() + '<div class="nf-card"><h3>' + esc(old ? t('前の版の紙') : t('{n}枚目の部材', { n: P.n })) + '</h3>' + about() + (old ? '<div class="nf-no">' + esc(t('この紙のあとで注文書が直されています。数は今の注文書の数です。')) + '</div>' : '') + '</div>' +
        seg(M, mode, 'm') + '<div class="nf-card">' + (!L.length ? '<div class="nf-none">' + esc(t('この紙に、数える物はありません。')) + '</div>' : bad ? (wh_().length > 1 ? '<b class="nf-w">' + esc(t('いつ見つけたか')) + '</b>' + seg(wh_(), wh, 'w') : '') + '<div>' + esc(t('へこみ・傷等がある物の数を入れてください。')) + '</div>' : R.length ? '<div>' + esc(t('「{w}」にする数です。違う所だけ直してください。', { w: t(w) })) + '</div>' : '<div class="nf-ok">' + esc(t('この紙の物は全部「{w}」になっています。', { w: t(w) })) + '</div>') +
        (R.length ? '<div class="nf-two"><button type="button" class="nf-btn" data-x="al">' + esc(t('全部選ぶ')) + '</button><button type="button" class="nf-btn" data-x="no">' + esc(t('全部外す')) + '</button></div>' : '') +
        '<div class="nf-rows">' + L.map(k => { const m = room(k, mode); return '<div class="nf-r"><div>' + link(k) + '<div class="nf-sub">' + skip(it(k).size) + ' <span data-i18n-skip style="white-space:nowrap">（' + qty(k) + esc(u(k)) + '）</span></div><div class="nf-sub">' + esc(prog(k)) + '</div>' + ((D.cur || []).includes(k) ? '' : '<div class="nf-no">' + esc(t('今の注文書にはありません')) + '</div>') + ngs(k) + '</div>' +
          (m ? '<div class="nf-st"><button type="button" data-d="-1" data-k="' + k + '" aria-label="−">−</button>' + (m >= 20 ? '<label><input type="number" inputmode="numeric" min="0" max="' + m + '" data-q="' + k + '" aria-label="' + esc(ttl(k)) + '"><span data-i18n-skip>/' + m + esc(u(k)) + '</span></label>' : '<output data-n="' + k + '" data-i18n-skip></output>') + '<button type="button" data-d="1" data-k="' + k + '" aria-label="＋">＋</button></div>' : '<span class="nf-ok" data-i18n-skip>' + esc(t(w)) + ' ' + qty(k) + '</span>') + '</div>'; }).join('') + '</div>' +
        (bad && R.length ? '<label class="k" for="nfMemo">' + esc(t('どんなへこみ・傷か')) + '</label><input type="text" id="nfMemo" maxlength="60" value="' + esc(memo) + '">' : '') + '</div>';
      const show = () => {
        R.forEach(k => { const e = Q('[data-q="' + k + '"]'); if (e) { if (document.activeElement !== e || +e.value !== pk[k]) e.value = pk[k]; } else Q('[data-n="' + k + '"]').textContent = pk[k] + '/' + room(k, mode) + u(k); });
        const n = count(k => pk[k] || 0, L); go.disabled = !n; go.textContent = n ? t(bad ? '{n}{u} へこみ・傷等を残す' : '{n}{u}を「{w}」にする', { n, u: uni(), w: t(w) }) : t('数を選んでください');
      };
      foot.hidden = !R.length; if (R.length) show();
      const set = (k, v) => { pk[k] = Math.min(room(k, mode), Math.max(0, Math.floor(v) || 0)); show(); };
      QA('[data-m]').forEach(b => { b.onclick = () => { mode = b.dataset.m; wh = ''; say = null; draw(); }; }); QA('[data-w]').forEach(b => { b.onclick = () => { wh = b.dataset.w; draw(); }; });
      QA('[data-d]').forEach(b => { b.onclick = () => set(b.dataset.k, pk[b.dataset.k] + +b.dataset.d); });
      QA('[data-q]').forEach(e => { e.oninput = () => { if (e.value !== '') set(e.dataset.q, +e.value); }; e.onblur = () => { e.value = pk[e.dataset.q]; if (later) setTimeout(() => { if (ov === O && later) draw(); }, 200); }; });
      if (R.length) { Q('[data-x=al]').onclick = () => { R.forEach(k => { pk[k] = room(k, mode); }); show(); }; Q('[data-x=no]').onclick = () => { R.forEach(k => { pk[k] = 0; }); show(); }; }
      if (Q('#nfMemo')) Q('#nfMemo').oninput = e => { memo = e.target.value; };
      go.onclick = () => {
        const H = L.filter(k => pk[k]), n = { ...pk }, c = count(k => pk[k], H), x = memo.trim(), m = mode, f = wh === 'out' ? 'ngo' : 'ngg'; if (!H.length || busy) return;
        const from = Object.fromEntries(H.map(k => [k, u(k)]));
        commit(H, (st, d) => { H.forEach(k => { const z = (d.items || {})[k]; if (!z) return; if (m === 'ng') st[k][f] = (n[k] + from[k] + (x ? ' ' + x : '')).slice(0, 80); else put(st[k], z.qty, m, Math.min(z.qty, st[k][m] || 0) + n[k]); }); },
          (old ? '' : P.n + '枚目 ') + c + uni() + ' ' + (m === 'ng' ? NG + '（' + STEP[wh] + 'のとき）' + (x ? ' ' + x : '') : STEP[m]));
      };
    }
    /* 部材1つ：数を1つずつ直す・へこみ傷等を書く */
    function item(k) {
      const s = of(k), W = wh_(), i = it(k), p = (D.pg || []).find(a => D.pages[a].k.includes(k)); if (!W.includes(wh)) wh = s.got || W.length < 2 ? 'got' : 'out'; const f = wh === 'out' ? 'ngo' : 'ngg';
      box.innerHTML = headHtml() + '<div class="nf-card"><h3>' + name(k) + '</h3><div style="font-weight:700">' + skip(i.size) + '</div><div style="font-weight:700">' + esc(t('全部で')) + ' <span data-i18n-skip>' + i.qty + esc(i.unit) + '</span></div>' + about() + (p ? '<button type="button" class="nf-lk" data-go="' + p + '">' + esc(t('{n}枚目', { n: D.pages[p].n })) + '</button>' : '<div class="nf-no">' + esc(t('今の注文書にはありません')) + '</div>') + '</div>' +
        '<div class="nf-card">' + ks().map(m => { const v = have(k, m); return '<div class="nf-sp"><span>' + esc(t(STEP[m])) + '</span><div class="nf-st"><button type="button" data-s="' + m + '" data-v="-1" aria-label="−"' + (v ? '' : ' disabled') + '>−</button><output data-i18n-skip class="' + (v < i.qty ? '' : 'nf-ok') + '">' + v + '/' + i.qty + '</output><button type="button" data-s="' + m + '" data-v="1" aria-label="＋"' + (v < i.qty ? '' : ' disabled') + '>＋</button></div><button type="button" class="nf-btn" data-s="' + m + '" data-v="all"' + (v < i.qty ? '' : ' disabled') + '>' + esc(t('全部')) + '</button></div>'; }).join('') + '</div>' +
        '<div class="nf-card"><h3>' + esc(t(NG)) + '</h3>' + ngs(k) + (W.length > 1 ? '<b class="nf-w">' + esc(t('いつ見つけたか')) + '</b>' + seg(W, wh, 'w') : '') + '<label class="k" for="nfNg">' + esc(t('どんなへこみ・傷か')) + '</label><input type="text" id="nfNg" maxlength="80" value="' + esc(s[f]) + '"><div class="nf-two"><button type="button" class="nf-btn" data-x="ng">' + esc(t(s[f] ? '書き直して残す' : '残す')) + '</button>' + (s[f] ? '<button type="button" class="nf-btn" data-x="del">' + esc(t('消す')) + '</button>' : '') + '</div></div>';
      QA('[data-w]').forEach(b => { b.onclick = () => { wh = b.dataset.w; draw(); }; });
      QA('[data-s]').forEach(b => { b.onclick = () => { if (busy) return; const m = b.dataset.s, d = b.dataset.v, v = have(k, m), to = d === 'all' ? i.qty : v + +d; commit([k], (st, x) => { const z = (x.items || {})[k]; if (z) put(st[k], z.qty, m, d === 'all' ? z.qty : Math.min(z.qty, st[k][m] || 0) + +d); }, ttl(k) + ' ' + STEP[m] + ' ' + to + '/' + i.qty); }; });
      const ng = v => { if (!busy) commit([k], st => { st[k][f] = v; }, ttl(k) + ' ' + NG + '（' + STEP[wh] + 'のとき）' + (v ? ' ' + v : ' を消した')); };
      Q('[data-x=ng]').onclick = () => { const v = Q('#nfNg').value.trim(); if (!v) { C.alert(t('どんなへこみ・傷かを書いてください。')); return; } ng(v); }; if (Q('[data-x=del]')) Q('[data-x=del]').onclick = () => ng('');
      Q('#nfNg').onblur = () => { if (later) setTimeout(() => { if (ov === O && later && !Q('#nfNg:focus') && Q('#nfNg') && Q('#nfNg').value === s[f]) draw(); }, 200); };
    }
    /* まとめ */
    function all() {
      const L = cur(), T = mix() ? L.length : sum(qty, L), dn = m => mix() ? L.filter(k => !room(k, m)).length : sum(k => have(k, m), L), W = L.filter(k => room(k, 'got')), B = Object.keys(D.items || {}).filter(k => of(k).ngo || of(k).ngg), log = (D.log || []).slice().reverse();
      box.innerHTML = headHtml() + '<div class="nf-card">' + about() + '<div class="nf-big" style="margin-top:8px"><div>' + esc(t('全部')) + '<b>' + T + '</b></div>' + ks().map(m => '<div>' + esc(t(STEP[m])) + '<b class="' + (dn(m) >= T ? 'nf-ok' : '') + '">' + dn(m) + '</b></div>').join('') + '</div></div>' +
        (B.length ? '<div class="nf-card"><h3>' + esc(t(NG)) + '</h3><div class="nf-rows">' + B.map(k => '<div class="nf-r"><div>' + link(k) + ngs(k) + '</div></div>').join('') + '</div></div>' : '') +
        '<div class="nf-card"><h3>' + (W.length ? esc(t('現場納品がまだの物')) + ' <span class="nf-no" data-i18n-skip>' + (T - dn('got')) + esc(uni()) + '</span>' : '<span class="nf-ok">' + esc(t('全部 現場納品されています')) + '</span>') + '</h3><div class="nf-rows">' + W.map(k => { const o = ks().includes('out') ? have(k, 'out') - have(k, 'got') : 0; return '<div class="nf-r"><div>' + link(k) + '<div class="nf-sub">' + skip(it(k).size) + '</div>' + (o > 0 ? '<div class="nf-sub">' + esc(t('うち {n}は工場出荷', { n: '\u0001' })).replace('\u0001', '<span data-i18n-skip>' + o + esc(u(k)) + '</span>') + '</div>' : '') + '</div><b class="nf-no" data-i18n-skip>' + room(k, 'got') + esc(u(k)) + '</b></div>'; }).join('') + '</div></div>' +
        '<div class="nf-card"><h3>' + esc(t('押した記録')) + '</h3>' + (log.length ? log.slice(0, 20).map(x => '<div class="nf-log" data-i18n-skip>' + time(x.at) + '　' + esc(x.by) + '　' + esc(x.t) + '</div>').join('') : '<div class="nf-sub">' + esc(t('まだありません。')) + '</div>') + '</div>';
    }
  }

  /* ---------- 工務タブ：この現場の注文書の一覧 ---------- */
  let lstop = null;
  function list(root, s, c) {
    css(); if (lstop) lstop(); C = c;
    root.innerHTML = '<div class="nf"><div class="nf-two" style="justify-content:space-between"><button type="button" class="nf-btn" data-x="back" style="flex:none">' + esc(t('戻る')) + '</button></div><div class="nf-card"><h3>' + esc(t('出荷・納品の記録')) + '</h3><div class="nf-sub">' + esc(t('注文書のQRを読むか、ここから選びます。印刷かPDFにした注文書が出ます。')) + '</div><div class="nf-rows"><div class="nf-none">' + esc(t('読み込んでいます…')) + '</div></div></div></div>';
    root.querySelector('[data-x=back]').onclick = () => { dispose(); c.back(); };
    const rows = root.querySelector('.nf-rows'); let gone = new Set(), docs = null;
    const draw = () => {
      if (!docs) return; const L = docs.filter(d => !gone.has(d.id)).sort((a, b) => (b.upd || 0) - (a.upd || 0));
      rows.innerHTML = L.length ? L.map(d => {
        const k = (d.cur || []).filter(x => d.items[x]), T = k.reduce((a, x) => a + d.items[x].qty, 0), mx = new Set(k.map(x => d.items[x].unit)).size > 1, g = m => k.reduce((a, x) => a + (mx ? +(((d.st || {})[x] || {})[m] >= d.items[x].qty) : Math.min(d.items[x].qty, ((d.st || {})[x] || {})[m] || 0)), 0), tt = mx ? k.length : T, un = mx ? '品' : k.length ? d.items[k[0]].unit : '', bad = k.some(x => ((d.st || {})[x] || {}).ngo || ((d.st || {})[x] || {}).ngg), n = g('got');
        return '<div class="nf-r"><div><button type="button" class="nf-lk" data-id="' + esc(d.id) + '">' + esc(t(KIND[d.kind] || '')) + (d.no ? '　NO.' + skip(d.no) : '') + '</button><div class="nf-sub">' + skip(d.room || '') + '</div>' + (bad ? '<div class="nf-no">' + esc(t(NG)) + '</div>' : '') + '</div><b class="' + (n >= tt ? 'nf-ok' : '') + '" data-i18n-skip>' + esc(t('現場納品')) + ' ' + n + '/' + tt + esc(un) + '</b></div>';
      }).join('') : '<div class="nf-none">' + esc(t('まだありません。注文書を印刷するか、PDFにすると出ます。')) + '</div>';
      rows.querySelectorAll('[data-id]').forEach(b => { b.onclick = () => open({ site: s.id, order: b.dataset.id }, c); });
    };
    const col = n => c.f.collection(c.db, 'sites', s.id, n);
    const a = c.f.onSnapshot(col('nifuda'), q => { docs = q.docs.map(d => ({ id: d.id, ...d.data() })); draw(); }, e => { rows.innerHTML = '<div class="nf-none">' + esc(errT(e)) + '</div>'; });
    const b = c.f.onSnapshot(c.f.query(col('orders'), c.f.where('deleted', '==', true)), q => { gone = new Set(q.docs.map(d => d.id)); draw(); }, () => {});
    lstop = () => { a(); b(); lstop = null; };
  }
  const dispose = () => { if (lstop) lstop(); };
  G.Nifuda = { open, list, close, dispose };
})(window);
