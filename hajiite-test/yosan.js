/* ============================================================================
 * はじいて君（見積アプリ） — 実行予算の計算（2026-12-14 ユーザー決定「①A ②A ③A ④A ⑤A」）
 * Copyright (c) 2026 エクスケアダクト. All rights reserved.
 * 社外秘。許可なく複製・改変・再配布・解析・他システムへの流用を禁じます。
 *
 * ここには原価の数字を書かない（公開のリポジトリに入るため）。見積の表（mitsu.js の結果）をもらって、その横に原価を並べる。
 *  - 実行予算＝原価表の原価＋原価用の経費。利益＝見積－実行予算。ここで何を直しても、見積の金額と原価表は変わらない
 *  - 行の原価＝（物＋取付）×数量。取付の割増（M.wari）は原価の取付費にも掛ける。手で入れた原価には掛けない
 *  - 経費（見積と同じ名前の行）＝その工事の原価の合計×原価用の率を1万円単位で切り上げ（らくらくと同じ）。法定福利費は 取付の原価×率（初めは0％）。諸経費に端数は足さない
 *  - 製作の運賃は 台数×1台いくらの原価。入れるまで「原価なし」
 *  - 原価の分からない行（nai）は、実行予算と利益に入れない。見積で決まっていない行（mi）も入れない
 *  - M.jikko（見積に控える。見積の金額には使わない）：r＝原価用の率、tan＝運賃1台の原価、te＝行ごとの手の直し {q 数量, s 物, t 取付}、kin＝経費の手の金額
 * ========================================================================== */
(function (root) {
  'use strict';
  var node = typeof module !== 'undefined' && module.exports, Mi = node ? require('./mitsu.js') : root.HajiiteMitsu, num = Mi.num;
  var GRITSU = { '消耗品雑材料費': 0, '現場調査費': 0, '場内小運搬費': 2, '運搬交通費': 3, '諸経費': 0, '法定福利費': 0 }, HOU = '法定福利費', SOTO = '別途見積';
  function kz(v) { v = num(v); return v != null && v >= 0 ? v : null; }
  function ritsuOf(d) {   // 保存してある初めの率（無ければ上の数）
    var r = {}; Mi.KEIHI.forEach(function (n) { var v = kz(d && d.r && d.r[n]); r[n] = v != null && v <= 100 ? v : GRITSU[n]; }); return { r: r, tan: kz(d && d.tan) };
  }
  function up4(v) { return Math.ceil(v / 10000 - 1e-7) * 10000 || 0; }   // 0円が「-0」にならないように
  function maru(v) { return Math.round(v + 1e-6); }
  // 面積（㎡）：らくらくの「㎡ｍ数」と同じ物だけ。角ダクトの㎡、丸の直管・フレキは 長さ×まわり（小数2けたに切り上げ）、箱・フードは 1台の面積×台数
  function menseki(x) {
    if (x.seal || x.free || x.status !== 'ok') return 0; if (x.men) return x.men.m2 * x.qty;
    if (x.unit === '㎡') return /^(角ダクト|ボックス・チャンバー|実管ダクト)工事$/.test(x.sec) ? x.qty : 0;
    var d = /^(スパイラルダクト|フレキ)工事$/.test(x.sec) && x.unit === 'm' ? num(x.g && x.g.D || x.q && x.q.s && x.q.s[0]) : 0; return d > 0 ? Math.ceil(Math.PI * d / 10 - 1e-9) / 100 * x.qty : 0;
  }
  function tsukuru(R, M) {
    var K = M.jikko || {}, rt = ritsuOf(K), te = K.te || {}, kin = K.kin || {}, sei = M.opt.use === 'sei';
    var J = { groups: [], kin: 0, gen: 0, nai: 0, naiKin: 0, mi: 0, m2: 0, neb: kz((M.sho || {}).nebiki) || 0 };
    R.groups.forEach(function (g) {
      var o = { key: g.key, name: g.name, sub: g.sub, secs: [], kin: 0, gen: 0, nai: 0, naiKin: 0, mi: 0, m2: 0 }, base = 0, tori = 0;
      g.secs.forEach(function (s) {
        var z = { name: s.name, rows: [], kin: 0, gen: 0, nai: 0, naiKin: 0 };
        s.rows.forEach(function (x) {
          var nm = x.name === '社会保険費' ? HOU : x.name, kei = s.name === '経費', y = { x: x, id: x.free ? 'f' + x.free.id : x.id, kin: x.kin, gen: 0, nai: false, mi: x.status !== 'ok', how: 'gyo' };
          if (kei && Mi.KEIHI.indexOf(nm) >= 0) {
            y.how = 'ritsu'; y.na = nm; y.id = g.key + '|' + nm; y.r = rt.r[nm]; y.hou = nm === HOU; y.base = y.hou ? tori : base; y.moto = y.hou ? maru(tori * y.r / 100) : up4(base * y.r / 100);
            var k = kz(kin[y.id]); y.teK = k != null; y.gen = y.teK ? k : y.moto;
          } else if (kei && x.jido) {   // 製作の運賃
            y.id = g.key + '|' + x.name; y.how = x.jido.how === 'dai' ? 'dai' : 'kin';
            if (y.how === 'dai') { y.tan = rt.tan; y.nai = y.tan == null && x.qty > 0; y.gen = maru((y.tan || 0) * x.qty); }
            else { var k2 = kz(kin[y.id]); y.teK = k2 != null; y.nai = k2 == null && x.kin > 0; y.gen = k2 || 0; }
          } else {
            var t = te[y.id] || {}, w = x.free ? 1 : Mi.wariOf(M, x.sec), soto = x.moji === SOTO;
            y.iS = !x.shi && !soto && !!(x.iruS || x.sei > 0); y.iT = !sei && !soto && !!(x.iruT || x.tori > 0) && !(x.teT && x.tori === 0);   // 取付に 0 と入れた行＝取付をしない
            y.mS = y.iS && x.cS != null ? x.cS : null; y.mT = y.iT && x.cT != null ? maru(x.cT * w) : null; if (y.mT != null && w !== 1) y.wari = { bai: w, moto: x.cT };
            y.hS = !x.shi && !soto && (y.iS || !!x.free || !!x.moji); y.hT = !sei && !soto && (y.iT || !!x.free || !!x.moji);   // 入れる欄を出すか
            var q = kz(t.q), a = kz(t.s), b = kz(t.t); y.teQ = q != null; y.teS = y.hS && a != null; y.teT = y.hT && b != null;
            y.q = y.teQ ? q : x.qty; y.gS = y.teS ? a : y.mS; y.gT = y.teT ? b : y.mT; y.naS = y.iS && y.gS == null; y.naT = y.iT && y.gT == null; y.soto = soto;
            y.nai = y.naS || y.naT; y.kT = maru((y.gT || 0) * y.q); y.gen = maru((y.gS || 0) * y.q) + y.kT;
          }
          if (y.mi) { y.nai = false; y.gen = 0; z.mi = 1; o.mi++; } else if (y.nai) { y.gen = 0; z.nai++; z.naiKin += y.kin; }
          y.eki = y.mi || y.nai ? null : y.kin - y.gen; z.kin += y.kin; z.gen += y.gen; if (!kei) { base += y.gen; if (!y.mi && !y.nai) tori += y.kT; o.m2 += menseki(x); } z.rows.push(y);
        });
        z.eki = z.kin - z.naiKin - z.gen; ['kin', 'gen', 'nai', 'naiKin'].forEach(function (k) { o[k] += z[k]; }); o.secs.push(z);
      });
      o.m2 = Math.round(o.m2 * 100) / 100; owari(o, 0); ['kin', 'gen', 'nai', 'naiKin', 'mi', 'm2'].forEach(function (k) { J[k] += o[k]; }); J.groups.push(o);
    });
    J.m2 = Math.round(J.m2 * 100) / 100; owari(J, J.neb); return J;
  }
  function owari(o, neb) { var a = o.kin - neb; o.eki = a - o.naiKin - o.gen; o.ritsu = ritsu(o.eki, a - o.naiKin); }
  function ritsu(e, k) { return k > 0 && e != null ? Math.round(e / k * 1000) / 10 : null; }   // 利益の率（％、小数1けた）

  var api = { tsukuru: tsukuru, ritsuOf: ritsuOf, ritsu: ritsu, menseki: menseki };
  if (node) module.exports = api; else root.HajiiteYosan = api;
})(typeof window !== 'undefined' ? window : this);

;(window.HJ_HAN = window.HJ_HAN || {})['yosan.js'] = '20261219-01t12191242';
