// SDSのPDFの文字から、決まった言い方を探して先に選んでおく（AIではない。スマホの中だけで動く）。
// 見つからない事は空のままにする。推測で入れない。
const OPT={
 pict:{bomb:'爆発',fire:'燃える',oxid:'火を強める',gas:'高圧ガス',corr:'溶かす・やけど',skull:'毒',ex:'刺激・有害',health:'体に害',env:'環境に害'},
 mask:['有機ガス用防毒マスク','防毒マスク','防じんマスク','送気マスク','SDSに種類の記載なし'],
 hand:['溶剤を通さない手袋','ゴム手袋','保護手袋'],
 eye:['保護メガネ','ゴーグル','保護面'],
 body:['長袖の服','保護衣','前掛け','長靴','安全靴'],
 harm:['眠気・めまい','呼吸器の刺激','皮膚の刺激','目の刺激','アレルギー','吸うと有害','発がんのおそれ','胎児・生殖への悪影響のおそれ','遺伝への影響のおそれ','臓器の障害のおそれ','飲み込んで気道に入ると命の危険','皮膚の薬傷・目の損傷'],
 vent:['屋外か換気の良い場所だけで使う','局所排気装置を付ける','密閉された場所は特に換気する'],
 fire:['火気厳禁','禁煙','静電気に注意','缶に穴を開けない','40℃以上にしない'],
 ext:['粉末','炭酸ガス','泡','乾いた砂','水はだめ']
};
const AID={inh:'吸った',eye:'目に入った',skin:'皮膚に付いた',eat:'飲み込んだ'};
const USUAL={inh:'空気の新鮮な場所に移し、呼吸しやすい姿勢で休ませる。気分が悪いときは医師に連絡する。',eye:'水で数分間、注意深く洗う。コンタクトレンズは外せれば外し、洗い続ける。医師に見せる。',skin:'汚れた服を脱ぎ、多量の水と石けんで洗う。刺激が出たら医師に見せる。',eat:'口をすすぎ、すぐ医師に連絡する。無理に吐かせない。'};

function readSds(raw){
 const J='[^\\x00-\\x7f]';
 const lines=raw.normalize('NFKC').split('\n').map(l=>l.replace(/[⼀-⿟]/g,c=>c.normalize('NFKC')).replace(new RegExp(`(?<=${J}) +(?=${J})`,'g'),'').trim()).filter(Boolean),raw3=[];
 const J2=s=>s.replace(/(?<=\d) +(?=[\d年月日])|(?<=[年月]) +(?=\d)/g,'');
 const HEAD=/危険有害性の要約|組成|応急|火災時|漏出|取り?扱い|(ばく|暴|曝)露|物理的|安定性|有害性情報|環境影響|廃棄|輸送|適用法令|その他の情報|化学品|製品及|会社情報/;
 const sec={0:[]};let n=0;
 for(const q of lines){const l=J2(q),m=l.replace(/ /g,'').match(/^(?:第|項目)?(\d{1,2})[.．、:項]?(.{2,24})$/);if(m&&+m[1]>=1&&+m[1]<=16&&+m[1]>=n&&+m[1]<=n+3&&HEAD.test(m[2])){n=+m[1];sec[n]=sec[n]||[]}(sec[n]=sec[n]||[]).push(l);if(n===3)raw3.push(q)}
 lines.forEach((l,i)=>lines[i]=J2(l));
 const S=i=>(sec[i]||[]).join('\n'),F=i=>(sec[i]||[]).join('');
 const s2=S(2),f2=F(2),f5=F(5),f7=F(7),f8=F(8),f15=F(15),use=f2+f7+f8;
 const has=(t,r)=>r.test(t);const pick=(t,a)=>a.filter(([,r])=>r.test(t)).map(([k])=>k);
 const r={found:n>=8&&f2.length>20,pict:[],mask:[],hand:[],eye:[],body:[],harm:[],vent:[],fire:[],ext:[],aid:{},cls:'',toku:false,name:'',date:'',maker:'',ingr:'',miss:0};
 // 名前と日付
 for(const l of [...(sec[0]||[]),...(sec[1]||[])]){const m=l.match(/^(?:化学品の名称|化学品等の名称|製品名称|製品名|商品名|化学物質等の名称)\s*[::]?\s*(.+)$/);if(m&&m[1].length<50&&!/^[::\s]*$/.test(m[1])&&!/会社|整理番号/.test(m[1])){r.name=m[1].trim();break}}
 const dates=(t)=>[...t.matchAll(/(20\d\d)\s*[年/.\-]\s*(\d{1,2})\s*[月/.\-]\s*(\d{1,2})/g)].map(m=>`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`).filter(d=>+d.slice(5,7)<=12&&+d.slice(8)<=31);
 const head=lines.slice(0,60);
 for(const re of [/改訂|改定/,/作成|発行|制定/,/./]){const d=head.filter(l=>re.test(l)&&!(re.source==='.'&&/発行日/.test(l))).flatMap(dates).sort();if(d.length){r.date=d.at(-1);break}}
 // 法令
 const c=[...f15.matchAll(/第\s*([123一二三])\s*種\s*有機溶剤/g)].map(m=>'一二三'.includes(m[1])?'一二三'.indexOf(m[1])+1:+m[1]);if(c.length)r.cls=String(Math.min(...c));
 r.toku=/特定化学物質(障害予防規則)?.{0,3}第\s*[123一二三]\s*類|特別有機溶剤/.test(f15);
 // マーク（区分とHコードから）
 const H=new Set([...s2.matchAll(/H(\d{3})/g)].map(m=>+m[1])),h=(...a)=>a.some(x=>H.has(x));
 const G=(a,b)=>new RegExp(a+'[^区]{0,24}区分\\s*['+b+']').test(f2);
 if(h(200,201,202,203,240,241)||/爆発物[^区]{0,6}区分\s*[1-9]/.test(f2))r.pict.push('bomb');
 if(h(220,222,223,224,225,226,228)||G('引火性液体','123')||G('可燃性固体','12')||G('エア[ゾロ]ー?ル','12'))r.pict.push('fire');
 if(h(270,271,272)||G('酸化性(?:ガス|液体|固体)','123'))r.pict.push('oxid');
 if(h(280,281)||/高圧ガス[^区]{0,8}(圧縮ガス|液化ガス|溶解ガス)/.test(f2))r.pict.push('gas');
 if(h(290,314,318)||G('皮膚腐食性','1')||G('重篤な損傷性','1'))r.pict.push('corr');
 if(h(300,301,310,311,330,331)||/急性毒性[^区]{0,20}区分\s*[123]/.test(f2))r.pict.push('skull');
 if(h(302,312,332,315,317,319,335,336)||/急性毒性[^区]{0,20}区分\s*4/.test(f2)||G('(?:皮膚腐食性|皮膚刺激性)','2')||G('眼刺激性','2')||G('皮膚感作性','1')||/麻酔作用|気道刺激性/.test(f2))r.pict.push('ex');
 if(h(304,334,340,341,350,351,360,361,370,371,372,373)||G('(?:発がん性|生殖毒性|変異原性|呼吸器感作性|誤えん有害性)','12')||G('標的臓器','12'))r.pict.push('health');
 if(h(400,410,411)||/水生環境[^区]{0,20}(急性|短期)[^区]{0,10}区分\s*1/.test(f2)||/水生環境[^区]{0,20}(慢性|長期)[^区]{0,10}区分\s*[12]/.test(f2))r.pict.push('env');
 // 体への害
 const cut=f2.indexOf("注意書き");r.harm=pick(cut>60?f2.slice(0,cut):f2,[['眠気・めまい',/[眠眼]気又?は?.{0,3}めまい|麻酔作用|H336/],['呼吸器の刺激',/呼吸器への刺激|気道刺激性|H335/],['皮膚の刺激',/皮膚刺激(?!性)|皮膚の刺激|H315/],['目の刺激',/強い?眼刺激|眼への刺激|H319|H320/],['アレルギー',/アレルギー/],['吸うと有害',/吸入すると(有害|有毒|生命)|H33[0-3]/],['発がんのおそれ',/発がんのおそれ|H35[01]/],['胎児・生殖への悪影響のおそれ',/生殖能又?は?(?:また)?は?胎児|H36[01]/],['遺伝への影響のおそれ',/遺伝[性子]疾患|H34[01]/],['臓器の障害のおそれ',/障害|H37[0-3]/],['飲み込んで気道に入ると命の危険',/飲み込んで気道|H304/],['皮膚の薬傷・目の損傷',/薬傷|H314|H318/]]);
 // 保護具
 const ppe=f8+f7+f2;
 r.mask=pick(ppe,[['有機ガス用防毒マスク',/有機ガス.{0,3}防毒/],['防毒マスク',/防毒マスク/],['防じんマスク',/防じん、?マスク|防塵マスク|防じんマスク/],['送気マスク',/送気マスク/]]);if(r.mask.includes('有機ガス用防毒マスク'))r.mask=r.mask.filter(x=>x!=='防毒マスク');
 if(!r.mask.length&&r.found)r.mask=['SDSに種類の記載なし'];
 r.hand=pick(ppe,[['溶剤を通さない手袋',/(不浸透|不透過|耐溶剤|浸透しない)[^。]{0,16}手袋/],['ゴム手袋',/ゴム手袋/],['保護手袋',/保護手袋/]]);if(r.hand.length>1)r.hand=r.hand.filter(x=>x!=='保護手袋');
 r.eye=pick(ppe,[['保護メガネ',/保護(眼鏡|メガネ|めがね)|眼鏡型/],['ゴーグル',/ゴ.グル/],['保護面',/保護面|顔面保護/]]);
 r.body=pick(ppe,[['長袖の服',/長袖/],['保護衣',/保護衣|防護服|保護服/],['前掛け',/前掛|エプロン/],['長靴',/長靴/],['安全靴',/安全靴/]]);
 r.vent=pick(use,[['屋外か換気の良い場所だけで使う',/換気の(良|よ)い/],['局所排気装置を付ける',/局所排気/],['密閉された場所は特に換気する',/密閉(された)?場所/]]);
 r.fire=pick(use,[['火気厳禁',/火気厳禁|火気|裸火|着火源/],['禁煙',/禁煙/],['静電気に注意',/静電気/],['缶に穴を開けない',/穴を(開|あ)け/],['40℃以上にしない',/40\s*[°℃].{0,3}以上|40\s*°?C以上/]]);
 const bad=f5.search(/使って(は)?ならない|使用不可|使用してはならない/),good=bad>0?f5.slice(0,bad):f5,ng=bad>0?f5.slice(bad,bad+70):'';
 r.ext=pick(good,[['粉末',/粉末/],['炭酸ガス',/炭酸ガス|二酸化炭素|CO2/],['泡',/泡/],['乾いた砂',/砂/]]);if(/水/.test(ng.replace(/情報なし|データなし/,'').slice(0,50))&&!/^[^水]*データなし/.test(ng))r.ext.push('水はだめ');
 // メーカー名（1項）
 for(const l of [...(sec[1]||[]),...(sec[0]||[])]){const m=l.match(/^(?:供給者の会社名称|供給者の会社名|会社名称|会社名|製造者|製造業者|製造元|販売元|供給者名?)\s*[::]?\s*(.+)$/);if(m&&/会社|\(株\)|㈱|\(有\)|Co\.|Inc/.test(m[1])&&/^[\u3040-\u30ff\u4e00-\u9fffA-Z(㈱]/.test(m[1])&&m[1].length<40&&!/住所|電話/.test(m[1])){r.maker=m[1].trim();break}}
 // 成分と濃度（3項）。法令の一覧の手前まで
 {const NUM='\\d+(?:\\.\\d+)?',PC=new RegExp('((?:約|[<>≦≧≤≥])?\\s*'+NUM+'\\s*%?(?:\\s*[-~–〜～ー]\\s*'+NUM+')?)\\s*%\\s*(未満|以下|以上)?'),RG=new RegExp('(?<![\\d.-])((?:約|[<≦≤])\\s*'+NUM+'|('+NUM+')\\s*[-~–〜～]\\s*('+NUM+')|'+NUM+'(?![\\d.]*\\s*-))(未満|以下)?');
  const T=s=>s.replace(/\s+/g,'').replace(/[~〜～–]/g,'~').replace(/(\d)%?-(\d)/,'$1~$2').replace(/%$/,'').replace(/%~/,'~');
  const conc=(s,pct)=>{s=s.replace(/\(?\d{2,7}\s*-\s*\d\d\s*-\s*\d\)?/g,' ');let m=s.match(PC);if(m)return T(m[1])+'%'+(m[2]||'');if(!pct)return '';m=s.match(RG);if(!m||(m[2]&&(+m[2]>=+m[3]||+m[3]>100))||+m[1]>100)return '';return T(m[1])+'%'+(m[4]||'')};
  const a=raw3.slice(1),got=[];let miss=0;const used=new Set();let st=a.findIndex(l=>/CAS|含有量|成分名|濃度/.test(l));const pct=a.some(l=>/%/.test(l));
  if(st>=0)for(let i=st;i<a.length;i++){let l=a[i].replace(/\s+-\s*(?=[^\x00-\x7f約])/g,'-').replace(/^(\d(?:,\d)*)\s+-/,'$1-');
   if(/労働安全衛生法|^注記|^※|^\*|化管法|危険有害成分|PRTR法\s*[(::]/.test(l)&&got.length)break;
   if(/成分名|化学名|一般名|官報|化審法|安衛法|^名前|^成分|濃度|含有|CAS|対象物質|区別|^種類|^その他|作成日|改訂日|改定日|会社$|^\d+\s*\/\s*\d+$|法\s*[::]|物質の特定|労安法|PRTR/.test(l))continue;
   if(got.length&&/^\(別名/.test(l)){got.at(-1).n+=l.replace(/\s.*$/,'');continue}
   const m=l.match(/^\(?((?:\d(?:,\d)*-|[nNpomNi]-)?[^\s\d<>≦≤%][^\s(]*(?:\([^()%]*\)|\([^\s()]*)?[^\s]*)/);if(!m){if(/\d{2,7}\s*-\s*\d\d\s*-\s*\d(?!\d)/.test(l)&&!used.has(i))miss++;continue}
   let nm=m[1].replace(/(非開示|社外秘|登録有り|-)+$/,'').replace(/※.*$/,'');const rest=l.slice(l.indexOf(nm)+nm.length);if(!/[^\x00-\x7f]/.test(nm)&&!/\d{2,7}\s*-\s*\d\d\s*-\s*\d/.test(rest))continue;if(!nm||/^(社外秘|非開示|既存|い$)/.test(nm))continue;
   let k=conc(rest,pct);const nx=a[i+1]||'';if(!k&&/^(約|<)?\s*\d/.test(nx)&&!/^\d+\s*\/\s*\d+$/.test(nx)){k=conc(nx,pct);if(k)used.add(i+1)}
   if(!k){if(got.length&&/^[ァ-ヶー]/.test(nm)&&/[ァ-ヶー-]$/.test(got.at(-1).n)&&!/\d{2,7}\s*-\s*\d\d\s*-\s*\d/.test(rest)){const q=rest.match(/^\s*-?\s*(\d)-(?=\s|$)/);got.at(-1).n+=nm+(q?'-'+q[1]+'-':'')}else if(got.length&&(got.at(-1).n.match(/\(/g)||[]).length>(got.at(-1).n.match(/\)/g)||[]).length)got.at(-1).n+=nm;else if(/\d{2,7}\s*-\s*\d\d\s*-\s*\d(?!\d)/.test(rest))miss++;continue}
   got.push({n:nm,k})}
  const cl=s=>{s=s.replace(/^\((.+)\)$/,'$1');if(!s.includes('('))s=s.replace(/\)$/,'');return s};
  r.ingr=[...new Set(got.map(g=>cl(g.n)+' '+g.k))].join('\n');r.miss=miss}
 // 応急処置
 const L=[['inh',/^(?:吸入した場合|吸入した時|吸入)/],['skin',/^皮膚(?:\(又は髪\))?に(?:付着|付い|触れ)[^::]{0,8}場合/],['eye',/^(?:眼|目)に入った場合/],['eat',/^飲み込んだ場合/]],STOP=/^(応急(措置|処置)を|応急措置者|急性症状|予想される|《|最も重要|医師に対する|絵表示|\d{1,2}\s*[\/.]|一般的な措置|応急措置の記述|安全データシート|.{0,40}(作成日|改訂日))/;
 let k='';const got={};
 for(const l of (sec[4]||[]).slice(1)){const hit=L.find(([,re])=>re.test(l));if(hit&&!(got[hit[0]]&&k===hit[0])){k=hit[0];if(got[k]){k='';continue}got[k]=[l.replace(hit[1],'').replace(/^[\s::]+/,'')];continue}if(STOP.test(l)){k='';continue}if(k)got[k].push(l.replace(/^[\s::・]+/,''))}
 for(const q in got){const t=got[q].join('').replace(/^(吸入した場合|皮膚(\(又は髪\))?に付着した場合|眼に入った場合|飲み込んだ場合)?[::]/,'').trim();if(t.length>5)r.aid[q]=t.slice(0,260)}
 return r;
}
