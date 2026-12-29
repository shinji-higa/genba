/* 写真タブ・資料タブから選ぶ画面（2026-12-07 ユーザー指示：「フォルダツリーが超わかりにくい。写真と資料タブ内のフォルダツリーそのままでいい」）
   見せ方は写真タブ・資料タブと同じ：
     スマホ … 今いる場所（写真TOP ＞ …）・上のフォルダへ・中のフォルダの大きな行、その下にこのフォルダの写真
     PC    … 左にフォルダの一覧（▶で開く・▼で閉じる）、右に今いる場所とこのフォルダの写真
   使い方：PPick.open({ host: HOST, kind: 'photo' | 'doc', over: エディタの上に出すとき true })
          → Promise<{ dataUrl, name } | null>（doc は PDF だけ）
          写真で multi: true のとき：何枚でも選べる → Promise<[{ id, name, at }] | null>（選んだ順。本体は読まない。2026-12-27 写真台帳）
   host は現場管理の oHost（listSitePhotos・getSitePhoto・listSiteDocs・getSiteDoc を使う） */
(function (G) {
  'use strict';
  if (G.PPick) return;
  var CSS = '' +
    '.pp-bg{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:60;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Yu Gothic UI","Hiragino Sans",Meiryo,sans-serif;color:#111}' +
    '.pp-bg.over{z-index:2147483100}' +
    '.pp-sheet{position:absolute;inset:0;background:#fff;display:flex;flex-direction:column}' +
    '@media (min-width:900px){.pp-sheet{inset:4vh auto auto 50%;transform:translateX(-50%);width:min(980px,96vw);height:92vh;border-radius:8px;overflow:hidden}}' +
    '.pp-h{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1.5px solid #9e9e9e;font-weight:700}' +
    '.pp-h .t{flex:1;min-width:0}' +
    '.pp-btn{font:inherit;font-weight:700;font-size:.85rem;border:1.5px solid #555;border-radius:4px;background:#fff;color:#111;padding:8px 12px;cursor:pointer;white-space:nowrap}' +
    '.pp-b{flex:1;min-height:0;display:flex;background:#eceef1}' +
    '.pp-tree{display:none;width:280px;flex:none;overflow:auto;background:#f9f9fa;border-right:1.5px solid #c4c4c4;padding:6px}' +
    '.pp-main{flex:1;min-width:0;overflow:auto;padding:12px;-webkit-overflow-scrolling:touch}' +
    '@media (min-width:700px){.pp-tree{display:block}.pp-rows{display:none}}' +
    '.pp-ft{display:flex;align-items:center;gap:4px;min-height:40px}' +
    '.pp-tog{flex:none;width:30px;height:32px;border:0;background:none;font-size:.85rem;color:#111;cursor:pointer;padding:0}' +
    '.pp-tog.none{cursor:default}' +
    '.pp-fn{flex:1;min-width:0;display:flex;align-items:center;gap:8px;text-align:left;border:1.5px solid transparent;border-radius:6px;background:transparent;padding:7px 9px;font:inherit;font-size:.9rem;font-weight:700;color:#111;cursor:pointer;word-break:break-all}' +
    '.pp-fn:hover{border-color:#bbb}' +
    '.pp-fn.on{background:#111;color:#fff;border-color:#111}' +
    '.pp-cnt{display:block;font-size:.72rem;font-weight:600;opacity:.85;margin-top:1px}' +
    '.pp-tag{display:inline-block;background:#e6e6e9;color:#111;font-weight:700;padding:0 6px;border-radius:3px;margin-right:6px}' +
    '.pp-fn.on .pp-tag{background:#fff}' +
    '.pp-crumb{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin-bottom:10px}' +
    '.pp-c{font:inherit;font-weight:700;font-size:.84rem;padding:4px 10px;border-radius:14px;border:1.5px solid #6e6e6e;background:#fff;color:#111;cursor:pointer}' +
    '.pp-c.on{background:#111;border-color:#111;color:#fff}' +
    '.pp-sep{color:#777;font-weight:700}' +
    '.pp-row{width:100%;display:flex;align-items:center;gap:12px;text-align:left;border:1.5px solid #bbb;border-radius:8px;background:#fff;padding:10px 12px;margin-bottom:8px;font:inherit;font-size:.95rem;color:#111;cursor:pointer}' +
    '.pp-row.up{background:#f3f3f5}' +
    '.pp-ico{flex:none;font-size:1.3rem}.pp-nm{flex:1;min-width:0;word-break:break-all;font-weight:700}.pp-sub{display:block;font-size:.75rem;font-weight:600;color:#555;margin-top:2px}.pp-go{flex:none;font-size:1.3rem;color:#555}' +
    '.pp-none{font-size:.82rem;color:#666;padding:4px 2px 10px}' +
    '.pp-fh{font-size:.88rem;font-weight:800;margin:6px 0 8px;padding-top:8px;border-top:1.5px solid #c4c4c4}' +
    '.pp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px}' +
    '@media (max-width:520px){.pp-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}}' +
    '.pp-it{border:1.5px solid #8d9298;border-radius:6px;background:#fff;padding:4px;cursor:pointer}' +
    '.pp-it img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block;background:#ddd;border-radius:3px}' +
    '.pp-it div{font-size:.72rem;margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.pp-it.on{outline:4px solid #1d4ed8;outline-offset:-1px;position:relative}.pp-it.on::after{content:attr(data-n);position:absolute;left:4px;top:4px;min-width:28px;height:28px;line-height:28px;border-radius:14px;background:#1d4ed8;color:#fff;font-weight:800;font-size:.9rem;text-align:center;padding:0 6px}' +
    '.pp-btn.pp-ok{background:#111;color:#fff;border-color:#111}.pp-btn.pp-ok:disabled{opacity:.4}' +
    '.pp-doc{display:flex;gap:10px;align-items:center;border:1.5px solid #9e9e9e;border-radius:6px;padding:10px;margin-bottom:6px;background:#fff;cursor:pointer}' +
    '.pp-doc .t{font-weight:700;font-size:.92rem;word-break:break-all}.pp-doc .m{font-size:.78rem;color:#3d3d3d}' +
    '.pp-empty{text-align:center;color:#3d3d3d;font-size:.9rem;padding:16px 0}' +
    '.pp-wait{position:absolute;left:50%;bottom:24px;transform:translateX(-50%);background:#111;color:#fff;padding:10px 16px;border-radius:6px;font-size:.9rem;font-weight:700;display:none}';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var LAST = { photo: '', doc: '' };   // 前に開いていたフォルダ（同じ画面の中で覚える）
  function open(opt) {
    var host = opt.host, kind = opt.kind === 'doc' ? 'doc' : 'photo', photo = kind === 'photo', multi = photo && !!opt.multi, picked = [];
    var label = photo ? '写真' : '資料';
    if (!document.getElementById('pp-css')) { var sc = document.createElement('style'); sc.id = 'pp-css'; sc.textContent = CSS; document.head.appendChild(sc); }
    return new Promise(function (resolve) {
      var bg = document.createElement('div'); bg.className = 'pp-bg' + (opt.over ? ' over' : '');
      bg.innerHTML = '<div class="pp-sheet"><div class="pp-h"><span class="t">' + esc(opt.title || (photo ? '写真タブから選ぶ' : '資料タブのPDFから選ぶ')) + '</span>' + (multi ? '<button type="button" class="pp-btn" data-x="all">全部選ぶ</button><button type="button" class="pp-btn pp-ok" data-x="ok" disabled>入れる</button>' : '') + '<button type="button" class="pp-btn" data-x="close">閉じる</button></div>' +
        '<div class="pp-b"><div class="pp-tree"></div><div class="pp-main"><div class="pp-empty">読み込んでいます…</div></div></div><div class="pp-wait"></div></div>';
      document.body.appendChild(bg);
      var treeEl = bg.querySelector('.pp-tree'), mainEl = bg.querySelector('.pp-main'), waitEl = bg.querySelector('.pp-wait');
      var D = null, cur = LAST[kind] || '', openSet = {}, busy = false;
      function done(v) { bg.remove(); resolve(v); }
      function folders() { return (D && D.folders) || []; }
      function fOf(id) { return folders().filter(function (f) { return f.id === id; })[0]; }
      function kids(id) { return folders().filter(function (f) { return (f.parent || '') === id; }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ja'); }); }
      function desc(id) { var out = []; kids(id).forEach(function (k) { out.push(k.id); out = out.concat(desc(k.id)); }); return out; }
      function files(id) { return ((D && D.files) || []).filter(function (x) { return (x.folder || '') === id; }); }
      function num(n) { return photo ? '写真 ' + n + '枚' : '資料 ' + n + '件'; }
      function info(id) { var m = desc(id).length, k = desc(id).reduce(function (s, d) { return s + files(d).length; }, 0); return '<span class="pp-tag">' + esc(num(files(id).length)) + '</span>' + esc((m ? 'フォルダ ' + m : '') + (k ? '（' + num(k) + '）' : '')); }
      function marks() {   // 何枚でも選ぶとき：選んだ順の番号と「○枚を入れる」
        mainEl.querySelectorAll('.pp-it').forEach(function (el) { var i = picked.indexOf(el.dataset.id); el.classList.toggle('on', i >= 0); el.dataset.n = i + 1; });
        var b = bg.querySelector('[data-x=ok]'), a = bg.querySelector('[data-x=all]'), fs = files(cur);
        b.disabled = !picked.length; b.textContent = picked.length ? picked.length + '枚を入れる' : '入れる';
        a.style.display = fs.length ? '' : 'none'; a.textContent = fs.length && fs.every(function (x) { return picked.indexOf(x.id) >= 0; }) ? '全部外す' : '全部選ぶ';
      }
      function draw() {
        if (cur && !fOf(cur)) cur = '';
        for (var p = cur; p; p = (fOf(p) || {}).parent || '') openSet[p] = true;
        // 左（PC）：フォルダの一覧
        var tRow = function (id, depth) {
          var root = id === '', ks = kids(id), op = root || !!openSet[id], f = root ? null : fOf(id);
          var tog = ks.length && !root ? '<button type="button" class="pp-tog" data-t="' + esc(id) + '">' + (op ? '▼' : '▶') + '</button>' : '<span class="pp-tog none"></span>';
          return '<div class="pp-ft" style="padding-left:' + (depth * 16) + 'px">' + tog + '<button type="button" class="pp-fn' + (cur === id ? ' on' : '') + '" data-f="' + esc(id) + '"><span>📁</span><span>' + esc(root ? label + 'TOP' : f.name) + (root ? '' : '<span class="pp-cnt">' + info(id) + '</span>') + '</span></button></div>' +
            (op ? ks.map(function (c) { return tRow(c.id, depth + 1); }).join('') : '');
        };
        treeEl.innerHTML = tRow('', 0);
        // 右（スマホはこれだけ）：今いる場所・上のフォルダへ・中のフォルダ・このフォルダの写真
        var path = []; for (var q = cur; q; q = (fOf(q) || {}).parent || '') path.unshift(q);
        var crumb = '<div class="pp-crumb">' + [''].concat(path).map(function (id, i, arr) { return (i ? '<span class="pp-sep">＞</span>' : '') + '<button type="button" class="pp-c' + (i === arr.length - 1 ? ' on' : '') + '" data-f="' + esc(id) + '">' + esc(id ? fOf(id).name : label + 'TOP') + '</button>'; }).join('') + '</div>';
        var par = cur ? ((fOf(cur) || {}).parent || '') : null;
        var up = cur ? '<button type="button" class="pp-row up" data-f="' + esc(par) + '"><span class="pp-ico">⬆</span><span class="pp-nm">上のフォルダへ<span class="pp-sub">' + esc(par ? fOf(par).name : label + 'TOP') + '</span></span></button>' : '';
        var rows = kids(cur).map(function (c) { return '<button type="button" class="pp-row" data-f="' + esc(c.id) + '"><span class="pp-ico">📁</span><span class="pp-nm">' + esc(c.name) + '<span class="pp-sub">' + info(c.id) + '</span></span><span class="pp-go">›</span></button>'; }).join('');
        var fs = files(cur), list;
        if (!fs.length) list = '<div class="pp-empty">このフォルダには' + (photo ? '写真' : 'PDF') + 'がありません。</div>';
        else if (photo) list = '<div class="pp-grid">' + fs.map(function (x) { return '<div class="pp-it" data-id="' + esc(x.id) + '">' + (x.thumb ? '<img src="' + esc(x.thumb) + '" alt="" loading="lazy">' : '<img alt="">') + '<div>' + esc(x.name) + '</div></div>'; }).join('') + '</div>';
        else list = fs.map(function (x) { var d = new Date(x.at || 0); return '<div class="pp-doc" data-id="' + esc(x.id) + '"><span style="font-size:1.3rem">📄</span><div><div class="t">' + esc(x.name) + '</div><div class="m">' + (x.at ? d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2) : '') + '</div></div></div>'; }).join('');
        mainEl.innerHTML = crumb + '<div class="pp-rows">' + up + rows + (!rows ? '<div class="pp-none">この中にフォルダはありません。</div>' : '') + '</div>' +
          '<div class="pp-fh">このフォルダの' + (photo ? '写真（' + fs.length + '枚）' : 'PDF（' + fs.length + '件）') + '</div>' + list;
        mainEl.scrollTop = 0; if (multi) marks();
      }
      bg.addEventListener('click', function (e) {
        if (e.target === bg || e.target.closest('[data-x=close]')) { done(null); return; }
        if (multi && e.target.closest('[data-x=ok]')) { done(picked.map(function (id) { var x = D.files.filter(function (y) { return y.id === id; })[0]; return { id: x.id, name: x.name, at: x.at }; })); return; }
        if (multi && e.target.closest('[data-x=all]')) {   // このフォルダの写真を古い順に全部。全部選んであるときは外す
          var ids = files(cur).slice().sort(function (a, b) { return (a.at || 0) - (b.at || 0); }).map(function (x) { return x.id; }), full = ids.every(function (id) { return picked.indexOf(id) >= 0; });
          if (full) picked = picked.filter(function (id) { return ids.indexOf(id) < 0; }); else ids.forEach(function (id) { if (picked.indexOf(id) < 0) picked.push(id); });
          marks(); return;
        }
        var t = e.target.closest('[data-t]'); if (t) { var k = t.dataset.t; openSet[k] = !openSet[k]; draw(); return; }
        var f = e.target.closest('[data-f]'); if (f) { cur = f.dataset.f; LAST[kind] = cur; if (cur) openSet[cur] = true; draw(); return; }
        var it = e.target.closest('[data-id]'); if (!it || busy) return;
        var x = ((D && D.files) || []).filter(function (y) { return y.id === it.dataset.id; })[0]; if (!x) return;
        if (multi) { var pi = picked.indexOf(x.id); if (pi >= 0) picked.splice(pi, 1); else picked.push(x.id); marks(); return; }
        busy = true; waitEl.textContent = (photo ? '写真' : 'PDF') + 'を読み込んでいます…'; waitEl.style.display = 'block';
        host.call(photo ? 'getSitePhoto' : 'getSiteDoc', [host.site, x.id]).then(function (r) { done({ dataUrl: r.dataUrl, name: x.name, id: x.id }); })
          .catch(function (er) { busy = false; waitEl.textContent = '読み込めませんでした：' + ((er && er.message) || ''); setTimeout(function () { waitEl.style.display = 'none'; }, 2500); });
      });
      host.call(photo ? 'listSitePhotos' : 'listSiteDocs', [host.site]).then(function (r) {
          D = r || { folders: [], files: [] };
          var ids = {}; (D.folders || []).forEach(function (f) { ids[f.id] = 1; });
          (D.folders || []).forEach(function (f) { if (f.parent && !ids[f.parent]) f.parent = ''; if (!f.name) f.name = String(f.path || '').split(' / ').pop(); });   // 親が消えたフォルダは いちばん上に出す
          var fIds = ids; (D.files || []).forEach(function (x) { if (x.folder && !fIds[x.folder]) x.folder = ''; });
          draw();
        })
        .catch(function (er) { mainEl.innerHTML = '<div class="pp-empty">読み込めませんでした：' + esc((er && er.message) || '') + '</div>'; });
    });
  }
  G.PPick = { open: open };
})(window);
