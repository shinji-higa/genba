/* 消耗品・フレキを画像と使い道で選ぶ（2026-12-25 ユーザー決定。新しい見た目のときだけ動く）
   ・消耗品：使い道のタイル → 写真と一言の一覧 → 入力欄（大きい写真・使い方・カタログのリンク）。名前・型式の検索もそのまま
   ・丸ダクト注文のフレキ：種類を写真のカードで選ぶ
   ・写真はフカガワ総合カタログ vol.19 から。使う許可はもらっている（2026-12-25 ユーザー）が、売る商材に入れるのは NG。社外に配る・売るときは外すか許可を取り直す
   ・一言はカタログに書いてある事だけ。品を増やすときは ITEMS に「品名」を足す（写真は 試し用URL/消耗品の画像_pack.cjs でまとめ直す） */
(function () {
  if (!document.documentElement.classList.contains('ui2')) return;
  var U = [["fh","フレキを吊る","ワイドバンド・パッチン","p235_441_165"],["ft","フレキを締める","ワンウェイバンド","p237-2"],["sp","丸ダクトを吊る・止める","ツイスト・D・Uバンド","p233-1"],["tp","テープを貼る","アルミ・ブチル・養生","p251-0"],["bs","ビス・リベットで留める","ワンタッチビス","p249-0"],["bt","ボルト・ナット・全ネジ","長ナット・座金も","p248-4"],["an","コンクリートに打つ","アンカー","p239-0"],["hg","鉄骨・デッキから吊る","吊金具・チャンネル","p228-1"],["yr","振れ・振動を止める","クロスロック・防振","p231-2"],["sl","すき間をふさぐ","シーラー・コーク","p224-0"],["gk","フランジのガスケット","空調・排煙・厨房","p221-2"],["fl","角ダクトの継ぎ目・補強","コーナー・クリップ","p207-2"],["ck","点検口・測定口","ダクトアイも","p210-0"],["sy","スプレー・養生","錆止め・塗装","p254_42_127"],["hd","厨房フードの部品","グリスフィルター","p148_42_136"]];
  var G = {"ダクト用吊バンド・縦バンド（スパイラル）":"sp","フレキ用バンド・吊り":"fh","テープ":"tp","ビス":"bs","リベット":"bs","ボルト・ナット・全ネジ":"bt","シーリング材":"sl","ガスケット":"gk","吊金具・アンカー":"hg","切断刃・スプレー・養生":"sy","ダクトパーツ":"fl","点検口":"ck","風量測定口":"ck","チャンネル・アングル":"hg","ボルト吊り金具":"hg","振れ止め金具":"yr","フード付帯品":"hd"};
  var ITEMS = {
    "ツイストバンド": {"i":"p233-0","p":233,"d":"スパイラルを吊る。下でボルトを締めるので、高い所・大口径に便利"},
    "Dバンド": {"i":"p233-1","p":233,"d":"スパイラルを吊る"},
    "2点式吊バンド": {"i":"p233-2","p":233,"d":"大口径のスパイラルを2点で吊る"},
    "Uバンド": {"i":"p233-3","p":233,"d":"スパイラルの縦管をブラケットに止める"},
    "穴あき吊バンド": {"i":"p234-2","p":234,"d":"スパイラル・フレキを吊る","u":"fh sp"},
    "ハトメバンド HTBS（ハトメ2個）": {"i":"p234-0","p":234,"d":"保温フレキを吊る。幅50で食い込みが少ない"},
    "ハトメバンド HTBT（ハトメ4個）": {"i":"p234-1","p":234,"d":"保温フレキを吊る。幅50で食い込みが少ない"},
    "ワイドバンド WB-50": {"i":"p235-0","p":235,"x":[["p235_441_165","吊ったところ"]],"d":"フレキを吊る帯。幅50で食い込みにくい"},
    "パッチンロック": {"i":"p235_60_408","p":235,"x":[["p235_315_357","① 穴に通す"],["p235_426_357","② 折り曲げて差す"],["p235_315_458","③ できあがり"]],"d":"ワイドバンドを留める。ボルト・ナットの代わり"},
    "パッチンピンク": {"i":"p235_60_604","p":235,"x":[["p235_59_730","① 通す"],["p235_173_730","② 折り曲げる"],["p235_287_730","③ できあがり"]],"d":"ワイドバンドを留める。ハトメ金具・保温フレキにも使える"},
    "パッチンフック": {"i":"p248-5","p":248,"d":"全ネジ（W3/8）にワイドバンドを掛ける。保温フレキ専用"},
    "ワンウェイバンド": {"i":"p237-2","p":237,"x":[["p237-6","締めているところ"]],"d":"保温フレキ・丸キャンバスを締めて固定。緩み止め付き","u":"ft"},
    "ワンウェイバンド（本体のみ）": {"i":"p237-5","p":237,"d":"ワンウェイバンドの金具だけ","u":"ft"},
    "アルミテープ": {"i":"p251-0","p":251,"d":"空調ダクトのシール、保温の目地"},
    "キッチンテープ": {"i":"p252-0","p":252,"d":"厨房・外部のスパイラル用。油と水に強い"},
    "ブチルシーリングテープ": {"i":"p252-1","p":252,"d":"マンションの厨房、ガスレンジの排気ダクト用"},
    "ブチルテープ（黒）": {"i":"p252-2","p":252,"d":"マンションなどの給排気ダクト用"},
    "防食テープ": {"i":"p252-3","p":252,"d":"埋設管、実管スリーブの防食"},
    "養生テープ": {"i":"p254_303_689","p":254,"d":"内装工事の養生シートの固定","u":"tp sy"},
    "アルミガラスクロステープ": {"i":"p257-5","p":257,"d":"保温の仕上げ"},
    "黒アルミテープ": {"i":"p259-4","p":259,"d":"アルミ箔の表面が黒いテープ。保温材用"},
    "ワンタッチビス": {"i":"p249-0","p":249,"d":"先がキリ。下穴なしで鉄板にねじ込む"},
    "シンワッシャー": {"i":"p249-1","p":249,"x":[["p249-3","使ったところ"]],"d":"丸座金付きのビス。フレキの固定によく使う","u":"bs ft"},
    "六角ビス": {"i":"p249-2","p":249,"d":"頭が六角。厚物用"},
    "平リベット": {"i":"p250-1","p":250,"d":"アングルフランジとダクト・キャンバスを固定"},
    "ブラインドリベット": {"i":"p250-2","p":250,"d":"径・型番を入れてください"},
    "ボルト": {"i":"p247-0","p":247},
    "ナット": {"i":"p247-1","p":247},
    "長ナット": {"i":"p247-2","p":247,"d":"全ネジどうしをつなぐ"},
    "袋ナット": {"i":"p247-3","p":247,"d":"全ネジの先の化粧など"},
    "全ネジ": {"i":"p248-4","p":248,"d":"頭のないネジ（寸切ボルト）"},
    "丸座金": {"i":"p248-6","p":248},
    "タイロット用テラー": {"i":"p248-7","p":248},
    "FKダクトシーラー": {"i":"p224-0","p":224,"d":"ダクト用シール。ニトリルゴム系・国交省仕様"},
    "ボンドハイパーコーク（防カビ剤入り）": {"i":"p224-1","p":224,"d":"シリコン系。カビに強い"},
    "ボンド変成シリコンコーク": {"i":"p224-2","p":224,"d":"変成シリコン系。防カビ剤入り"},
    "FK変成シリコン（ノズル付）": {"i":"p225-0","p":225,"d":"チューブ式。上から塗装できる"},
    "ボンド耐火目地用シーラント": {"i":"p225_60_272","p":225,"d":"耐火構造の目地（PC板・ALC板など）"},
    "ボンドウレタンコーク ノンブリード": {"i":"p225-2","p":225,"d":"ウレタン系。上から塗装できる"},
    "FKシリコンラミネート": {},
    "FGK-103 エスコ（一般空調）": {"i":"p221-2","p":221,"d":"一般空調・換気用"},
    "FGK-201 サンシールリボン AS-87（排煙）": {"i":"p222-2","p":222,"d":"排煙ダクト用。ロックウール"},
    "FGK-302 ブチルゴム系（厨房・屋外）": {"i":"p223-0","p":223,"d":"水分の多い空調・換気、屋外用。油には弱い"},
    "FGK-306 キッチン（厨房・屋外）": {"i":"p223-3","p":223,"d":"厨房・外部用。油と水に強い"},
    "FGK-401 フッ素樹脂（薬品・クリーンルーム）": {"i":"p223-6","p":223,"d":"病院・クリーンルームなど、溶剤・ガスの排気用"},
    "ハンガーアングル 両穴": {"i":"p226-0","p":226},
    "ハンガーアングル 片穴": {"i":"p226-1","p":226},
    "ハンガーチャンネル ADLHW": {"i":"p226-2","p":226},
    "スーパーつよし君（FHB-4N・H-4N）": {"i":"p228-1","p":228,"x":[["p228-1","FHB-4N"],["p228-2","H-4N"]],"d":"一般形鋼（H鋼など）に付ける吊金具"},
    "エイムS": {"i":"p228-3","p":228,"d":"一般形鋼（H鋼など）に付ける吊金具"},
    "吊金具用耐震フック": {"i":"p228-6","p":228,"d":"H鋼の幅に合わせて切って使う（W3/8）","u":"hg"},
    "デッキ用吊金具": {"i":"p229-0","p":229,"x":[["p229-0","F-N"],["p229-6","H-SF"],["p229-4","I-U"],["p229-3","L"]],"d":"フラットデッキに押し込み、吊りボルト（W3/8）をねじ込む"},
    "C金具": {"i":"p230-2","p":230,"d":"軽量フレキ・小径スパイラル・冷媒管を吊る","u":"hg sp fh"},
    "LGハンガー": {"i":"p230-1","p":230,"d":"C型チャンネル・リップ溝に使う"},
    "ねじ込みT足": {"i":"p230-0","p":230,"d":"木造用。ビスで木材に固定"},
    "ハンガーピース": {"i":"p231-0","p":231,"d":"チャンバーボックスなどに付けて吊る"},
    "防振ハンガー": {"i":"p231-5","p":231,"d":"全ネジの途中や端に付けて、ファンの振動を伝えにくくする","u":"yr"},
    "振れ止め金具": {"i":"p231-2","p":231,"x":[["p231-4","NF-1"],["p231-2","NT1-S"],["p231-3","NT1-W"]],"d":"吊ボルト・丸鋼の振れ止め","u":"yr"},
    "ユニコンアンカー": {"i":"p239-0","p":239,"d":"めねじ。内部コーンを打ち込む","u":"an"},
    "ルーティアンカー": {"i":"p241-0","p":241,"d":"おねじ。芯棒を打ち込む","u":"an"},
    "ビッグワン": {"i":"p243-0","p":243,"d":"ウェッジ式。締め付けて固定","u":"an"},
    "クイックワン R-NUT": {"i":"p245-3","p":245,"d":"懸垂物用。R-NUTの短いタイプ","u":"an"},
    "QCアンカー": {"i":"p246-0","p":246,"d":"インパクトで締めるだけ","u":"an"},
    "ラッカースプレーJ": {"i":"p254_42_127","p":254,"d":"つや消し黒＝ダクト内部、シルバー＝外部の仕上げ"},
    "マザックススプレー": {"i":"p254_303_127","p":254,"d":"設備・鉄骨・配管などの補修、塗り替えの下塗り"},
    "ライフ錆止21": {"i":"p254_42_280","p":254,"d":"鉄骨の補修塗り。ラッカー系の上塗りはできない"},
    "リムーバースプレー 2WAY": {"i":"p254_303_280","p":254,"d":"ロール成型機に付いた亜鉛カスを取る"},
    "ラスタージンクスプレー（亜鉛めっき補修）": {"i":"p254_42_450","p":254,"d":"亜鉛めっきの溶接跡・切断面・キズの錆止め"},
    "養生フィルム TF-200B": {"i":"p254_42_689","p":254,"d":"ステンレスのキズ防止、クリーンルームのダクトのほこり防止"},
    "イージーコーナー": {"i":"p207-2","p":207,"d":"共板フランジの四隅。長穴で穴合わせが簡単"},
    "内共コーナー": {"i":"p207-8","p":207,"d":"内共板フランジ用"},
    "シャープコーナー Bタイプ": {"i":"p207-3","p":207,"d":"共板フランジの四隅。スタンダード（シノ穴付）"},
    "穴なしコーナー": {"i":"p207-7","p":207,"d":"補強フランジ用"},
    "短尺コーナー": {"i":"p207-4","p":207,"d":"150角以下の小さい共板ダクト用"},
    "ダンパーコーナー": {"i":"p207-5","p":207,"d":"共板式ダンパー、t1.6の厚物ダクト用"},
    "Lクリップ（S）": {"i":"p208_42_156","p":208,"d":"共板フランジをつなぐ。板厚 t0.5〜0.6"},
    "Lクリップ（M）": {"i":"p208_212_156","p":208,"d":"共板フランジをつなぐ。板厚 t0.8〜1.0"},
    "ニュークリップ": {},
    "Lクリップ（L）": {"i":"p208_382_156","p":208,"d":"共板フランジをつなぐ。板厚 t1.2"},
    "Lクリップ（補強付）": {"i":"p208_42_305","p":208,"d":"共板フランジをつなぐ。補強付き"},
    "Cクリップ": {"i":"p208_296_305","p":208,"d":"共板フランジをつなぐ"},
    "ボルトクリップⅡ": {"i":"p208_424_331","p":208,"d":"Lクリップより強く締めたいとき"},
    "TFD補強フランジ": {"i":"p209-5","p":209,"d":"ダクトの中間の補強"},
    "ワンタッチフランジ": {"i":"p209-5","p":209,"d":"現場でL寸を合わせるときのフランジ（TFD補強フランジ）。リベットかビスで留める"},
    "補強板": {"i":"p209-2","p":209,"d":"共板フランジの内側に付けて補強"},
    "ガイドベーン": {"i":"p209-7","p":209,"d":"エルボの中の案内羽根"},
    "ガイド枠": {"i":"p209-7","p":209,"d":"ガイドベーンを付ける枠"},
    "点検口 ゼットドア FADタイプ": {"i":"p210-0","p":210,"d":"ダクト・空調機の点検口。亜鉛めっき鋼板"},
    "FAD用 保温枠": {"i":"p211-0","p":211},
    "点検口 Sタイプ（ダクト型）": {"i":"p213-1","p":213},
    "キッチンチェック（厨房排気ダクト用）": {"i":"p214-0","p":214,"d":"厨房排気ダクトの点検口。屋内専用・保温不要"},
    "丸ダクト用点検口 FADB503 フランジ付": {"i":"p215-1","p":215},
    "丸ダクト用点検口 QAD": {"i":"p215-0","p":215,"d":"丸ダクト用。レバーで着脱"},
    "QAD専用ニップル": {"i":"p215-2","p":215},
    "METU 丸ダクト用点検窓": {"i":"p215-4","p":215,"d":"丸ダクト用。2枚の板で挟む"},
    "ダクトアイ（直立型）": {"i":"p216-2","p":216,"d":"風量・風速・温度などの測定口"},
    "ダクトアイ（円錐型）": {"i":"p216-0","p":216,"d":"測定口。ビスが打ちやすい円錐形"},
    "ダクトアイ用アダプター": {"i":"p217-0","p":217,"d":"ダクトアイに付けるアダプター"},
    "ダクトアイベース DEB-1": {"i":"p217-1","p":217},
    "マウントアングル MA-60Z": {},
    "スーパーチャンネルY型": {},
    "スーパーアングルY型": {},
    "アングルコーナー LAK": {},
    "チャンネル吊り金具（ワンタッチ）SCK": {"i":"p227-1","p":227,"d":"C型チャンネルを吊る。ワンタッチで仮止め"},
    "チャンネル交差固定金具 SCX": {"i":"p227-3","p":227,"d":"チャンネルどうしを交差して固定"},
    "アングル吊り金具 SCA": {"i":"p227-0","p":227,"d":"アングルを吊る。ワンタッチで仮止め"},
    "チャンネル中間吊り金具 SCC": {"i":"p227-2","p":227,"d":"チャンネルの途中を吊りボルトに固定"},
    "チャンネル吊り金具 SCK-W": {},
    "チャンネルガイド SCK-L": {},
    "中ナット SCN": {},
    "ボルト吊り金具（コンパクト）SHBN-S": {},
    "ボルト吊り金具 SHBN-1L": {},
    "ボルト吊り金具（振り金具付）SHBN": {},
    "SHB補強金具 HL": {},
    "SHB補強金具 HN": {},
    "SHB補強金具 ML（溝形鋼・等辺山形鋼用）": {},
    "クロスロック Vタイプ": {"i":"p231-1","p":231},
    "クロスロック Dタイプ": {"i":"p231-11","p":231},
    "クロスロック ボルト固定式キット": {},
    "クロスロック ボルト固定式Cタイプ": {},
    "クロスロック ボルト固定式Cタイプ（2方向）": {},
    "クロスロック ボルト固定式Eタイプ": {},
    "室内機揺れ軽減部材": {},
    "クロスロック Aタイプ": {},
    "クロスロック Bタイプ": {},
    "クロスロック Xタイプ": {},
    "クロスロック Wタイプ": {},
    "振れ軽減機能付き防振吊り金具 BGK": {},
    "グリスフィルター": {"i":"p148_42_136","p":148,"d":"写真はフカガワ S型（片面）"},
    "ハイガード": {},
    /* ここから「ふだん出していない品」（2026-12-29） */
    "パッチンアンカー": {"i":"p238_43_143","p":238,"x":[["p238_286_100","①"],["p238_417_100","②"],["p238_286_210","③"],["p238_417_210","④ できあがり"]],"d":"全ネジの代わりに、保温フレキを吊る。3/8ショートアンカーとワイドバンドを使う"},
    "B型バンド": {"i":"p236-0","p":236,"d":"フレキ・保温フレキを締める。プラスドライバーで固定"},
    "ハイホース用B型バンド": {"i":"p236-0","p":236,"d":"保温フレキを締める。プラスドライバーで固定"},
    "ワイヤーバンド": {"i":"p236-1","p":236,"d":"ワイヤー2本の輪。使い道はB型バンドと同じ"},
    "スピーディバンドⅢ（バンド付き）": {"i":"p237_104_296","p":237,"x":[["p237_456_295","締めているところ"]],"d":"フレキ・保温フレキを締める。スピーディバンドⅡにバンドが付いた物"},
    "スピーディバンドⅡ（金具のみ）": {"i":"p237-0","p":237,"x":[["p237_456_120","締めているところ"]],"d":"スチール締めバンド用の金具。インパクトドライバーで締める"},
    "スチール締めバンド": {"i":"p236_44_526","p":236,"x":[["p236_42_723","①"],["p236_142_723","②"],["p236_241_723","③"],["p236_340_723","④ できあがり"]],"d":"保温フレキなどのつなぎ目を締める。t0.4、長さ100m"},
    "バンドシール": {"i":"p236_376_515","p":236,"x":[["p236_42_723","①"],["p236_142_723","②"],["p236_241_723","③"],["p236_340_723","④ できあがり"]],"d":"スチール締めバンドを留める"},
    "ダクトテープ": {"i":"p251_62_665","p":251,"d":"手で切れる。重ね貼りできて、縦に裂けにくい"},
    "アルミクラフトテープ": {"i":"p257-0","p":257,"d":"保温加工の仕上げ"},
    "丸リベット": {"i":"p250_80_164","p":250,"x":[["p250_308_128","使ったところ"],["p250_424_128","使ったところ"]],"d":"ダクトとフランジを固定する。アングルフランジとダクト・キャンバスにも"},
    "シャーピーシリコーンS パウチ": {"i":"p225-3","p":225,"d":"窓枠のガラス・浴槽・流し台の取付けと補修。塗装はできない"},
    "FGK-101 クロロプレン（一般空調）": {"i":"p221-0","p":221,"d":"1mの板状のゴムスポンジ。100℃以下"},
    "FGK-107 HFTダクト（一般空調・プール）": {"i":"p221-3","p":221,"d":"一般空調・プールの換気用。酸やアルカリに強い。100℃以下"},
    "FGK-109 アクティヴ AG-14（一般空調）": {"i":"p221-1","p":221,"d":"一般空調・換気用。FGK-111より安い。油に強い。100℃以下"},
    "FGK-111 アクティヴ AG-02（一般空調）": {"i":"p222-0","p":222,"d":"一般空調・換気用。巻き乱れが少ない。80℃以下"},
    "FGK-203 アクティヴロック AS-97AR（排煙）": {"i":"p222-3","p":222,"d":"排煙用。FGK-201より繊維が飛び散りにくい。150℃以下"},
    "FGK-205 ガラスリボンテープ（排煙・一般）": {"i":"p222-1","p":222,"d":"一般空調・換気・排煙のアングルフランジ用。150℃以下"},
    "FGK-403 シリコンゴム系（高温厨房・薬品）": {"i":"p223-9","p":223,"d":"中華料理など高温の厨房用。標準は粘着なし。200℃以下"},
    "ルーティセット": {"i":"p240_44_187","p":240,"d":"コンクリートに打つおねじのアンカー。打込棒で固め、ナットを締める"},
    "切断砥石 きれもの君Ⅱ A30P81": {"i":"p253_94_147","p":253,"d":"10枚ずつ袋入り"},
    "チップソー替刃（スパイラル切断用）": {"i":"p253_94_419","p":253,"d":"スパイラル切断専用。鉄・ステンレス兼用"},
    "カットマン（スパイラル切断用）": {"i":"p253_94_631","p":253,"d":"スパイラル切断専用"},
    "グラスウールボード": {"i":"p256_44_138","p":256,"d":"板の保温材。不燃材料"},
    "グラスウールロール ALK付": {"i":"p256_305_138","p":256,"d":"巻いた保温材（ALK付）。不燃材料"},
    "マイティロール": {"i":"p256_44_316","p":256,"d":"巻いた保温材（ALK付）。40k以上。不燃材料"},
    "ATピン": {"i":"p256_356_537","p":256,"d":"ATウェルダー機専用のピン"},
    "スピンドルピン": {"i":"p257_62_121","p":257,"d":"ダクトなどに保温材を付ける接着金具"},
    "スプレーのり JET1": {"i":"p257_325_121","p":257,"d":"断熱材・吸音材・透湿防水シートなどを貼る"},
    "亀甲金網": {"i":"p257_62_444","p":257,"d":"ダクトに付けた保温材を押さえる金網"},
    "セラカバーS": {"i":"p257_62_614","p":257,"x":[["p257_231_629","90°エルボ用"],["p257_401_629","45°エルボ用"]],"d":"マンションの厨房排気ダクト用の防火材。不燃認定"},
    "発泡ゴム保温材（FEF・アーマフレックス・エアロフレックス）": {"i":"p262_44_249","p":262,"x":[["p258_298_163","使ったところ"]],"d":"ゴムの保温材。曲面になじみ、カッターで切れる（写真はエアロフレックス）"},
    "しめ太郎": {"i":"p206-0","p":206},
    "はめ太郎": {"i":"p206-1","p":206},
    "メイトコーナー": {"i":"p207_237_534","p":207,"d":"メイトフランジ（スライドオン工法）用"},
    "TFD-22コーナー": {"i":"p207_410_534","p":207,"d":"高さ22mmの共板フランジ専用。造船ダクトなど"},
    "＠クリップ（えぇクリップ）": {"i":"p208_172_336","p":208,"d":"共板フランジをつなぐ。落ちにくい形"},
    "ハンドクリッパー": {"i":"p208_44_679","p":208,"x":[["p208_44_679","丸型"],["p208_219_679","TKタイプ"],["p208_393_679","下フック式"]],"d":"クリップの取付工具。丸型・TKタイプ・下フック式"},
    "ナロークリッパー": {"i":"p209_62_124","p":209},
    "両口ナロークリッパー": {"i":"p209_325_124","p":209},
    "メイトフランジ": {"i":"p209_410_340","p":209,"d":"スライドオン工法用。角はメイトコーナー、留めるのはボルトクリップⅡ"},
    "点検口 SDタイプ": {"i":"p212_44_155","p":212,"x":[["p212_43_452","鍵付（オプション）"]]},
    "SD用 保温枠": {"i":"p213_62_141","p":213},
    "METU 溝ゴム U01": {"p":215,"d":"10m／袋"},
    "METU ケーブル U02": {"p":215,"d":"10本／袋"}
  };
  var FLEX = {
    "ACフレキ（保温消音フレキ）": {"d":"保温・消音。外はポリエチレンフィルム、中はグラスウール","i":"p82-0","p":82},
    "SLフレキ（保温消音フレキ・内面ポリ）": {"d":"保温（GW25mm）。外はポリプロピレン、内面フィルムで湿気が入りにくい。高圧1（+1000Pa）まで","i":"sl"},
    "SL-Aフレキ（保温消音フレキ・外面アルミ）": {"d":"SLの外側がアルミ張り。保温（GW25mm）。高圧1（+1000Pa）まで","i":"sla"},
    "アルミフレキ2重": {"d":"アルミ2重。ネオフレキの3倍以上の強度。伸縮する","i":"p70-1","p":70},
    "マイルズフレキ（鉄）": {"d":"鉄（電気亜鉛めっき）。熱に強い。伸縮する","i":"p70-2","p":70},
    "ステンレスフレキ": {"d":"ステンレス。熱に強い。伸び縮みしない","i":"p70-3","p":70},
    "FKワイヤーフレキ": {"d":"アルミ箔＋樹脂フィルム、中に鋼線。不燃認定品。一般空調換気用","i":"fkw"},
    "STフレキ": {"d":"樹脂＋鋼線。高耐圧。空調・集塵の排気","i":"p74-0","p":74},
    "硬質フレキ": {"d":"樹脂。P型＝標準（スポット用）、BR型＝断熱付き（結露防止）","i":"p75-0","p":75,"x":[["p75-0","P型"],["p75-1","BR型"],["p76-0","化粧リング"],["p76-3","シャッター"],["p76-2","ルーバー"]]}
  };

  var CATALOG = 'https://www.ductnet.com/catalog/vol19/HTML5/index.html#page=';
  var $ = function (id) { return document.getElementById(id); };
  var e = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  // 探すとき：全角半角・大文字小文字・ひらがなカタカナの違いを気にしない
  var norm = function (s) { return String(s || '').normalize('NFKC').toLowerCase().replace(/[\u3041-\u3096]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) + 96); }).replace(/[\s\-・]/g, ''); };
  // 写真はログインした人だけが受け取れる置き場（Cloud Storage の catalog/）にまとめて1つ（小・大）で置いてある。受け取りはポータルの画面（index.html の catPack）がする（2026-12-25 ユーザー「ログインした人だけが見られる形に変えて」）
  var MAP = {}, asked = {};
  function fill() { [].forEach.call(document.querySelectorAll('img[data-ck]'), function (i) { var m = MAP[i.dataset.big ? 1 : 0]; if (!m) return; i.src = m[i.dataset.ck] || ''; i.removeAttribute('data-ck'); }); }
  function ask(big) {
    var b = big ? 1 : 0; if (MAP[b] || asked[b]) return; asked[b] = true;
    var f = null; try { f = window.parent.catPack; } catch (x) {}
    (f ? f(!!big) : Promise.reject()).then(function (m) { MAP[b] = m; fill(); }).catch(function () { asked[b] = false; [].forEach.call(document.querySelectorAll('img[data-ck]'), function (i) { if ((i.dataset.big ? 1 : 0) === b) i.classList.add('ng'); }); });
  }
  function img(k, big, cls) {
    var m = MAP[big ? 1 : 0]; if (!m) ask(big);
    return '<img class="' + (cls || '') + '" ' + (m ? 'src="' + (m[k] || '') + '"' : 'data-ck="' + k + '"' + (big ? ' data-big="1"' : '')) + ' alt="" decoding="async" onerror="this.classList.add(\'ng\')">';
  }
  function photo(c, text) {   // 入力欄の上に出す大きい写真
    return '<div class="cat-ph">' + (c.i ? img(c.i, true, 'cat-big') : '<div class="cat-none">写真はありません</div>') + (text ? '<p>' + e(text) + '</p>' : '') +
      (c.x ? '<div class="cat-x">' + c.x.map(function (x) { return '<figure>' + img(x[0]) + '<figcaption>' + e(x[1]) + '</figcaption></figure>'; }).join('') + '</div>' : '') +
      (c.p ? '<a href="' + CATALOG + c.p + '" target="_blank" rel="noopener">カタログ p.' + c.p + ' を開く</a>' : '') + '</div>';
  }

  /* ===== 材質 → 使い方 → サイズ をボタンで選ぶ（2026-12-26 ユーザー決定「案1」） =====
     注文に入る値（材質・仕様の字）は CONS のまま。ここで変えるのは見せ方だけ */
  var SUB = { 'ステンレス': 'SUS', 'ドブ': '溶融亜鉛', '溶融亜鉛': 'ドブ' };
  // 型と材質が1つの字になっている品（アンカー類）。[材質, 使い方, 使い方の小さい字]
  var TYPE = {
    'UC Wねじ ユニクロ': ['ユニクロ'], 'UC Mねじ クロメート': ['クロメート'], 'UCS Wねじ ステンレス': ['ステンレス'],
    'C Mねじ 三価クロメート': ['三価クロメート'], 'C Wねじ 三価クロメート': ['三価クロメート'], 'SC Mねじ ステンレス': ['ステンレス'], 'SC Wねじ ステンレス': ['ステンレス'],
    'B Mねじ クロメート': ['クロメート'], 'B Wねじ クロメート': ['クロメート'], 'BS Mねじ ステンレス': ['ステンレス'],
    'BG ユニクロ': ['ユニクロ', 'ふつう', 'BG'], 'BGS ステンレス': ['ステンレス', 'ふつう', 'BGS'], 'BG-D 溶融亜鉛': ['溶融亜鉛', 'ふつう', 'BG-D'],
    'BGL 懸垂物用 ユニクロ': ['ユニクロ', '吊り用', '懸垂物用 BGL'], 'BGSL 懸垂物用 ステンレス': ['ステンレス', '吊り用', '懸垂物用 BGSL'], 'BGL-D 懸垂物用 溶融亜鉛': ['溶融亜鉛', '吊り用', '懸垂物用 BGL-D'],
    'BGR R-NUT ユニクロ': ['ユニクロ', 'R-NUT', 'BGR'],
    'QC ユニクロ': ['ユニクロ'], 'SQC ステンレス': ['ステンレス']
  };
  // 材質が仕様の字の中に入っている品。[材質, 大きい字, 小さい字]（カタログ p.234 で確かめた）
  var SPEC = { '穴あき吊バンド': { l: '厚み・形・長さ', v: {
    'B5-60C（t0.5 ストレート 60m）': ['亜鉛', 't0.5 まっすぐ', '60m　B5-60C'], 'B5-30M（t0.5 波形 30m）': ['亜鉛', 't0.5 波形', '30m　B5-30M'],
    'B6-30C（t0.6 ストレート 30m）': ['亜鉛', 't0.6 まっすぐ', '30m　B6-30C'], 'B6-30M（t0.6 波形 30m）': ['亜鉛', 't0.6 波形', '30m　B6-30M'],
    'B6-30CKN（クギ穴なし 30m）': ['亜鉛', 't0.6 クギ穴なし', '30m　B6-30CKN'], 'B8-30C（t0.8 ストレート 30m）': ['亜鉛', 't0.8 まっすぐ', '30m　B8-30C'],
    'B8-60（t0.8 60m）': ['亜鉛', 't0.8 まっすぐ', '60m　B8-60'], 'B8-30M（t0.8 波形 30m）': ['亜鉛', 't0.8 波形', '30m　B8-30M'],
    'B6-30CS（ステンレス 30m）': ['ステンレス', 't0.6 まっすぐ', '30m　B6-30CS'], 'B6-30KZ（黒ZAM 30m）': ['黒ZAM', 't0.6 まっすぐ', '30m　B6-30KZ'] } } };
  var LONG = /^(ボルト|全ネジ|ユニコンアンカー|ルーティアンカー|ルーティセット|ビッグワン)$/;   // 字が「太さ×長さ」の品
  // 字の幅（半角1・全角2）でボタンの列の数を決める。k＝途中で折れると読みにくい「W3/8×1000」のような続きの字の長さ
  var wid = function (s) { return [].reduce.call(String(s || ''), function (a, c) { return a + (/[ -~φ×]/.test(c) ? 1 : 2); }, 0); };
  function grid(list) {   // list：[{ b:大きい字, s:小さい字, on, js, h:見出し }]
    var n = Math.max.apply(null, list.map(function (x) { return Math.max(wid(x.b), wid(x.s) * 0.78); })), k = Math.max.apply(null, list.map(function (x) { return Math.max.apply(null, (x.b.match(/[!-~×φ]+/g) || ['']).map(wid)); })), c = k > 12 || n > 18 ? 1 : k > 7 || n > 11 ? 2 : n > 4 ? 3 : 4, h = '', now = null, open = false;
    list.forEach(function (x) {
      if (!open || (x.h && x.h !== now)) { h += (open ? '</div>' : '') + (x.h ? '<div class="cat-mh">' + e(x.h) + '</div>' : '') + '<div class="cat-m c' + c + '">'; open = true; now = x.h; }
      h += '<button type="button" class="' + (x.on ? 'on' : '') + '" aria-pressed="' + !!x.on + '" onclick="' + e(x.js) + '"><b>' + e(x.b) + '</b>' + (x.s ? '<small>' + e(x.s) + '</small>' : '') + '</button>';
    });
    return h + '</div>';
  }
  var fg = function (label, list) { return '<div class="fg cat-mg"><span class="lbl">' + e(label) + '</span>' + grid(list) + '</div>'; };
  // 描き直しても、見ていた所と選んだボタンを保つ
  function keep(run) {
    var s = document.querySelector('#editorBg .sheet-b'), t = s ? s.scrollTop : 0, f = [].indexOf.call(document.querySelectorAll('#edForm button'), document.activeElement);
    run(); if (s) s.scrollTop = t;
    if (f >= 0) { var b = document.querySelectorAll('#edForm button')[f]; if (b) b.focus({ preventScroll: true }); }
  }

  /* ===== 消耗品 ===== */
  if (window.CONS && window.renderPick) {
    var use = '', oldOpen = window.openPicker, oldEd = window.openEditor, oldPick = window.renderPick;
    var usesOf = function (g, p) { var c = ITEMS[p.n]; return c && c.u ? c.u.split(' ') : [G[g.g] || '']; };
    var row = function (x) {
      var c = ITEMS[x.p.n] || {}, sub = c.d || x.p.d || '';
      return '<button type="button" class="cat-row" onclick="pickCons(' + x.gi + ',' + x.pi + ')">' + (c.i ? img(c.i) : '<span class="cat-none">写真なし</span>') + '<span class="b"><b>' + e(x.p.n) + '</b>' + (sub ? '<small>' + e(sub) + '</small>' : '') + '</span></button>';
    };
    /* お気に入り（2026-12-28 ユーザー決定：品名とサイズまで・自分だけ）。☆は入力欄の「決定」の横、並ぶのは選ぶ画面のいちばん上。保存はポータルの画面（index.html の consFavs） */
    var FAV = {}, FH = null, favAll = false, FMAX = 100, FTOP = 6; try { FH = window.parent !== window && window.parent.consFavs || null; } catch (x) {}
    var favKey = function (it) { return [it.g, it.n, it.maker, it.name, it.mat, it.spec].map(function (v) { return String(v || '').trim(); }).join('|'); };
    var favs = function () { return Object.keys(FAV).map(function (k) { return { k: k, v: FAV[k] }; }).sort(function (a, b) { return (a.v.at || 0) - (b.v.at || 0); }); };
    var favGet = function () { return FH ? FH.load().then(function (m) { FAV = m || {}; }).catch(function () {}) : Promise.resolve(); };
    var favSet = function (it, on) {
      var k = favKey(it); if (on && !FAV[k] && Object.keys(FAV).length >= FMAX) { toast('お気に入りは' + FMAX + '品までです'); return false; }
      if (on) FAV[k] = { g: it.g, n: it.n, free: !!it.free, maker: it.maker || '', name: it.name || '', mat: it.mat || '', spec: it.spec || '', unit: it.unit || '', at: it.at || Date.now() }; else delete FAV[k];
      FH.set(k, on ? FAV[k] : null); return true;
    };
    var favBtn = function () { var b = $('edFav'); if (!b || !ED) return; var on = !!FAV[favKey(ED.it)]; b.textContent = (on ? '★' : '☆') + ' お気に入り'; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
    window.catFav = function (i) {   // 並んだ品を押した：サイズまで入った入力欄を開く（あとは数だけ）
      var v = favShown[i].v; closeSheet('pickerBg');
      ED = { it: { id: uid(), g: v.g, n: v.n, free: !!v.free, maker: v.maker, name: v.name, mat: v.mat, spec: v.spec, qty: 1, unit: v.unit, memo: '' }, index: -1 }; fitUnit(); window.openEditor();
    };
    window.catFavOff = function (i, b) {   // 並んだ品の★：外す。押しまちがいは、もう一度押せば戻る（次に開くまで並べておく）
      var v = favShown[i].v, on = !FAV[favKey(v)]; if (!favSet(v, on)) return; b.textContent = on ? '★' : '☆'; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); toast(on ? 'お気に入りに戻しました' : 'お気に入りから外しました');
    };
    window.catFavAll = function () { favAll = true; window.renderPick(); };
    var favShown = [], favHtml = function () {
      if (!FH) return ''; favShown = favs(); var n = favShown.length, l = favAll || n <= FTOP + 1 ? favShown : favShown.slice(0, FTOP);
      return '<div class="cat-t">★ お気に入り</div>' + (n ? '<div class="cat-l cat-fl">' + l.map(function (x, i) {
        var v = x.v, c = ITEMS[v.n] || {}, s = [v.mat, v.spec].filter(Boolean).join('　');
        return '<div class="cat-fv"><button type="button" class="cat-row" onclick="catFav(' + i + ')">' + (c.i ? img(c.i) : '<span class="cat-none">写真なし</span>') + '<span class="b"><b>' + e(v.free ? [v.maker, v.name].filter(Boolean).join('　') : v.n) + '</b>' + (s ? '<small>' + e(s) + '</small>' : '') + '</span></button><button type="button" class="cat-st on" aria-pressed="true" aria-label="お気に入りから外す" onclick="catFavOff(' + i + ',this)">★</button></div>';
      }).join('') + '</div>' + (l.length < n ? '<button type="button" class="btn btn-sub cat-fa" onclick="catFavAll()">ほかの ' + (n - l.length) + ' 品も出す</button>' : '') : '<p class="cat-fn">サイズを選ぶ画面の「☆ お気に入り」を押すと、ここに並びます。</p>');
    };
    if (FH) {
      $('edOk').insertAdjacentHTML('beforebegin', '<button type="button" class="btn btn-sub cat-fb" id="edFav"></button>');
      $('edFav').onclick = function () {
        var it = ED.it, on = !FAV[favKey(it)]; if (on && it.free && !String(it.name || '').trim()) { toast('品名を入れてください'); return; }
        if (favSet(it, on)) { favBtn(); toast(on ? 'お気に入りに入れました' : 'お気に入りから外しました'); }
      };
      $('edForm').addEventListener('input', favBtn); favGet();
    }
    window.catUse = function (u) { use = u; $('consFind').value = ''; window.renderPick(); document.querySelector('#pickerBg .sheet-b').scrollTop = 0; };
    window.catFree = function () { var gi = CONS.findIndex(function (g) { return g.g === 'フリー入力'; }); pickCons(gi, 0); };
    window.catOther = function () { use = '*'; PICK_G = 'その他'; PICK_S = ''; window.renderSub(); window.renderPick(); document.querySelector('#pickerBg .sheet-b').scrollTop = 0; };
    window.renderPick = function () {
      var q = norm($('consFind').value), back = '<div class="cat-h"><button type="button" class="btn btn-sub" onclick="catUse(\'\')">← 使い道へ戻る</button>';
      $('consTabs').style.display = 'none';
      if (use === '*') {   // ふだん出していない品（今までの「その他」）
        PICK_G = 'その他'; var h = '';
        CONS.forEach(function (g, gi) {   // 分類ごとに、写真と一言の一覧（2026-12-29 ユーザー指示。前は文字だけ）
          if (PICK_S && g.g !== PICK_S) return;
          var l = []; g.list.forEach(function (p, pi) { if (p.old || HIDE.indexOf(p.n) < 0 || (q && norm(g.g + p.n + (p.d || '') + ((ITEMS[p.n] || {}).d || '') + (p.s || []).join(' ') + (p.mats || []).map(function (m) { return m.m + ' ' + m.s.join(' '); }).join(' ')).indexOf(q) < 0)) return; l.push({ p: p, gi: gi, pi: pi }); });
          if (l.length) h += '<div class="cat-t">' + e(g.g) + '</div><div class="cat-l">' + l.map(row).join('') + '</div>';
        });
        $('consPick').innerHTML = back + '<b>ふだん出していない品</b></div>' + (h || '<div class="empty">見つかりません。<br><button type="button" class="btn btn-sub" style="margin-top:10px;" onclick="catFree()">自由に入力する</button></div>'); return;
      }
      PICK_G = ''; $('consSub').style.display = 'none';
      if (!q && !use) {
        $('consPick').innerHTML = favHtml() + '<div class="cat-t">何に使いますか？</div><div class="cat-g">' + U.map(function (u) { return '<button type="button" onclick="catUse(\'' + u[0] + '\')">' + img(u[3]) + '<b>' + e(u[1]) + '</b><small>' + e(u[2]) + '</small></button>'; }).join('') + '</div>' +
          '<div class="cat-f"><button type="button" class="btn btn-sub" onclick="catFree()">自由に入力する</button><button type="button" class="btn btn-sub" onclick="catOther()">ふだん出していない品</button></div>';
        return;
      }
      var hit = [];
      CONS.forEach(function (g, gi) {
        if (g.g === 'フリー入力') return;
        g.list.forEach(function (p, pi) {
          if (p.old || HIDE.indexOf(p.n) >= 0) return;
          var us = usesOf(g, p), at = q ? 0 : us.indexOf(use), c = ITEMS[p.n] || {};
          if (at < 0) return;
          if (q && norm(g.g + p.n + (p.d || '') + (c.d || '') + U.filter(function (u) { return us.indexOf(u[0]) >= 0; }).map(function (u) { return u[1]; }).join('') + (p.s || []).join(' ') + (p.mats || []).map(function (m) { return m.m + (/ステンレス/.test(m.m) ? 'sus' : '') + m.s.join(' '); }).join(' ')).indexOf(q) < 0) return;
          hit.push({ p: p, gi: gi, pi: pi, o: (q ? (norm(p.n).indexOf(q) >= 0 ? 0 : 1) : at) * 2 + (c.i ? 0 : 1) });
        });
      });
      hit = hit.map(function (x, i) { x.k = i; return x; }).sort(function (a, b) { return a.o - b.o || a.k - b.k; });
      var name = (U.filter(function (u) { return u[0] === use; })[0] || [])[1];
      $('consPick').innerHTML = back + '<b>' + (q ? '見つかった品　' + hit.length : e(name)) + '</b></div>' + (hit.length ? '<div class="cat-l">' + hit.map(row).join('') + '</div>' :
        '<div class="empty">見つかりません。<br><button type="button" class="btn btn-sub" style="margin-top:10px;" onclick="catFree()">自由に入力する</button></div>');
    };
    window.openPicker = function () { use = ''; PICK_G = ''; favAll = false; oldOpen(); var k = Object.keys(FAV).sort().join(); favGet().then(function () { if (Object.keys(FAV).sort().join() !== k && !use && !$('consFind').value && $('pickerBg').classList.contains('open')) window.renderPick(); }); };   // ほかの端末で足した物も出す
    window.backToPicker = function () { var u = use, q = $('consFind').value, st = document.querySelector('#pickerBg .sheet-b').scrollTop; closeSheet('editorBg'); oldOpen(); use = u; $('consFind').value = q; if (u === '*') { PICK_G = 'その他'; window.renderSub(); } window.renderPick(); document.querySelector('#pickerBg .sheet-b').scrollTop = st; };   // 見ていた所へ戻る
    // 1つの品で選べる物を全部並べる。mat・spec＝注文に入る値、M＝材質、U＝使い方、b・s＝ボタンの字
    var words = function (v) {
      var m = /^((?=[^ ]*\d)[A-Z][A-Z0-9Ⅱ\-,・]*) +(.+)$/.exec(v) || /^([A-Z]+-[A-Z0-9\-]+) +(.+)$/.exec(v), code = m ? m[1] : '', b = m ? m[2] : v, k = /^(.+?)（(.+)）$/.exec(b);
      return { b: k ? k[1] : b, s: [k ? k[2] : '', code].filter(Boolean).join('　') };
    };
    var varsOf = window.catVars = function (p) {
      var o = [], sp = SPEC[p.n];
      (p.mats || [{ m: '', s: p.s || [] }]).forEach(function (m) {
        var t = TYPE[m.m] || [m.m];
        (m.s.length ? m.s : ['']).forEach(function (v) {
          var w = sp && sp.v[v] ? { b: sp.v[v][1], s: sp.v[v][2] } : words(v);
          o.push({ mat: m.m, spec: v, M: sp && sp.v[v] ? sp.v[v][0] : t[0], U: t[1] || '', us: t[2] || '', b: w.b, s: w.s });
        });
      });
      return o;
    };
    var uniq = function (a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); };
    var lastM = { it: null, M: '' };
    var stOf = function (p, vs, it) {   // 今の材質・使い方。「ほかの仕様」のときは、材質は選んでいた物のまま
      var c = vs.filter(function (v) { return v.spec === it.spec && (!p.mats || v.mat === it.mat); })[0], a = c || (p.mats ? vs.filter(function (v) { return v.mat === it.mat; })[0] : null);
      var M = a ? a.M : (lastM.it === it.id ? lastM.M : ''); lastM = { it: it.id, M: M };
      return { c: c, M: M, U: a ? a.U : '' };
    };
    var setV = function (v, p) { if (p.mats) ED.it.mat = v.mat; ED.it.spec = v.spec; fitUnit(); keep(openEditor); };
    window.catV = function (i) { var p = consProd(ED.it.g, ED.it.n); setV(varsOf(p)[i], p); };
    window.catM = function (M, U) {   // 材質・使い方を変えたとき：同じ使い方・同じサイズがあれば保つ
      var p = consProd(ED.it.g, ED.it.n), vs = varsOf(p), st = stOf(p, vs, ED.it), b = st.c ? st.c.b : null, l = vs.filter(function (v) { return v.M === M; });
      if (M === st.M && (U || st.U) === st.U && st.c) return;
      var u = l.filter(function (v) { return v.U === (U || st.U); }); if (u.length) l = u;
      setV(l.filter(function (v) { return v.b === b; })[0] || l[0], p);
    };
    var pickBtns = function (p, it) {
      var vs = varsOf(p), st = stOf(p, vs, it), h = '', Ms = uniq(vs.map(function (v) { return v.M; }).filter(Boolean));
      if (Ms.length) h += fg(/^タイプ$/.test(p.ml || '') && TYPE[vs[0].mat] ? '材質' : p.ml || '材質', Ms.map(function (m) { return { b: m, s: SUB[m], on: m === st.M, js: 'catM(' + JSON.stringify(m) + ')' }; }));
      var l = vs.filter(function (v) { return v.M === st.M; }), Us = uniq(l.map(function (v) { return v.U; }).filter(Boolean));
      if (Us.length) h += fg('使い方', Us.map(function (u) { return { b: u, s: l.filter(function (v) { return v.U === u; })[0].us, on: u === st.U, js: 'catM(' + JSON.stringify(st.M) + ',' + JSON.stringify(u) + ')' }; }));
      l = l.filter(function (v) { return v.U === st.U && v.spec; });
      if (l.length) {
        var hd = function (v) { var m = /^([MW][\d.\/]+)×/.exec(v.b); return m ? m[1] : ''; }, big = l.length > 8 && l.every(hd);
        if (big) { var o = uniq(l.map(hd)); l = l.slice().sort(function (a, b) { return o.indexOf(hd(a)) - o.indexOf(hd(b)) || l.indexOf(a) - l.indexOf(b); }); }
        h += fg((SPEC[p.n] || {}).l || (LONG.test(p.n) ? 'サイズ（太さ×長さ）' : l.every(function (v) { return /^φ\d+$/.test(v.spec); }) ? 'サイズ' : '仕様・サイズ'),
          l.map(function (v) { return { b: v.b, s: v.s, on: v === st.c, js: 'catV(' + vs.indexOf(v) + ')', h: big ? hd(v) : '' }; })) +
          '<div class="fg cat-ot"><button type="button" class="' + (st.c ? '' : 'on') + '" aria-pressed="' + !st.c + '" onclick="edSpec(\'__other\')">ほかの仕様（文字で入れる）</button></div>';
      }
      return h;
    };
    window.openEditor = function () {
      oldEd(); favBtn();
      var it = ED.it, c = ITEMS[it.n]; if (it.free) return;
      var p = consProd(it.g, it.n);
      if (p && (p.mats || (p.s || []).length)) {
        var box = document.querySelector('#edForm .edbox'), f = [].slice.call(box.children), sel = f.filter(function (x) { return x.querySelector('select[onchange^="edSpec"],select[onchange^="edSplit"]'); });
        var tx = f.filter(function (x) { return x.querySelector('#edSpecTx'); })[0], after = (tx || sel[sel.length - 1] || f[0]).nextSibling;
        f[0].insertAdjacentHTML('beforebegin', pickBtns(p, it));
        sel.forEach(function (x) { x.remove(); });
        if (p.mats || (SPEC[p.n] && !it.mat)) f[0].remove(); else if (after !== f[0]) box.insertBefore(f[0], after);   // 材質を文字で入れる欄は、サイズの後ろ
      }
      if (!c || (!c.i && !c.d)) return;
      $('edForm').insertAdjacentHTML('afterbegin', photo(c, c.d || (p || {}).d || ''));
    };
    $('consFind').placeholder = '名前・型式でも探せます（例：バンド、WB-50）';
  }

  /* ===== 丸ダクト注文のフレキ ===== */
  if (window.PRODUCTS && window.kindsHtml) {
    var oldKinds = window.kindsHtml, oldFig = window.edFigure;
    // フレキの材質（説明の字の元と同じくカタログから）。FKワイヤーフレキはチラシ（2026.6）でアルミ（2026-12-26 ユーザー「アルミに移して」）
    var FM = { 'アルミフレキ2重': 'アルミ', 'FKワイヤーフレキ': 'アルミ', 'マイルズフレキ（鉄）': '鉄', 'ステンレスフレキ': 'ステンレス', 'STフレキ': '樹脂', '硬質フレキ': '樹脂' }, OTHER = 'そのほか';
    var fmOf = function (n) { return FM[n] || OTHER; };
    var FS = { 'アルミ': '2重・FKワイヤー', '鉄': 'マイルズフレキ', 'ステンレス': 'SUS', '樹脂': 'ST・硬質' }; FS[OTHER] = '自由入力';
    var oldOE = window.openEditor; window.openEditor = function () { if (TYPES[ED.it.type].flex) keep(oldOE); else oldOE(); };
    window.catFx = function (m) { if (fmOf(prodOf(ED.it).n) !== m) edSet('prod', PRODUCTS[ED.it.type].filter(function (p) { return fmOf(p.n) === m; })[0].n); };
    window.kindsHtml = function (it, chip) {
      var h = oldKinds(it, chip); if (!TYPES[it.type].flex) return h;
      var d = document.createElement('div'); d.innerHTML = h;
      var box = d.querySelector('.fg .chips'), now = prodOf(it).n;
      var ms = it.type === 'dec' ? PRODUCTS.dec.map(function (p) { return fmOf(p.n); }).filter(function (m, i, a) { return a.indexOf(m) === i; }).sort(function (a, b) { return (a === OTHER) - (b === OTHER); }) : [], M = fmOf(now), top = box.parentNode;
      d.querySelector('.fg .lbl').textContent = '種類（写真で選ぶ）';
      box.className = 'cat-l cat-fx';
      box.innerHTML = PRODUCTS[it.type].filter(function (p) { return !ms.length || fmOf(p.n) === M; }).map(function (p) {
        var c = FLEX[p.n] || {}, len = p.fixLen || '';
        return '<button type="button" class="cat-row' + (p.n === now ? ' on' : '') + '" aria-pressed="' + (p.n === now) + '" onclick="edSet(\'prod\',\'' + e(p.n) + '\')">' + (c.i ? img(c.i) : '<span class="cat-none">' + (p.free ? '自由入力' : '写真なし') + '</span>') + '<span class="b"><b>' + e(p.n) + (len ? '　' + e(len) : '') + '</b>' + (c.d || p.free ? '<small>' + e(c.d || 'メーカー名・型式を文字で入れる') + '</small>' : '') + '</span></button>';
      }).join('');
      if (ms.length) top.insertAdjacentHTML('beforebegin', fg('材質', ms.map(function (m) { return { b: m, s: FS[m], on: m === M, js: 'catFx(' + JSON.stringify(m) + ')' }; })));
      var z = d.querySelector('select[data-fk="d1"]');   // サイズもボタンで
      if (z) z.parentNode.outerHTML = fg('サイズ', [].map.call(z.options, function (o) { return { b: o.textContent, on: +o.value === +it.d1, js: "edSet('d1'," + (+o.value) + ')' }; }));
      return d.innerHTML;
    };
    window.edFigure = function (it) {
      var c = TYPES[it.type].flex && FLEX[prodOf(it).n]; if (!c || !c.i) return oldFig(it);
      return photo({ i: c.i, p: c.p, x: c.x }, sizeText(it));
    };
  }
})();
