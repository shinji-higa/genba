/* ============================================================================
 * はじいて君（見積アプリ） — 単価を入れてもらう Excel を作る部品（協力会社用。2026-12-26 ユーザー「新規シート吐き出して、必要なセルだけコピペしてもらい」）
 * Copyright (c) 2026 エクスケアダクト. All rights reserved.
 * 社外秘。許可なく複製・改変・再配布・解析・他システムへの流用を禁じます。
 *
 * tsukuru({ na:[{t,na,u}]（アプリの品名）, nokori:[[…]]（入らなかった行。無ければ空の表） }) → xlsx の中身（Uint8Array）
 * 色・列の幅・見出しの固定が要るので、Excel の部品（SheetJS）でなく自分で書く。作った人の名前・会社名は入れない。例の金額は作り物。
 * ========================================================================== */
(function (root) {
  'use strict';
  var MIDASHI = ['カテゴリ／種類', '品目（必ず）', '材質', '仕様・工法', 'サイズ・型番', '単位（必ず）', '製作・材料 単価', '取付 単価', '原価（仕入れ）', '取付の原価'], HABA = [24, 26, 14, 20, 18, 13, 17, 13, 16, 13], KIN = MIDASHI.slice(6);
  function esc(s) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function retsu(x) { var s = ''; x++; while (x) { s = String.fromCharCode(65 + (x - 1) % 26) + s; x = Math.floor((x - 1) / 26); } return s; }
  // 見た目：0 ふつう 1 緑の見出し 2 灰の見出し 3 字のマス 4 金額のマス 5 題 6 折り返す字 7 太字 8 折り返す緑の見出し
  var STYLE = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="4">' + ['', '<b/>', '<b/><color rgb="FFFFFFFF"/>', '<b/>'].map(function (f, i) { return '<font>' + f.replace(/<color.*/, '') + '<sz val="' + (i === 3 ? 16 : 11) + '"/>' + (f.match(/<color.*/) || [''])[0] + '<name val="游ゴシック"/></font>'; }).join('') + '</fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' + ['FF1F7A4D', 'FFE2E6EB'].map(function (c) { return '<fill><patternFill patternType="solid"><fgColor rgb="' + c + '"/></patternFill></fill>'; }).join('') + '</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>' + ['left', 'right', 'top', 'bottom'].map(function (k) { return '<' + k + ' style="thin"><color rgb="FFB4BAC2"/></' + k + '>'; }).join('') + '<diagonal/></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="9">' +
    [[0, 0, 0, 0, ''], [0, 2, 2, 1, 'horizontal="center" vertical="center"'], [0, 1, 3, 1, 'horizontal="center" vertical="center"'], [49, 0, 0, 1, 'vertical="center"'], [3, 0, 0, 1, 'horizontal="right" vertical="center"'], [0, 3, 0, 0, ''], [0, 0, 0, 0, 'wrapText="1" vertical="top"'], [0, 1, 0, 0, ''], [0, 2, 2, 1, 'horizontal="center" vertical="center" wrapText="1"']].map(function (f) { return '<xf numFmtId="' + f[0] + '" fontId="' + f[1] + '" fillId="' + f[2] + '" borderId="' + f[3] + '" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">' + (f[4] ? '<alignment ' + f[4] + '/>' : '') + '</xf>'; }).join('') + '</cellXfs></styleSheet>';
  // rows：[[ [値, 見た目], … ], …]
  function sheet(rows, o) {
    var d = rows.map(function (r, y) {
      return '<row r="' + (y + 1) + '"' + (o.taka && o.taka[y] ? ' ht="' + o.taka[y] + '" customHeight="1"' : '') + '>' + r.map(function (c, x) { if (!c) return ''; var a = ' r="' + retsu(x) + (y + 1) + '" s="' + (c[1] || 0) + '"'; return c[0] === '' || c[0] == null ? '<c' + a + '/>' : typeof c[0] === 'number' ? '<c' + a + '><v>' + c[0] + '</v></c>' : '<c' + a + ' t="inlineStr"><is><t xml:space="preserve">' + esc(c[0]) + '</t></is></c>'; }).join('') + '</row>';
    }).join('');
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"' + (o.ima ? ' tabSelected="1"' : '') + (o.sen === false ? ' showGridLines="0"' : '') + '>' + (o.tomeru ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' : '') + '</sheetView></sheetViews><cols>' + o.haba.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"' + (o.cs ? ' style="' + o.cs[i] + '"' : '') + '/>'; }).join('') + '</cols><sheetData>' + d + '</sheetData>' +
      (o.awase ? '<mergeCells count="' + o.awase.length + '">' + o.awase.map(function (m) { return '<mergeCell ref="' + m + '"/>'; }).join('') + '</mergeCells>' : '') + (o.erabu ? '<dataValidations count="1"><dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="' + o.erabu + '"><formula1>"' + KIN.join(',') + '"</formula1></dataValidation></dataValidations>' : '') + '</worksheet>';
  }
  function kakikata() {
    var r = [], t = {}, aw = [], ji = function (s, st) { r.push([[s, st || 6]]); aw.push('A' + r.length + ':J' + r.length); if (!st) t[r.length - 1] = s.length > 68 ? 40 : 21; };
    ji('単価の Excel の書き方', 5); r.push([]);
    ['1．自分の単価表から、列ごとにコピーして「一覧」のシートに貼る。全部を入れなくてよい。', '2．高さ×幅のように、サイズが縦と横に並ぶ表は「縦横」のシートに貼る。', '3．保存して、はじいて君の「自社の単価表」→「Excel を読み込む」で、このファイルを選ぶ。', '4．入れる前に、確かめる画面が出る。書いていないこと（板厚など）は、そこで聞かれる。'].forEach(function (s) { ji(s); });
    r.push([]); ji('決まり', 7);
    ['・カテゴリ／種類は「ダクト／ダンパー」「機器」のように書く（「アプリの品名」のシートと同じ書き方）。見積のどの段に出すかが決まる。自分で足した種類は「配管／冷媒管」「保温／○○」「その他／○○」「ダクト／○○」のように、カテゴリ／種類の名前で書く。', '・品目と単位、金額のどれか1つは必ず入れる。ほかの列は、分かる物だけでよい。', '・空のマス、0、「－」は「変えない」。前に入れた単価は消えない。', '・アプリにある品名は「アプリの品名」のシートで分かる。無い品名も、自社の品物としてそのまま足せる。', '・サイズは、100φ、300×200（幅×高さ）、0.5t のように書く。型番もここに書く。', '・列の順番を入れ替えても読める。見出しの行は消さない。'].forEach(function (s) { ji(s); });
    r.push([]); ji('「一覧」の例（金額は例の数字）', 7); r.push(MIDASHI.map(function (s) { return [s, 1]; }));
    [['ダクト／角ダクト', '角ダクト', '亜鉛鉄板', '共板 低圧', '0.5t', '㎡', 1000, 1000, 500, 500], ['ダクト／スパイラル', '直管', '亜鉛', '低圧', '100φ', 'm', 2000, 1000, 1000, ''], ['ダクト／ダンパー', 'VD', '鋼板', '', '300×200', '台', 3000, '', 1500, ''], ['ダクト／その他', '点検口（自社の品）', 'アルミ', '', '450角', '個', 3000, 2000, '', '']].forEach(function (l) { r.push(l.map(function (v, i) { return [v, i > 5 ? 4 : 3]; })); });
    r.push([]); ji('「縦横」の例（金額は例の数字）', 7);
    [['品名', 'VD'], ['材質', '鋼板'], ['仕様・工法', ''], ['単位', '台'], ['入れる金額', KIN[0]]].forEach(function (l) { r.push([[l[0], 2], [l[1], 3]]); }); r.push(['高さ＼幅', '200', '300', '400', '500'].map(function (s) { return [s, 1]; })); [['200', 1000, 2000, 3000, 4000], ['300', '', 3000, 4000, 5000]].forEach(function (l) { r.push(l.map(function (v, i) { return [v, i ? 4 : 2]; })); });
    return sheet(r, { haba: HABA, awase: aw, taka: t, sen: false });
  }
  function tateyoko() {
    var r = [], er = [], n, y, kara = function (st, k) { var a = []; while (k--) a.push(['', st]); return a; };
    for (n = 0; n < 5; n++) { [['品名', ''], ['材質', ''], ['仕様・工法', ''], ['単位', '台'], ['入れる金額', KIN[0]]].forEach(function (l) { r.push([[l[0], 2], [l[1], 3]]); }); er.push('B' + r.length); r.push([['高さ＼幅', 1]].concat(kara(1, 20))); for (y = 0; y < 20; y++) r.push([['', 2]].concat(kara(4, 20))); r.push([]); }
    return sheet(r, { haba: [14, 18].concat(kara(0, 19).map(function () { return 10; })), erabu: er.join(' ') });
  }
  function crc(b) { var t = crc.t, c = -1, i, k; if (!t) { t = crc.t = []; for (i = 0; i < 256; i++) { c = i; for (k = 0; k < 8; k++) c = c & 1 ? c >>> 1 ^ 0xEDB88320 : c >>> 1; t[i] = c; } c = -1; } for (i = 0; i < b.length; i++) c = c >>> 8 ^ t[(c ^ b[i]) & 255]; return (c ^ -1) >>> 0; }
  // tj：[縮めた中身, …]（無ければ縮めずに入れる）
  function zip(fs, tj) {
    var E = new TextEncoder(), out = [], ato = [], at = 0, n = 0, le = function (l) { var a = []; l.forEach(function (p) { for (var i = 0, v = p[0]; i < p[1]; i++) { a.push(v & 255); v = Math.floor(v / 256); } }); return new Uint8Array(a); }, ire = function (l, b) { l.push(b); return b.length; };
    fs.forEach(function (f, i) { var na = E.encode(f[0]), m = E.encode(f[1]), b = tj ? tj[i] : m, h = [[20, 2], [0x800, 2], [tj ? 8 : 0, 2], [0, 2], [0x21, 2], [crc(m), 4], [b.length, 4], [m.length, 4], [na.length, 2], [0, 2]], t = at; at += ire(out, le([[0x04034b50, 4]].concat(h))) + ire(out, na) + ire(out, b); n += ire(ato, le([[0x02014b50, 4], [20, 2]].concat(h, [[0, 2], [0, 2], [0, 2], [0, 4], [t, 4]]))) + ire(ato, na); });
    var all = out.concat(ato, [le([[0x06054b50, 4], [0, 2], [0, 2], [fs.length, 2], [fs.length, 2], [n, 4], [at, 4], [0, 2]])]), r = new Uint8Array(all.reduce(function (a, b) { return a + b.length; }, 0)), p = 0; all.forEach(function (b) { r.set(b, p); p += b.length; }); return r;
  }
  function tsukuru(o) {
    var nk = o.nokori, hd = MIDASHI.concat(nk ? ['入らなかったわけ', '元の場所'] : []), cs = [3, 3, 3, 3, 3, 3, 4, 4, 4, 4], S = [];
    S.push(['書き方', kakikata()]);
    S.push(['一覧', sheet([hd.map(function (s) { return [s, 1]; })].concat((nk || []).map(function (r) { return r.map(function (v, i) { return [v, i > 5 && i < 10 ? 4 : 3]; }); })), { haba: HABA.concat(nk ? [60, 22] : []), cs: cs.concat(nk ? [3, 3] : []), tomeru: true, ima: true, taka: { 0: 26 } })]);
    if (!nk) S.push(['縦横', tateyoko()]);
    S.push(['アプリの品名', sheet([['カテゴリ／種類', '品名', '単位'].map(function (s) { return [s, 1]; })].concat(o.na.map(function (n) { return [[n.c || n.t, 3], [n.na, 3], [n.u, 3]]; })), { haba: [28, 34, 10], tomeru: true })]);
    return hon(S, 1);
  }
  async function chijimu(t) { return new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); }
  // 大きい表のとき。縮めて書く（古い端末で縮められなければ、そのまま）
  async function honChijimu(S, ima) { var f = honNaka(S, ima); return typeof CompressionStream === 'undefined' ? zip(f) : zip(f, await Promise.all(f.map(function (x) { return chijimu(x[1]); }))); }
  function hon(S, ima) { return zip(honNaka(S, ima)); }
  // シート S＝[[名前, 中身, 隠すか], …] → xlsx の中のファイル。ima＝開いたときに出すシートの番号
  function honNaka(S, ima) {
    var X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', M = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
    return [['[Content_Types].xml', X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' + M + 'sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="' + M + 'styles+xml"/>' + S.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="' + M + 'worksheet+xml"/>'; }).join('') + '</Types>'],
      ['_rels/.rels', X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', X + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="' + R + '"><bookViews><workbookView activeTab="' + (ima || 0) + '"/></bookViews><sheets>' + S.map(function (s, i) { return '<sheet name="' + esc(s[0]) + '" sheetId="' + (i + 1) + '"' + (s[2] ? ' state="hidden"' : '') + ' r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>'],
      ['xl/_rels/workbook.xml.rels', X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + S.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + R + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId99" Type="' + R + '/styles" Target="styles.xml"/></Relationships>'],
      ['xl/styles.xml', STYLE]].concat(S.map(function (s, i) { return ['xl/worksheets/sheet' + (i + 1) + '.xml', s[1]]; }));
  }

  // Excel・CSV のファイル → torikomi.js に渡す形。X＝SheetJS
  function hiraku(X, buf, na) {
    var wb, csv = /\.(csv|txt)$/i.test(na), ng = [];
    if (csv) { var s; try { s = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { s = new TextDecoder('shift_jis').decode(buf); } wb = X.read(s.replace(/^\ufeff/, ''), { type: 'string', raw: true }); }
    else { try { wb = X.read(new Uint8Array(buf), { type: 'array', cellNF: true }); } catch (e) { throw new Error(/password|encrypt/i.test(e.message) ? 'パスワードがかかっています。外してから読み込んでください' : 'Excel のファイルとして開けませんでした'); } }
    var kaku = wb.Workbook && wb.Workbook.Sheets || [], l = [];
    wb.SheetNames.forEach(function (n, i) {
      if (kaku[i] && kaku[i].Hidden) { ng.push('シート「' + n + '」は、隠してあるので読んでいません'); return; }
      var sh = wb.Sheets[n], rows = [], hi = {}, ire = function (y, x, v) { while (rows.length <= y) rows.push([]); rows[y][x] = v; };
      Object.keys(sh).forEach(function (k) {
        if (k[0] === '!') return; var c = sh[k], a = X.utils.decode_cell(k), v = c.v; if (v == null || v === '') return; if (c.t === 'e') v = c.w || '#VALUE!'; if (c.t === 'b') v = '';
        if (c.t === 'n' && c.w != null) { if (c.z && X.SSF.is_date(c.z)) { hi[a.r + ',' + a.c] = 1; v = c.w; } else if (/^([φΦ][\d.,]+|[\d.,]+\s*(φ|Φ|t|T|角|A|mm|㎜))$/.test(c.w.trim())) v = c.w.replace(/,/g, '').trim(); }   // 「100φ」と見せているだけの数字は、見えているとおりに読む
        ire(a.r, a.c, v);
      });
      (sh['!merges'] || []).forEach(function (m) { if ((m.e.r - m.s.r + 1) * (m.e.c - m.s.c + 1) > 5000) return; var v = (rows[m.s.r] || [])[m.s.c]; if (v == null) return; for (var y = m.s.r; y <= m.e.r; y++) for (var x = m.s.c; x <= m.e.c; x++) ire(y, x, v); });   // つないだマスは、全部のマスに同じ字
      for (var y = 0; y < rows.length; y++) rows[y] = Array.from(rows[y]);
      l.push({ na: n, rows: rows, temp: function (y, x) { return !!hi[y + ',' + x]; } });
    });
    return { l: l, ng: ng };
  }
  var api = { sheet: sheet, hon: hon, honChijimu: honChijimu, tsukuru: tsukuru, hiraku: hiraku };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HajiiteKara = api;
})(typeof window !== 'undefined' ? window : this);

;(window.HJ_HAN = window.HJ_HAN || {})['karaxl.js'] = 'hk20270102-06t01021833';
