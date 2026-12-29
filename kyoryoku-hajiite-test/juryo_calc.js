/* はじいて君：ダクトの重さの計算。git/duct-juryo/www/calc.js（ダクト重量計算アプリ）の写し（2026-12-29）。
   ここでは直さない。元が変わったら写し直す（tests/omosa.test.js が元と同じかを確かめる） */
(function (root) {
  var module = { exports: {} };
/* ここから写し */
// ダクトの重さと支持鋼材の計算。出どころは README と「根拠」
// 国＝公共建築工事標準仕様書・公共建築設備工事標準図（機械設備工事編）令和7年版
// 値の入る言葉。画面と書類で、選んだ言語に直す（lang.js の t）。文字列として使うと日本語
const msg = (k, ...a) => ({ k, a, toString: () => k.replace(/\{(\d)\}/g, (m, i) => a[i]) });
const G = 9.80665, FE = 7.85, SUS = 7.93, ZN = 0.243;   // ZN：めっき Z18 の重さ kg/m²（両面の相当厚 0.034mm × 7.14）
const pick = (v, t) => t.find(r => v <= r[0]).slice(1);
const LOW = [[450, .5], [750, .6], [1500, .8], [2200, 1], [1e9, 1.2]], INF = 1e9;
const ANG = { 25: [25, 3, 1.12], 30: [30, 3, 1.36], 40: [40, 3, 1.83], 45: [40, 5, 2.95], 50: [50, 4, 3.06], 56: [50, 6, 4.43], 66: [65, 6, 5.91] };   // [幅, 厚, kg/m]
const FL = [[750, 25], [1500, 30], [2200, 40], [INF, 45]];
const angName = k => `L-${ANG[k][0]}×${ANG[k][0]}×${ANG[k][1]}`;
// 仕様のひな形。表はどれも [長辺（丸は直径）いくつまで, 値…]。画面の「設定」で写して直せるので、JSON にできる形だけで持つ
// jt：接合（ang アングルフランジ／cor 共板／sof スライドオン／sashi 差込み）、t・st：板厚（亜鉛・ステンレス）、fl：フランジの形鋼、rein・srein：横補強 [形鋼, 最大間隔 m]（接合部の間隔が最大間隔を超えるときだけ入る、形鋼 0＝なし）
// vr・svr：縦補強 [形鋼, 片面の本数]、hg：吊り金物、fh：共板の高さ、sof：[高さ, 板厚, 金具の板厚]、ct：差込み継手の板厚、ov：差込みの長さ、col：フランジ用カラーの長さ
const vrOf = (v, k = 45) => [[v, 0, 0], [2200, 40, 1], [INF, k, 2]], NOR = [[INF, 0, 0]];
const LR = [[750, 0, 0], [1200, 30, 1.21], [1500, 30, .925], [2200, 40, .925], [INF, 45, .925]], CR = [[450, 0, 0], [750, 25, 1.84], [900, 30, 1.23], [INF, 30, .925]], HR = [[250, 0, 0], [750, 25, .925], [1500, 30, .925], [2200, 40, .925], [INF, 45, .925]];
// ステンレス：板厚と横補強（名古屋市マニュアル 令和8年版、厨房は東京消防庁、低圧の補強は JIS A 4009 表28）。高圧は亜鉛と同じ
const LS = [[750, .5], [1500, .6], [2200, .8], [INF, 1]], SR = [[300, 0, 0], [750, 25, 2], [1500, 30, 1], [INF, 40, 1]], HT = [[450, .8], [1200, 1], [INF, 1.2]];
const BOX = { hg: FL, fl: FL }, ANGJ = { ...BOX, jt: 'ang', joint: 1.82, pitch: 3.64 }, CORJ = { ...BOX, jt: 'cor', joint: 1.75, pitch: 2, fh: 30, max: 1500 }, SOFJ = { ...BOX, jt: 'sof', joint: 1.84, pitch: 3, max: 1500 };
const LOWA = { t: LOW, st: LS, rein: LR, srein: SR, vr: vrOf(1500), svr: vrOf(1500, 40) }, LOWC = { t: LOW, st: LS, rein: CR, srein: SR, vr: NOR, svr: NOR }, HIGH = { t: HT, st: HT, rein: HR, srein: HR, vr: vrOf(1200), svr: vrOf(1200) };
// 丸。差込みは60×2、継手の板厚は表3.1.26。低圧のフランジは表3.1.28（間隔4m、カラー100mm）
const PIPE = { round: true, joint: 4, pitch: 4, hg: [[750, 25], [1000, 30], [INF, 40]], fl: [[710, 25], [1000, 30], [INF, 40]], rein: NOR, ct: [[315, .6], [710, .8], [1000, 1], [INF, 1.2]], ov: 60, col: 0 };
const PLOW = { t: [[450, .5], [710, .6], [1000, .8], [INF, 1]], st: [[560, .5], [800, .6], [1000, .8], [INF, 1]] }, ST = [[450, .8], [700, 1], [INF, 1.2]];
// 鋼板製の排煙（1.14.5(2)）：継目は溶接、フランジ L-40×40×5 を3,640以下、補強と支持も L-40×40×5 を1,820以下ごと
const PLATE = { sFl: 45, sJoint: 3.64, sPitch: 1.82, sGap: 1.82 };
const SPEC = {
  tdc: { name: '低圧 共板', ...CORJ, ...LOWC },
  ang: { name: '低圧 フランジ', ...ANGJ, ...LOWA },
  smt: { name: '排煙 共板', smoke: true, ...CORJ, ...HIGH },   // 国の仕様書に無い（角の排煙はアングルだけ）。板厚と補強は高圧、間隔は低圧の共板の値
  sma: { name: '排煙 フランジ', smoke: true, ...ANGJ, ...HIGH, ...PLATE },
  sp: { name: '低圧 差込', jt: 'sashi', ...PIPE, ...PLOW },
  spf: { name: '低圧 フランジ', jt: 'ang', ...PIPE, ...PLOW, col: 100 },
  smi: { name: '排煙 差込', smoke: true, jt: 'sashi', ...PIPE, t: ST, st: ST, pitch: 3.64, ct: [[450, 1], [INF, 1.2]] },   // 国の仕様書に無い（丸の排煙はフランジだけ）。板厚と継手の板厚は表3.1.29、補強なし
  // 排煙の丸：板厚 表3.1.29、フランジ 表3.1.30、補強 表3.1.31（同じ形鋼を 910mm 以下ごと）
  smo: { name: '排煙 フランジ', smoke: true, jt: 'ang', ...PIPE, t: ST, st: ST, joint: 1.82, pitch: 3.64, fl: [[450, 30], [700, 40], [INF, 45]], rein: [[450, 30, .91], [700, 40, .91], [INF, 45, .91]], ...PLATE },
  // ここから下は、設定の「仕様を足す」で選べるひな形
  high: { name: '高圧 フランジ', ...ANGJ, ...HIGH },
  kit: { name: '厨房排気 フランジ', ...ANGJ, ...LOWA, t: [[450, .6], [1200, .8], [1800, 1], [INF, 1.2]], st: [[450, .5], [1200, .6], [INF, .8]] },
  sof: { name: '低圧 スライドオン', ...SOFJ, ...LOWC, sof: [[450, 20, .6, 2], [INF, 20, .9, 2.3]] },
  // スライドオンの高圧：国の仕様書には無い（低圧だけ）ので JIS A 4009:2017。板厚 表5・表6、フランジ 表16・表17、補強 表26・表27。間隔1.84mは標準、吊り3mは国のスライドオンの決まり
  sh1: { name: '高圧1 スライドオン', jis: true, ...SOFJ, max: 0, ...HIGH, sof: [[750, 20, .9, 2.3], [2200, 30, 1.2, 3.2], [INF, 40, 1.5, 3.2]] },
  sh2: { name: '高圧2 スライドオン', jis: true, ...SOFJ, max: 0, ...HIGH, sof: [[1500, 30, 1.2, 3.2], [INF, 40, 1.5, 4]] },
  sph: { name: '高圧 差込', jt: 'sashi', ...PIPE, t: [[200, .5], [560, .6], [800, .8], [1000, 1], [INF, 1.2]], st: [[250, .5], [560, .6], [800, .8], [1000, 1], [INF, 1.2]] }
};
const FIRST = ['tdc', 'ang', 'smt', 'sma', 'sp', 'spf', 'smi', 'smo'], TABS = ['t', 'st', 'fl', 'rein', 'srein', 'vr', 'svr', 'hg', 'sof', 'ct'];
const get = s => typeof s === 'string' ? SPEC[s] : s;
// 画面で直した仕様を計算に使える形にする：表を小さい順に並べ、ひな形に後から増えた欄を足す
const tidy = x => { const s = JSON.parse(JSON.stringify({ ...SPEC[x.base], ...x })); for (const k of TABS) if (s[k]) s[k].sort((a, b) => a[0] - b[0]); return s; };
const STEELS = { st15: 1.5, st16: 1.6 }, canSteel = s => !!(get(s).smoke && get(s).jt === 'ang'), steelOf = (s, mat) => canSteel(s) && STEELS[mat] || 0;
const std = (s, mat) => steelOf(s, mat) ? { ...get(s), joint: get(s).sJoint, pitch: get(s).sPitch } : get(s);   // 標準の間隔
// スライドオンフランジ（表3.1.18）の重さ：国内の公表値が見つからず、海外の同じ形の物（VerroFlange VF20：高さ20・0.8mm＝0.52kg/m、金具 2.5mm＝0.038kg/個）を板厚で直した値
const VF = { 20: [.8, .52, 2.5, 9.5 / 250], 30: [1, .86, 3, 15 / 125], 40: [1.25, 1.38, 5, 13.7 / 50] };   // 高さ: [板厚, kg/m, 金具の板厚, 金具 kg/個]
const sofKg = (h, t, sus) => VF[h][1] * area(t, sus) / area(VF[h][0]);
// スパイラル直管 {板厚: kg/m}（ダクトメーカーの質量表、亜鉛めっき）
const SP = { 75: { .5: 1.4 }, 100: { .5: 1.61, .6: 1.91, .8: 2.53 }, 125: { .5: 2.01, .6: 2.39, .8: 3.16 }, 150: { .5: 2.4, .6: 2.87, .8: 3.79 }, 175: { .5: 2.8, .6: 3.35, .8: 4.42 }, 200: { .5: 3.19, .6: 3.83, .8: 5.06 }, 225: { .5: 3.6, .6: 4.31, .8: 5.69 }, 250: { .5: 4, .6: 4.79, .8: 6.33 }, 275: { .5: 4.4, .6: 5.27, .8: 6.96 },
  300: { .5: 4.8, .6: 5.75, .8: 7.59, 1: 9.73 }, 325: { .5: 5.2, .6: 6.24, .8: 8.25, 1: 10.54 }, 350: { .5: 5.6, .6: 6.72, .8: 8.87, 1: 11.35 }, 375: { .5: 6, .6: 7.2, .8: 9.5, 1: 12 }, 400: { .5: 6.4, .6: 7.7, .8: 10.16, 1: 12.98 }, 450: { .5: 7.2, .6: 8.64, .8: 11.4, 1: 14.6 }, 500: { .6: 9.95, .8: 13.14, 1: 16.22 }, 550: { .6: 10.95, .8: 14.45, 1: 17.85 }, 600: { .6: 11.95, .8: 15.76, 1: 19.4 },
  650: { .6: 12.94, .8: 17.08, 1: 21.09 }, 700: { .6: 13.79, .8: 18.39, 1: 22.71 }, 750: { .6: 14.4, .8: 19, 1: 24 }, 800: { .6: 15.4, .8: 20.32, 1: 25.96 }, 850: { .6: 16.35, .8: 21.54, 1: 27.52 }, 900: { .8: 22.8, 1: 29.21, 1.2: 35.05 }, 950: { .8: 24.05, 1: 30.76, 1.2: 36.98 }, 1000: { .8: 26.28, 1: 32.45, 1.2: 38.94 }, 1100: { 1: 35.7, 1.2: 42.84 }, 1200: { 1: 38.94, 1.2: 46.72 } };
const area = (t, sus) => sus ? t * SUS : t * FE + ZN;   // 板 1m² の重さ
// 表に無い板厚とステンレスは、いちばん近い板厚の行を、板の重さの比で直す
const spKg = (D, t, sus) => { const n = Object.keys(SP[D]).map(Number).reduce((a, b) => Math.abs(b - t) < Math.abs(a - t) ? b : a); return SP[D][n] * area(t, sus) / area(n); };
// 国の標準図 ダクト質量表 kg/m（低圧。周長 0〜4m。[保温無, 保温有＝ロックウール保温板2号＋鋼板の外装]）
const TBL = { ang: [[0, 0, 0], [1, 5, 20], [1.5, 10, 30], [2, 20, 45], [2.5, 25, 55], [3, 30, 65], [3.5, 35, 75], [4, 45, 100]],
  cor: [[0, 0, 0], [1, 6, 20], [1.5, 9, 30], [2, 13, 45], [2.5, 17, 55], [3, 26, 65], [3.5, 30, 75], [4, 34, 85]] };
// 間は直線でつなぐ。4m を超えたら 4m の値を周長に比例させる（表の外＝参考）
function table(k, p, col) { const a = TBL[k]; if (p >= 4) return a.at(-1)[col] * p / 4; const i = a.findIndex(r => r[0] > p), [x, y] = [a[i - 1], a[i]]; return x[col] + (y[col] - x[col]) * (p - x[0]) / (y[0] - x[0]); }

// 角ダクトを板・接合部・補強に分けて計算（kg/m）。はぜ・ボルト・ガスケット・リブは入らない
function parts(s, W, H, t, joint, sus) {
  const long = Math.max(W, H), p = 2 * (W + H) / 1000, m2 = area(t, sus), fs = sus ? SUS / FE : 1, o = { plate: p * m2, joint: 0, rein: 0 };
  if (s.jt === 'ang') { const [w, , kg] = ANG[pick(long, s.fl)[0]]; o.joint = fs * 2 * kg * (p + 2 * w / 1000) / joint; }
  else if (s.jt === 'sof') { const [fh, ft, ct] = pick(long, s.sof); o.joint = (2 * p * sofKg(fh, ft, sus) + fs * 8 * VF[fh][3] * ct / VF[fh][2]) / joint; }
  else o.joint = 2 * p * (s.fh + 9.5) / 1000 * m2 / joint;   // 共板フランジ 高さ＋幅9.5
  const [k, gap] = pick(long, sus ? s.srein : s.rein), n = k ? Math.ceil(joint / gap - 1e-9) - 1 : 0;
  if (n > 0) { o.rein = fs * n * ANG[k][2] * (p + 2 * ANG[k][0] / 1000) / joint; const [vk, vn] = pick(long, sus ? s.svr : s.vr); if (vk) o.rein += fs * 2 * vn * ANG[vk][2]; }   // 縦補強：長辺の両面
  o.reinName = n > 0 ? msg('{0} {1}本', angName(k), n) : msg('なし'); o.reinN = Math.max(0, n); o.calc = o.plate + o.joint + o.rein; return o;
}
// 鋼板製：板＋フランジ2枚＋補強。縦補強も同じ形鋼
function plateParts(s, q, W, H, t, joint) {
  const sp = !!s.round, k = s.sFl, kg = ANG[k][2], p = sp ? Math.PI * q.D / 1000 : 2 * (W + H) / 1000, one = kg * (p + (sp ? Math.PI : 2) * ANG[k][0] / 1000), n = Math.ceil(joint / s.sGap - 1e-9) - 1, o = { plate: p * t * FE, joint: 2 * one / joint, rein: n * one / joint };
  if (n > 0 && !sp) o.rein += 2 * kg * pick(Math.max(W, H), s.vr)[1];
  o.reinName = n > 0 ? msg('{0} {1}本', angName(k), n) : msg('なし'); o.reinN = Math.max(0, n); o.calc = o.plate + o.joint + o.rein; return o;
}
// q：{spec（ひな形の名前か、仕様そのもの）, mat, W, H, D, t, joint, ins:'no'|'rw'|'my', insT, insK, k：余剰係数} → 1m あたりの重さと内訳
function weight(q) {
  const s = std(q.spec, q.mat), steel = steelOf(q.spec, q.mat), sp = !!s.round, sus = q.mat === 'sus', st = sus ? s.st : s.t, joint = q.joint || s.joint, r = { notes: [], sp, joint, ring: sp && s.jt === 'ang', steel: !!steel }, fs = sus ? SUS / FE : 1;
  r.long = sp ? q.D : Math.max(q.W, q.H); r.p = sp ? Math.PI * q.D / 1000 : 2 * (q.W + q.H) / 1000; const t0 = steel || pick(r.long, st)[0]; r.t = q.t || t0; r.hk = steel ? s.sFl : pick(r.long, s.hg)[0]; r.tab = null; r.gap = 0; let a;
  if (s.smoke && sus) r.notes.push(msg('国の仕様では、排煙は亜鉛めっきか、1.5mm以上の鋼板です。'));
  if (s.smoke && s.jt !== 'ang') r.notes.push(sp ? msg('国の仕様書では、排煙の丸はフランジ（アングル）だけです。') : msg('国の仕様書では、排煙の角はフランジ（アングル）だけです。'));
  if (!sp) {
    // 国の表は低圧・標準の間隔の物。同じ条件で計算した重さとの差を、どの仕様にも足す（低圧の標準では「重い方」と同じになる）。板厚の境目を越えた所で、大きいダクトの方が軽くならないようにする
    const L = SPEC[steel || s.jt === 'ang' ? 'ang' : s.jt === 'sof' ? 'sof' : 'tdc'], key = s.jt === 'ang' ? 'ang' : 'cor';
    const f = (W, H, t) => { const o = steel ? plateParts(s, q, W, H, t, joint) : parts(s, W, H, t, joint, sus); o.tab = table(key, 2 * (W + H) / 1000, 1); o.duct = o.calc + Math.max(0, o.tab - parts(L, W, H, pick(Math.max(W, H), L.t)[0], L.joint).calc); return o; };
    a = f(q.W, q.H, r.t); r.tab = a.tab; r.gap = a.duct - a.calc;
    if (steel || !q.t) for (const e of new Set([450, 750, 1200, 1500, 1800, 2200, ...st.map(x => x[0])])) if (r.long > e) r.gap = Math.max(r.gap, f(Math.min(q.W, e), Math.min(q.H, e), steel ? r.t : pick(e, st)[0]).duct - a.calc);
    if (r.p > 4) r.notes.push(msg('周長が4mを超え、国の重さの表の外です。4mの値を延ばした参考の重さです。'));
    if (s.max && r.long > s.max) r.notes.push(msg('国の仕様では、共板とスライドオンは長辺1,500以下です。'));
    if (s.jis) { r.notes.push(msg('国の仕様書では、スライドオンは低圧だけです。高圧は JIS の決まりで計算しています。')); if (r.long > 1200) r.notes.push(msg('タイロッドの重さは入っていません。')); }
    if (r.long > 4 * Math.min(q.W, q.H)) r.notes.push(msg('縦横比が4を超えています（国の仕様は原則4以下）。'));
  } else if (steel) a = plateParts(s, q, 0, 0, r.t, joint);
  else {
    a = { plate: spKg(q.D, r.t, sus), rein: 0, reinName: msg('なし'), reinN: 0 }; const one = k => ANG[k][2] * Math.PI * (q.D + ANG[k][0]) / 1000 * fs;   // 輪1つの重さ（形鋼の幅の真ん中で測る）
    if (s.jt === 'ang') { const up = [.6, .8, 1, 1.2].find(x => x > r.t) || r.t; a.joint = 2 * (one(pick(q.D, s.fl)[0]) + (s.col ? r.p * (s.col + 15) / 1000 * area(up, sus) : 0)) / joint; }   // カラー：つば15mm、1番手厚い板
    else a.joint = r.p * 2 * s.ov / 1000 * area(pick(q.D, s.ct)[0], sus) / joint;
    const [k, gap] = pick(q.D, s.rein), n = k ? Math.ceil(joint / gap - 1e-9) - 1 : 0; if (n > 0) { a.rein = n * one(k) / joint; a.reinName = msg('{0} {1}本', angName(k), n); a.reinN = n; }
    a.calc = a.plate + a.joint + a.rein;
    if (sus && !s.smoke && (q.D > 1000 || r.t > .8)) r.notes.push(msg('メーカーのステンレスのスパイラルは、φ1000・板厚0.8mmまでです。'));
  }
  if (steel ? r.t < 1.5 : r.t < t0) r.notes.push(steel ? msg('国の仕様では、排煙の鋼板は1.5mm以上です。') : msg('板厚が、仕様の {0} mm より薄くなっています。', t0));
  r.plate = a.plate; r.joint_ = a.joint; r.rein = a.rein; r.reinName = a.reinName; r.reinN = a.reinN; r.calc = a.calc;
  const k = !sp && s.jt === 'ang' ? 'ang' : 'cor'; r.insT = q.ins === 'no' ? 0 : q.ins === 'my' ? q.insT : 25;
  r.ins = q.ins === 'rw' ? table(k, r.p, 2) - table(k, r.p, 1) : q.ins === 'my' ? (sp ? Math.PI * (q.D + q.insT) / 1000 : r.p + 4 * q.insT / 1000) * q.insT / 1000 * q.insK : 0;
  r.duct = r.calc + r.gap; r.w0 = r.duct + r.ins; r.w = r.w0 * (q.k || 1); return r;   // w：余剰係数を掛けた重さ（保温も含めて掛ける）
}
// 吊り：ピッチごとの重さ、吊り金物の名前、ボルト1本（ダクトの重さだけ。吊り金物の重さは入れない、ユーザー決定）
function hang(r, pitch) {
  return { load: r.w * pitch, name: angName(r.hk), bolt: r.w * pitch / 2 };
}
const INSERT = 2000 / G, MECH = 2500 / G;   // M10 の許容引抜（長期）kg：鋼製インサート・おねじ形メカニカルアンカー

// 国の標準図 形鋼振れ止め支持部材選定表 [支持質量, L, h, 形鋼, アンカー]
const CF = [[240, 500, 1000, 'L-65×65×6', 'M12×2'], [240, 500, 1500, 'L-75×75×9', 'M12×4'], [240, 1000, 1000, 'L-65×65×6', 'M12×2'], [240, 1000, 1500, 'L-75×75×9', 'M12×2'],
  [500, 500, 1000, 'L-75×75×9', 'M12×4'], [500, 500, 1500, '［-75×40×5×7', 'M16×4'], [500, 1000, 1000, 'L-75×75×9', 'M12×4'], [500, 1000, 1500, '［-75×40×5×7', 'M12×4'],
  [1000, 1000, 1000, '［-100×50×5×7.5', 'M12×4'], [1000, 1000, 1500, '［-100×50×5×7.5', 'M16×4'], [1000, 1500, 1000, '［-100×50×5×7.5', 'M12×4'], [1000, 1500, 1500, '［-100×50×5×7.5', 'M12×4'],
  [1500, 1000, 1000, '［-100×50×5×7.5', 'M16×4'], [1500, 1000, 1500, '［-125×65×6×8', 'M16×6'], [1500, 1500, 1000, '［-100×50×5×7.5', 'M16×4'], [1500, 1500, 1500, '［-125×65×6×8', 'M16×4']];
const CW = [[60, 500, 0, 'L-40×40×3', 'M12×2'], [60, 1000, 0, 'L-40×40×3', 'M12×2'], [125, 500, 0, 'L-40×40×3', 'M12×2'], [125, 1000, 0, 'L-40×40×5', 'M12×2'],
  [250, 1000, 0, 'L-50×50×6', 'M12×2'], [250, 1500, 0, 'L-60×60×5', 'M12×2'], [375, 1000, 0, 'L-60×60×5', 'M12×2'], [375, 1500, 0, 'L-65×65×6', 'M12×2']];
const V = [[240, 1000, 'L-50×50×6', 0], [240, 1500, 'L-65×65×6', 0], [500, 1000, 'L-65×65×8', 0], [500, 1500, 'L-75×75×9', 0], [1000, 1000, 'L-90×90×10', 1], [1000, 1500, 'L-90×90×13', 1], [1500, 1000, 'L-90×90×13', 2], [1500, 1500, 'L-130×130×9', 2]];
const VA = { floor: ['M10×2', 'M10×2', 'M12×2'], wall: ['M12×4', 'M12×6', 'M16×6'] };
const DF = V.map(r => [r[0], r[1], 0, r[2], VA.floor[r[3]]]), DW = V.map(r => [r[0], r[1], 0, r[2], VA.wall[r[3]]]);
// 直近上位を選ぶ。表の外は null（勝手に延ばさない）
const choose = (tab, m, L, h = 0) => { const r = tab.find(r => m <= r[0] && L <= r[1] && h <= r[2]); return r ? { m: r[0], L: r[1], h: r[2], steel: r[3], anchor: r[4] } : null; };
const TABLES = { hf: CF, hw: CW, vf: DF, vw: DW };

// 耐震なしの計算（参考）：重さだけ、地震の力は入らない。両端で支え、真ん中に集中。n＝受ける本数（縦管2本、横走り1本）、minZ＝国の普通の吊り金物より細くしないための下限
const STEEL = [[40, 3, 2.336, 3.53, 1.21], [40, 5, 3.755, 5.42, 1.91], [50, 4, 3.892, 9.06, 2.49], [50, 6, 5.644, 12.6, 3.55], [60, 4, 4.692, 16, 3.66], [60, 5, 5.802, 19.6, 4.52], [65, 6, 7.527, 29.4, 6.26], [75, 6, 8.727, 46.1, 8.47], [65, 8, 9.761, 36.8, 7.96], [90, 7, 12.22, 93, 14.2], [75, 9, 12.69, 64.4, 12.1], [90, 10, 17, 125, 19.5], [90, 13, 21.71, 156, 24.8], [130, 9, 22.74, 366, 38.7]];
// 溝形鋼 [高さ, 幅, ウェブ厚, フランジ厚, A, Ix, Zx]（JIS G 3192 の寸法。断面の値は形から積分して確かめた）。ウェブを立てて使う
const CHAN = [[75, 40, 5, 7, 8.818, 75.3, 20.1], [100, 50, 5, 7.5, 11.92, 188, 37.6], [125, 65, 6, 8, 17.11, 424, 67.8], [150, 75, 6.5, 10, 23.71, 861, 115], [200, 80, 7.5, 11, 31.33, 1950, 195]];
const FT = 235 / 1.5;   // SS400 の長期の許容曲げ応力度 N/mm²
// 重さは国の表の「支持質量」と同じくダクトの自重だけ（支持鋼材の重さは入れない、ユーザー決定）。up＝両側の立ち上がりも同じ鋼材で確かめる：
// 引張り＋曲げ。曲げは、角を溶接で固めたときに伝わる最大（両端固定の値）＋山形鋼の心のずれ
// sh＝'C' は溝形鋼。横に倒れる分、許容の力 f を 89000÷(L×高さ÷フランジの断面積) まで下げる（平成13年国交省告示第1024号）
function beam(m, L, n = 2, minZ = 0, up = false, sh = 'L') {
  const P = m / n * G;
  for (const [a, t, A, I, Z, f, name] of sh === 'C' ? CHAN.map(([h, b, tw, tf, A, I, Z]) => [h, tw, A, I, Z, Math.min(FT, 89000 * b * tf / (L * h)), `［-${h}×${b}×${tw}×${tf}`]) : STEEL.map(r => [...r, FT, `L-${r[0]}×${r[0]}×${r[1]}`])) {
    const s = P * L / 4 / (Z * 1e3), d = P * L ** 3 / 48 / 205000 / (I * 1e4), r = up ? P / 2 / (A * 100) + (P * L / 8 + P / 2 * (a - I / Z * 10)) / (Z * 1e3) : 0;
    if (Z >= minZ && s <= f && d <= L / 250 && r <= f) return { steel: name, s, d, r, Z, f, a };
  }
  return null;
}
if (typeof module !== 'undefined') module.exports = { std, FIRST, tidy, canSteel, ANG, SPEC, SP, spKg, area, TBL, table, weight, hang, choose, TABLES, beam, INSERT, FT };
/* ここまで写し */
  if (typeof window === 'undefined') root.exports = module.exports; else root.JuryoCalc = module.exports;
})(typeof window !== 'undefined' ? window : module);

;(window.HJ_HAN = window.HJ_HAN || {})['juryo_calc.js'] = 'hk20261229-08t12291627';
