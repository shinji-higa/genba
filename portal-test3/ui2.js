/* 現場管理ポータル 見た目の作り直し（2026-12-24 ユーザー決定：案A・進め方1。共通の部品は kyotsu.css・kyotsu_icon.css＝1_システム開発/共通の見た目 の写し）
   html に ui2 が付いているとき（試し用URL・?ui2=1）だけ働く。今のボタン（日報・体調・お知らせ・設定・戻る・ログアウト）を押すだけで、働きは今と同じ。
   ・スマホ（幅 700 未満）：下の帯「現場・日報・体調・お知らせ・設定」（2026-12-24 ユーザー「下の帯は5つでよい」）
   ・PC・iPad（幅 700 以上）：同じ物を左の帯に。幅 1180 以上で現場詳細を開いたときは、左に現場の一覧、右に現場の中身を並べる（ui2.css） */
(function () {
  var H = document.documentElement;
  if (!H.classList.contains('ui2')) return;
  var $ = function (id) { return document.getElementById(id); };
  var ITEMS = [['site', 'building-2', '現場'], ['daily', 'clipboard-list', '日報'], ['health', 'heart-pulse', '体調'], ['notice', 'bell', 'お知らせ'], ['set', 'settings', '設定']];
  var PANEL_OF = { panelPortal: 'site', panelDetail: 'site', panelNewSite: 'site', panelDaily: 'daily', panelHealth: 'health', panelNotices: 'notice', panelSettings: 'set' };

  // ボタンの先の絵文字・記号を、線のアイコン（i.u2-bi、色は文字と同じ）にする（2026-12-25 ユーザー「全部直して」）。
  // 注文・書類の画面（中の窓）も ui2_order.js から parent.ui2Emo(document) で同じ物を使う。表に無い絵文字はそのまま残す。
  var BEMO = /^\s*((?:\p{Extended_Pictographic}|[✓✕＋▼▲⬇⚠☀✏☑])\uFE0F?)\s*/u;
  var EMO_IC = { '✏': 'pencil', '🗑': 'trash-2', '📄': 'copy', '📎': 'paperclip', '💬': 'message-square-text', '🏢': 'building-2', '📷': 'camera', '✕': 'x', '＋': 'plus',
    '📁': 'folder', '🔔': 'bell', '☑': 'square-check', '🌐': 'globe', '⬇': 'download', '✓': 'check', '▼': 'chevron-down', '▲': 'chevron-up', '📱': 'upload', '🖼': 'image', '🔍': 'zoom-in', '✋': 'move' };
  function emo(root) {
    root.querySelectorAll('button').forEach(function (b) {
      if (b.closest('.dp, .order-ic, #ui2Nav, #u2Steps')) return;
      var w = b.ownerDocument.createTreeWalker(b, NodeFilter.SHOW_TEXT), tn;
      while ((tn = w.nextNode()) && !tn.nodeValue.trim()) {}
      if (!tn || tn.parentNode.closest('.order-ic, .u2-bi, .fa-ico, .ft-ico, .u2-fico')) return;   // 絵文字を CSS で別のアイコンにしている所は触らない
      var m = tn.nodeValue.match(BEMO); if (!m) return;
      var ic = EMO_IC[m[1].replace(/\uFE0F/g, '')]; if (!ic) return;
      var rec = typeof i18nText !== 'undefined' ? i18nText.get(tn) : null;
      tn.nodeValue = tn.nodeValue.replace(BEMO, '');
      if (rec) i18nText.set(tn, { ja: rec.ja.replace(BEMO, ''), out: rec.out.replace(BEMO, '') });
      var i = tn.previousSibling;
      if (!(i && i.nodeType === 1 && i.classList.contains('u2-bi'))) { i = b.ownerDocument.createElement('i'); i.className = 'u2-bi'; i.setAttribute('aria-hidden', 'true'); tn.parentNode.insertBefore(i, tn); }
      i.style.setProperty('--bi', 'var(--i-' + ic + ')');
      b.classList.toggle('u2-bi-only', !b.textContent.trim());
    });
  }
  window.ui2Emo = emo;

  // 暗い画面（2026-12-25 ユーザー「端末に合わせる＋設定で選べる」）：portalTheme＝auto（端末の設定）・light・dark。この端末だけに覚える。
  // html に data-theme="dark"（共通の見た目 kyotsu.css と同じ印）。開いている注文・書類の画面（中の窓）にも同じ印を付ける
  var MQ = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : { matches: false };
  function thGet() { try { return localStorage.getItem('portalTheme') || 'auto'; } catch (e) { return 'auto'; } }
  function thApply() {
    var t = thGet(), dk = t === 'dark' || (t !== 'light' && MQ.matches);
    [document].concat(Array.prototype.map.call(document.querySelectorAll('iframe'), function (f) { try { return f.contentDocument; } catch (e) { return null; } })).forEach(function (d) {
      if (!d || !d.documentElement) return;
      if (dk) d.documentElement.dataset.theme = 'dark'; else delete d.documentElement.dataset.theme;
    });
    document.querySelectorAll('#u2Theme [data-th]').forEach(function (b) { b.classList.toggle('active', b.dataset.th === t); });
  }
  if (MQ.addEventListener) MQ.addEventListener('change', thApply);
  window.ui2Theme = { get: thGet, set: function (v) { try { localStorage.setItem('portalTheme', v); } catch (e) {} thApply(); } };
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('#u2Theme [data-th]'); if (b) window.ui2Theme.set(b.dataset.th); });
  // トップ（現場の一覧）の背景：exd（大きな EXD・はじめ）か none。この端末だけに覚える（portalBg）
  function bgApply() {
    var v = 'exd'; try { v = localStorage.getItem('portalBg') === 'none' ? 'none' : 'exd'; } catch (e) {}
    document.documentElement.dataset.bg = v;
    document.querySelectorAll('#u2Theme [data-bgv]').forEach(function (b) { b.classList.toggle('active', b.dataset.bgv === v); });
  }
  bgApply();
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('#u2Theme [data-bgv]'); if (!b) return; try { localStorage.setItem('portalBg', b.dataset.bgv); } catch (x) {} bgApply(); });
  // 設定画面の「表示言語」の下に「画面の明るさ」を出す
  function thCard() {
    var ps = document.getElementById('panelSettings'); if (!ps || document.getElementById('u2Theme')) return;
    var lang = ps.querySelector('[data-lang-btn]'); lang = lang && lang.closest('.info-card'); if (!lang) return;
    var c = document.createElement('div'); c.className = 'info-card'; c.id = 'u2Theme'; c.dataset.sc = 'gamen';
    c.innerHTML = '<div class="card-header-row" style="margin-bottom: 0;"><span style="font-weight: 700;"><i class="u2-hi" data-e="🌗"></i>画面の明るさ</span>' +
      '<span class="lang-switch u2-theme-sw"><button type="button" data-th="auto">自動</button><button type="button" data-th="light">明るい</button><button type="button" data-th="dark">暗い</button></span></div>' +
      '<div class="set-note" style="margin-top: 8px;">自動は、スマホ・パソコンの設定（夜は暗く など）に合わせて変わります。この端末だけの設定です。</div>' +
      '<div class="card-header-row" style="margin: 14px 0 0;"><span style="font-weight: 700;"><i class="u2-hi" data-e="🖼️"></i>トップの背景</span>' +
      '<span class="lang-switch u2-theme-sw"><button type="button" data-bgv="exd">EXD</button><button type="button" data-bgv="none">なし</button></span></div>';
    lang.parentNode.insertBefore(c, lang.nextSibling);
    thApply(); bgApply();
  }

  function start() {
    // 帯
    var nav = document.createElement('nav'); nav.id = 'ui2Nav'; nav.setAttribute('aria-label', 'メニュー');
    nav.innerHTML = '<div class="k-logo" aria-hidden="true"></div>' + ITEMS.map(function (x) {
      return (x[0] === 'set' ? '<div class="k-sp"></div>' : '') + '<button type="button" data-k="' + x[0] + '"><i class="k-ic" style="--ic:var(--i-' + x[1] + ')"></i><span>' + x[2] + '</span></button>';
    }).join('');
    document.body.appendChild(nav);
    nav.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-k]'); if (!b || b.disabled) return;
      var k = b.dataset.k;
      if (k === 'site') { if ($('panelPortal').classList.contains('active')) window.scrollTo({ top: 0, behavior: 'smooth' }); else if (window.uiHook) window.uiHook.showList(); }
      if (k === 'daily') $('btnGoDaily').click();
      if (k === 'health') $('btnGoHealth').click();
      if (k === 'notice') $('btnFooterNotices').click();
      if (k === 'set') { if (sm.hidden) smOpen(b); else smClose(); }
    });

    // 「設定」を押すと出るカテゴリの一覧（2026-12-26 ユーザー指示：はじいて君と同じ形。新しい版にする は 不具合の報告 の上）
    var sm = document.createElement('div'); sm.id = 'u2SetMenu'; sm.hidden = true;
    var setB = nav.querySelector('[data-k=set]'); setB.setAttribute('aria-haspopup', 'true'); setB.setAttribute('aria-expanded', 'false');
    function smClose() { if (sm.hidden) return; sm.hidden = true; setB.setAttribute('aria-expanded', 'false'); }
    function smOpen(b) {
      var h = window.uiHook, who = h && h.me(); if (!who) return;
      sm.innerHTML = '<button type="button" data-c="gamen">画面・言葉</button><button type="button" data-c="tsuchi">お知らせ通知設定</button><button type="button" data-c="acct">アカウント設定</button>' +
        (who.isMaster ? '<button type="button" data-c="master">マスターの設定</button>' : '') +
        '<a target="_blank" rel="noopener">使い方の説明書</a><button type="button" data-a="refresh">新しい版にする</button><button type="button" data-a="bug">不具合を報告する</button>' +
        '<button type="button" data-a="logout" class="out"><span data-i18n-skip></span><span>ログアウト</span></button>' +
        '<div class="mVer"><span data-i18n-skip></span><button type="button" data-a="rel">更新履歴</button></div>';
      sm.querySelector('a').href = h.manual(); sm.querySelector('.out span').textContent = who.name; sm.querySelector('.mVer span').textContent = h.ver();
      sm.hidden = false; setB.setAttribute('aria-expanded', 'true');
      var r = b.getBoundingClientRect(), w = sm.offsetWidth;   // PC・iPad は帯の右、スマホは帯の上。下の端で止める（スペイン語に替わって高くなっても、帯に重ならない）
      if (nav.className === 'k-rail') { sm.style.left = (r.right + 8) + 'px'; sm.style.bottom = Math.max(6, innerHeight - r.bottom) + 'px'; }
      else { sm.style.left = Math.max(6, innerWidth - w - 6) + 'px'; sm.style.bottom = (innerHeight - nav.getBoundingClientRect().top + 8) + 'px'; }
    }
    document.body.appendChild(sm);
    sm.addEventListener('click', function (e) {
      var b = e.target.closest('button, a'); if (!b) return;
      var h = window.uiHook, a = b.dataset.a;
      if (a === 'refresh') { b.disabled = true; b.textContent = '入れ替えています…'; h.refresh(); return; }
      smClose();
      if (b.dataset.c) h.setOpen(b.dataset.c); else if (a) h[a]();
    });
    document.addEventListener('click', function (e) { if (!sm.contains(e.target) && !setB.contains(e.target)) smClose(); }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') smClose(); });
    window.addEventListener('resize', smClose);
    var mq = window.matchMedia('(min-width: 700px)');
    var lay = function () { nav.className = mq.matches ? 'k-rail' : 'k-tabbar'; H.dataset.ui2W = mq.matches ? 'wide' : 'phone'; };
    mq.addEventListener ? mq.addEventListener('change', lay) : mq.addListener(lay); lay();

    // 上の帯の右：自分のアカウント（押すとメールとログアウト）
    var ub = document.createElement('button'); ub.type = 'button'; ub.id = 'ui2User'; ub.className = 'k-iconbtn'; ub.title = '自分のアカウント';
    ub.innerHTML = '<i class="k-ic" style="--ic:var(--i-circle-user-round)"></i>';
    var pop = document.createElement('div'); pop.id = 'ui2UserPop'; pop.hidden = true;
    pop.innerHTML = '<div class="ui2-mail" data-i18n-skip></div><button type="button" class="k-btn line" id="ui2Out"><i class="k-ic s" style="--ic:var(--i-log-out)"></i><span>ログアウト</span></button>';
    // 現場の中の「編集」は上の帯の鉛筆（どのタブからでも。押したときの働きと出す・出さないは index.html の renderDetail）
    var ed = document.createElement('button'); ed.type = 'button'; ed.id = 'edit'; ed.className = 'u2-ib'; ed.hidden = true; ed.title = '現場情報編集'; ed.setAttribute('aria-label', '現場情報編集');
    ed.innerHTML = '<i class="k-ic" style="--ic:var(--i-pencil)"></i>';
    var hd = document.querySelector('header'); hd.appendChild(ed); hd.appendChild(ub); document.body.appendChild(pop);
    ub.onclick = function (e) { e.stopPropagation(); pop.querySelector('.ui2-mail').textContent = $('userEmail').textContent; var r = ub.getBoundingClientRect(); pop.style.top = (r.bottom + 6) + 'px'; pop.hidden = !pop.hidden; };
    document.addEventListener('click', function (e) { if (!pop.hidden && !pop.contains(e.target)) pop.hidden = true; });
    $('ui2Out').onclick = function () { pop.hidden = true; $('out').click(); };

    // 今の画面の様子を帯に写す（どの画面か・出す/出さない・数・点）
    // 第3版（2026-12-25）：現場選択のときは、検索と「現場新規追加」を上の帯に置く（いつも見える・押す回数を増やさない）。
    // 幅 1180 以上で左に一覧を並べるときは、一覧の上に戻す
    var row = document.querySelector('#panelPortal .search-row'), add = $('addSite'), cp = document.querySelector('#panelPortal .control-panel'), noAdd = $('noAdd');
    $('panelPortal').appendChild(noAdd);
    var place = function (act) {
      var top = act === 'panelPortal', host = top ? hd : cp;
      if (row.parentElement !== host) { if (top) { hd.insertBefore(row, ub); hd.insertBefore(add, ub); } else { cp.insertBefore(row, cp.firstChild); row.appendChild(add); } }
      // 「最新を表示：0.02秒」は設定の画面へ。電波が無いときだけ、控えを出していることが分かるように今の場所に出す
      var sp = $('speed'), txt = sp.textContent, off = navigator.onLine === false || !!window.portalTestOffline;
      if (txt) H.u2Speed = txt;
      if (sp.classList.contains('u2-show') !== (off && !!txt)) sp.classList.toggle('u2-show', off && !!txt);
      var ps = $('panelSettings'), th = $('u2Theme');
      if (act === 'panelSettings' && th && H.u2Speed && !$('u2Speed')) { var d = document.createElement('div'); d.id = 'u2Speed'; d.className = 'set-note'; d.innerHTML = '<span>画面を出すのにかかった時間：</span><span data-i18n-skip></span>'; d.dataset.sc = 'gamen'; d.lastChild.textContent = H.u2Speed; ps.appendChild(d); }
    };
    var busy = false;
    var sync = function () {
      busy = false;
      var act = ''; Object.keys(PANEL_OF).forEach(function (p) { var el = $(p); if (el && el.classList.contains('active')) act = p; });
      H.dataset.ui2P = act || 'none';
      var login = !act || act === 'panelLogin' || $('userBox').style.display === 'none';
      H.classList.toggle('ui2-out', login);
      var on = PANEL_OF[act] || '';
      nav.querySelectorAll('button[data-k]').forEach(function (b) { b.classList.toggle('on', b.dataset.k === on); });
      var shown = function (el) { return el && el.style.display !== 'none'; };
      var bd = nav.querySelector('[data-k=daily]'), bh = nav.querySelector('[data-k=health]'), bn = nav.querySelector('[data-k=notice]');
      // 同じ値でも書くと「変わった」と数えられ、見張りが止まらなくなるので、違うときだけ書く
      var dOff = !!$('btnGoDaily').disabled;
      if (bd.hidden !== !shown($('btnGoDaily'))) bd.hidden = !shown($('btnGoDaily'));
      if (bd.disabled !== dOff) bd.disabled = dOff;
      if (bh.hidden !== !shown($('btnGoHealth'))) bh.hidden = !shown($('btnGoHealth'));
      mark(bd, shown($('leaveCnt')) ? $('leaveCnt').textContent : '');
      mark(bn, $('btnFooterNotices').classList.contains('has-unread') ? $('noticeBadge').textContent : '');
      var dot = bh.querySelector('.k-dot'); if (shown($('healthDot')) !== !!dot) { if (dot) dot.remove(); else bh.insertAdjacentHTML('beforeend', '<i class="k-dot"></i>'); }
      // 一覧と中身を並べるとき：開いている現場のカードに印
      var id = window.uiHook ? window.uiHook.site() : '';
      document.querySelectorAll('#siteCardsContainer .site-card-btn').forEach(function (c) { c.classList.toggle('ui2-sel', act === 'panelDetail' && c.dataset.id === id); });
      // 第2版（2026-12-24 夕方）：右上の頭文字の丸・写真／資料の追加ボタンの種類
      var who = window.uiHook && window.uiHook.me ? window.uiHook.me() : null, nm = who && who.name ? who.name : '';
      var ini = nm ? Array.from(nm.trim())[0] : '', ub = $('ui2User');
      if (ub && ini && ub.dataset.ini !== ini) { ub.dataset.ini = ini; ub.classList.add('u2-ini'); var t = ub.querySelector('.u2-t'); if (!t) { t = document.createElement('span'); t.className = 'u2-t'; ub.appendChild(t); } t.textContent = ini; }
      place(act);
      var xa = $('xAdd'); if (xa) { var xk = /写真|foto/i.test(xa.textContent) ? 'photo' : 'doc'; if (xa.dataset.k !== xk) xa.dataset.k = xk; }
      // 注文資料のタイル：絵文字の字を data-e に写す（CSS が字に合うアイコンを出す。data-e は見張りの対象外なので回り続けない）
      document.querySelectorAll('.order-ic:not([data-e])').forEach(function (e) { e.dataset.e = e.textContent.replace(/\uFE0F/g, '').trim(); });
      // カードの見出し・お知らせの現場別の見出しと通知者・報告の「添付写真を開く」の先の絵文字：字を外して、色つきの四角のアイコン（i.u2-hi）にする。
      // 訳（i18n.js）の記録 i18nText も同じく外すので、日本語⇔スペイン語の切り替えは今までどおり（2026-12-24）
      document.querySelectorAll('.card-header-row > span:first-child, .notice-group-head, .notice-foot > span:first-child, #rBox a[data-openp]').forEach(function (sp) {
        var tn = sp.firstChild; if (tn && tn.nodeType === 1 && tn.classList.contains('u2-hi')) tn = tn.nextSibling;
        if (!tn || tn.nodeType !== 3) return;
        var m = tn.nodeValue.match(EMO); if (!m) return;
        var rec = typeof i18nText !== 'undefined' ? i18nText.get(tn) : null;
        tn.nodeValue = tn.nodeValue.replace(EMO, '');
        if (rec) i18nText.set(tn, { ja: rec.ja.replace(EMO, ''), out: rec.out.replace(EMO, '') });
        var i = sp.querySelector(':scope > i.u2-hi'); if (!i) { i = document.createElement('i'); i.className = 'u2-hi'; sp.insertBefore(i, sp.firstChild); }
        i.dataset.e = m[1].replace(/\uFE0F/g, '');
      });
      emo(document);
      thCard();
    };
    var EMO = /^\s*((?:\p{Extended_Pictographic}|[⚠☀✏])\uFE0F?)\s*/u;
    var mark = function (b, t) { var c = b.querySelector('.k-count'); if (!t) { if (c) c.remove(); return; } if (!c) { c = document.createElement('i'); c.className = 'k-count'; b.appendChild(c); } if (c.textContent !== t) c.textContent = t; };
    new MutationObserver(function () { if (!busy) { busy = true; requestAnimationFrame(sync); } }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'disabled'], characterData: true });
    sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
