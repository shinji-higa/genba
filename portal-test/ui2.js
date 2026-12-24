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
      if (k === 'set') $('admin').click();
    });
    var mq = window.matchMedia('(min-width: 700px)');
    var lay = function () { nav.className = mq.matches ? 'k-rail' : 'k-tabbar'; H.dataset.ui2W = mq.matches ? 'wide' : 'phone'; };
    mq.addEventListener ? mq.addEventListener('change', lay) : mq.addListener(lay); lay();

    // 上の帯の右：自分のアカウント（押すとメールとログアウト）
    var ub = document.createElement('button'); ub.type = 'button'; ub.id = 'ui2User'; ub.className = 'k-iconbtn'; ub.title = '自分のアカウント';
    ub.innerHTML = '<i class="k-ic" style="--ic:var(--i-circle-user-round)"></i>';
    var pop = document.createElement('div'); pop.id = 'ui2UserPop'; pop.hidden = true;
    pop.innerHTML = '<div class="ui2-mail" data-i18n-skip></div><button type="button" class="k-btn line" id="ui2Out"><i class="k-ic s" style="--ic:var(--i-log-out)"></i><span>ログアウト</span></button>';
    var hd = document.querySelector('header'); hd.appendChild(ub); document.body.appendChild(pop);
    ub.onclick = function (e) { e.stopPropagation(); pop.querySelector('.ui2-mail').textContent = $('userEmail').textContent; var r = ub.getBoundingClientRect(); pop.style.top = (r.bottom + 6) + 'px'; pop.hidden = !pop.hidden; };
    document.addEventListener('click', function (e) { if (!pop.hidden && !pop.contains(e.target)) pop.hidden = true; });
    $('ui2Out').onclick = function () { pop.hidden = true; $('out').click(); };

    // 今の画面の様子を帯に写す（どの画面か・出す/出さない・数・点）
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
    };
    var mark = function (b, t) { var c = b.querySelector('.k-count'); if (!t) { if (c) c.remove(); return; } if (!c) { c = document.createElement('i'); c.className = 'k-count'; b.appendChild(c); } if (c.textContent !== t) c.textContent = t; };
    new MutationObserver(function () { if (!busy) { busy = true; requestAnimationFrame(sync); } }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'disabled'], characterData: true });
    sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
