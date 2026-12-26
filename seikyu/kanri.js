/* 給与管理・請求管理の枠：左の帯（スマホは下の帯）と「設定」の一覧、画面の明るさ（2026-12-26）
   head の中で読む（明るさを画面が出る前に決める）。明るさはこの端末だけに覚える（給与と請求で同じ）。データには触らない
   使い方：KANRI.init({ app, tabs:[[鍵,名前,アイコン]], set:設定の鍵, cats:[[鍵,名前]], go(鍵), cat(鍵), extra:[[名前,すること]], ask(文,ボタン)→Promise, out(), refresh(), ver, newVer() })
           KANRI.nav(今の鍵, 今の設定の鍵)・KANRI.show(true|false)。名前の「|」は、スマホの下の帯で2行に折る所 */
(function () {
  'use strict';
  var H = document.documentElement, KEY = 'kanri_theme', dark = matchMedia('(prefers-color-scheme: dark)');
  var get = function () { try { return localStorage.getItem(KEY) || 'auto'; } catch (e) { return 'auto'; } };
  function paint() { var t = get(); H.dataset.theme = t === 'auto' ? (dark.matches ? 'dark' : 'light') : t; }
  paint(); dark.addEventListener ? dark.addEventListener('change', paint) : dark.addListener(paint);
  var O, nav, menu, cur, cat, $ = function (i) { return document.getElementById(i); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var plain = function (s) { return s.replace(/\|/g, ''); };
  function setB() { return nav.querySelector('[data-t="' + O.set + '"]'); }
  function close() { if (menu.hidden) return; menu.hidden = true; var b = setB(); if (b) b.setAttribute('aria-expanded', 'false'); }
  function open() {
    var t = get(), nv = O.newVer && O.newVer(), who = ($('who') || {}).textContent || '';
    menu.innerHTML = O.cats.map(function (c) { return '<button type="button" data-c="' + c[0] + '"' + (cur === O.set && cat === c[0] ? ' class="on"' : '') + '>' + esc(c[1]) + '</button>'; }).join('') +
      '<div class="thm">画面の明るさ（この端末だけ）<div class="k-seg">' + [['auto', '自動'], ['light', '明るい'], ['dark', '暗い']].map(function (x) { return '<button type="button" data-th="' + x[0] + '"' + (t === x[0] ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div></div>' +
      (O.extra || []).map(function (x, i) { return '<button type="button" data-x="' + i + '">' + esc(x[0]) + '</button>'; }).join('') +
      '<button type="button" data-a="refresh">新しい版にする</button><button type="button" data-a="out" class="out">' + esc(who) + '　ログアウト</button>' +
      '<div class="mVer">' + esc(O.ver) + (nv ? '<br><b>新しい版があります：' + esc(nv) + '</b>' : '') + '</div>';
    menu.hidden = false; var b = setB(), r = b.getBoundingClientRect(); b.setAttribute('aria-expanded', 'true');
    if (nav.className === 'k-rail') { menu.style.left = (r.right + 8) + 'px'; menu.style.bottom = Math.max(6, innerHeight - r.bottom) + 'px'; }   // PC・iPad は帯の右、スマホは帯の上
    else { menu.style.left = Math.max(6, innerWidth - menu.offsetWidth - 6) + 'px'; menu.style.bottom = (innerHeight - nav.getBoundingClientRect().top + 8) + 'px'; }
  }
  window.KANRI = {
    init: function (o) {
      O = o; nav = $('nav'); menu = document.createElement('div'); menu.id = 'kSet'; menu.hidden = true; document.body.appendChild(menu);
      menu.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return; var d = b.dataset;
        if (d.th) { try { localStorage.setItem(KEY, d.th); } catch (x) {} paint(); menu.querySelectorAll('[data-th]').forEach(function (z) { z.classList.toggle('on', z === b); }); return; }
        if (d.a === 'refresh') { b.disabled = true; b.textContent = '入れ替えています…'; O.refresh(); return; }
        close();
        if (d.c) O.cat(d.c); else if (d.x) O.extra[d.x][1](); else if (d.a === 'out') O.ask('ログアウトしますか？', 'ログアウトする').then(function (y) { if (y) O.out(); });
      });
      document.addEventListener('click', function (e) { var b = setB(); if (!menu.contains(e.target) && !(b && b.contains(e.target))) close(); }, true);
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
      window.addEventListener('resize', close);
      var mq = matchMedia('(min-width: 761px)'), lay = function () { nav.className = mq.matches ? 'k-rail' : 'k-tabbar'; };
      mq.addEventListener ? mq.addEventListener('change', lay) : mq.addListener(lay); lay();
    },
    nav: function (t, c) {
      cur = t; cat = c; var i, cn = '';
      if (t === O.set) for (i = 0; i < O.cats.length; i++) if (O.cats[i][0] === c) cn = '：' + O.cats[i][1];
      nav.innerHTML = '<div class="k-logo"></div>' + O.tabs.map(function (x) {
        return (x[0] === O.set ? '<div class="k-sp"></div>' : '') + '<button type="button" data-t="' + x[0] + '"' + (x[0] === t ? ' class="on"' : '') + (x[0] === O.set ? ' aria-haspopup="true" aria-expanded="false"' : '') + '><i class="k-ic" style="--ic:var(--i-' + x[2] + ')"></i><span>' + esc(x[1]).replace(/\|/g, '<br>') + '</span></button>';
      }).join('');
      nav.querySelectorAll('button').forEach(function (b) { b.onclick = function () { if (b.dataset.t === O.set) { menu.hidden ? open() : close(); } else { close(); O.go(b.dataset.t); } }; });
      var n = O.tabs.filter(function (x) { return x[0] === t; })[0];
      $('kT').innerHTML = '<small>' + esc(O.app) + '</small>' + esc(plain(n ? n[1] : '') + cn);
    },
    show: function (y) { H.classList.toggle('kIn', !!y); if (!y && menu) close(); }
  };
})();
