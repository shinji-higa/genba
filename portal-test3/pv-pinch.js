/* 注文書プレビューの拡大（2026-12-02 ユーザー指示：不具合報告「注文書プレビューはスワイプズームでできるように」）
   iPhone・iPad・Android：指2本で広げる・つまむ。パソコン：Ctrl を押しながらホイール（タッチパッドの2本指の広げる・つまむも同じ）。
   角ダクト・丸ダクト・消耗品・添付して工場へ提出・フード・金物の注文画面で共通（この1つのファイルを読む）。
   拡大は注文書の1枚ずつ（.pv-page）に zoom を付ける。入力して描き直しても付け直す。1〜8倍。プレビューを開くたびに1倍に戻す（pvPinchReset）。「拡大／全体」ボタンは指で広げられるようになったので外した（2026-12-02 ユーザー指示）。
   1本指は今までどおり上下に動かす・「文字を動かす」に使う */
(function () {
  var MIN = 1, MAX = 8, hosts = [];   // いちばん大きくて8倍（2026-12-02 ユーザー「最大倍率はもうちょっと高く」。前は4倍）
  function setup(host) {
    if (!host || host._pz) return;
    var st = host._pz = { z: 1 }, t0 = null;
    hosts.push(host);
    if (host.id === 'pvDesk') host.style.overflowX = 'auto';   // パソコン・iPad の横の注文書：広げたら横に動かせるように
    var scroller = function () { return host.closest('.sheet-b') || host; };
    var pages = function () { return host.querySelectorAll('.pv-page'); };
    var put = function () { var z = st.z === 1 ? '' : String(st.z); [].forEach.call(pages(), function (p) { if (p.style.zoom !== z) p.style.zoom = z; }); };
    st.apply = function (z, cx, cy) {
      z = Math.max(MIN, Math.min(MAX, Math.round(z * 100) / 100));
      var old = st.z;
      if (z === old) return;
      var sc = scroller(), r = sc.getBoundingClientRect();
      if (cx == null) { cx = r.left + r.width / 2; cy = r.top + r.height / 2; }
      // 指の真ん中にある所が、広げたあとも指の真ん中に来るように動かす
      var px = (sc.scrollLeft + cx - r.left) / old, py = (sc.scrollTop + cy - r.top) / old;
      st.z = z; put();
      sc.scrollLeft = Math.max(0, px * z - (cx - r.left)); sc.scrollTop = Math.max(0, py * z - (cy - r.top));
    };
    var dist = function (e) { var a = e.touches[0], b = e.touches[1]; return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1; };
    var mid = function (e) { var a = e.touches[0], b = e.touches[1]; return { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 }; };
    host.addEventListener('touchstart', function (e) { if (e.touches.length === 2) { t0 = { d: dist(e), z: st.z }; e.preventDefault(); } }, { passive: false });
    host.addEventListener('touchmove', function (e) { if (t0 && e.touches.length === 2) { e.preventDefault(); var m = mid(e); st.apply(t0.z * dist(e) / t0.d, m.x, m.y); } }, { passive: false });
    host.addEventListener('touchend', function (e) { if (e.touches.length < 2) t0 = null; });
    host.addEventListener('touchcancel', function () { t0 = null; });
    // iPhone・iPad：画面ぜんたいが拡大されるのを止める（注文書だけを広げる）
    ['gesturestart', 'gesturechange'].forEach(function (n) { host.addEventListener(n, function (e) { e.preventDefault(); }); });
    host.addEventListener('wheel', function (e) { if (!e.ctrlKey) return; e.preventDefault(); st.apply(st.z * Math.exp(-e.deltaY / 300), e.clientX, e.clientY); }, { passive: false });
    // 入力して描き直したら、広げた大きさを付け直す
    new MutationObserver(put).observe(host, { childList: true });
  }
  window.pvPinchReset = function () { hosts.forEach(function (h) { h._pz.apply(1); }); };
  function init() { setup(document.getElementById('pvMobile')); setup(document.getElementById('pvDesk')); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
