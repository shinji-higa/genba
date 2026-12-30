// 出す紙：届（有機溶剤・特定化学物質等持込使用届）の絵、PDF、印刷
// 画像（JPEG）を並べてPDFにする。1枚＝A4 1ページ
async function makePdf(urls){
 const E=new TextEncoder(),out=[];let n=0;const off=[];
 const add=b=>{b=typeof b==='string'?E.encode(b):b;out.push(b);n+=b.length};
 const obj=(i,s)=>{off[i]=n;add(`${i} 0 obj\n${s}\nendobj\n`)};
 add('%PDF-1.4\n');add(new Uint8Array([37,226,227,207,211,10]));
 const N=urls.length;obj(1,'<</Type/Catalog/Pages 2 0 R>>');
 obj(2,`<</Type/Pages/Count ${N}/Kids[${urls.map((_,i)=>`${3+i*3} 0 R`).join(' ')}]>>`);
 for(let i=0;i<N;i++){const p=3+i*3,im=await loadImg(urls[i]),b=Uint8Array.from(atob(urls[i].split(',')[1]),c=>c.charCodeAt(0)),c='q 595.28 0 0 841.89 0 0 cm /I Do Q';
  obj(p,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ${p+1} 0 R>>>>/Contents ${p+2} 0 R>>`);
  off[p+1]=n;add(`${p+1} 0 obj\n<</Type/XObject/Subtype/Image/Width ${im.naturalWidth}/Height ${im.naturalHeight}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${b.length}>>\nstream\n`);add(b);add('\nendstream\nendobj\n');
  obj(p+2,`<</Length ${c.length}>>\nstream\n${c}\nendstream`)}
 const x=n,T=3+N*3;add(`xref\n0 ${T}\n0000000000 65535 f \n`);for(let i=1;i<T;i++)add(String(off[i]).padStart(10,'0')+' 00000 n \n');
 add(`trailer\n<</Size ${T}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
 return new Blob(out,{type:'application/pdf'});
}
const loadImg=s=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>j(new Error('img'));i.src=s});
const SHARE=/iPhone|iPad|Android/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
// 戻り値は画面に出す文
async function givePdf(blob,name){
 if(self.claude?.use){const s=await claude.use('downloads');if(!s)return 'この開き方ではPDFを保存できません。';try{await s.save({filename:name,data:blob});return 'PDFを保存しました。'}catch(e){console.log('SDS pdf',e&&(e.code||e.message));return 'PDFは保存されていません。'}}
 const f=new File([blob],name,{type:'application/pdf'});
 if(SHARE&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return ''}catch(e){if(e.name==='AbortError')return ''}}
 const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);return 'PDFを保存しました。';
}
const canPrint=()=>!self.claude?.use&&typeof print==='function';

// 令和の日付。空なら手書き用の空き
const wa=s=>{if(!s)return '　　年　　月　　日';const [y,m,q]=s.split('-').map(Number);return y>=2019?`令和${y-2018===1?'元':y-2018}年${m}月${q}日`:`${y}年${m}月${q}日`};
// 届の成分の欄は小さいので、有機溶剤・特化物に当たりやすい物を先に、次に濃い順に並べる
const SOLV=/トルエン|キシレン|ヘキサン|アセトン|メチル(エチル|イソブチル|ブチル|シクロヘキシル)ケトン|酢酸|メタノール|メチルアルコール|プロパノール|プロピルアルコール|ブタノール|ブチルアルコール|シクロヘキサノ|セロソルブ|グリコール.*エーテル|エチルエーテル|テトラヒドロフラン|ジオキサン|ホルムアミド|二硫化炭素|クロロ(?!プレン)|クロロホルム|四塩化炭素|スチレン|エチルベンゼン|クレゾール|ミネラル.?スピリット|石油(?!樹脂)|灯油|ナフサ|ガソリン|テレ[ビピ]ン|ホルムアルデヒド|ベンゼン|MEK|MIBK|IPA/i;
const sortIngr=a=>{const mx=s=>Math.max(0,...((s.match(/ [約<≦]?([\d.]+)(?:~([\d.]+))?%/)||[]).slice(1).filter(Boolean).map(Number)));return [...a].sort((p,q)=>SOLV.test(q)-SOLV.test(p)||mx(q)-mx(p))};
// 届。元の用紙（標準様式第11号）の並びと寸法をそのまま使う。1枚に材料5つ
function drawTodoke(s,rows,no,all){
 const c=document.createElement('canvas');c.width=2480;c.height=3508;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,2480,3508);
 x.scale(2480/1117,2480/1117);x.translate(-2,-53);x.fillStyle=x.strokeStyle='#000';x.textBaseline='middle';
 const F=(z,b)=>x.font=`${b?700:400} ${z}px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP","Noto Serif CJK JP",serif`;
 const L=(a,b,p,q,w=1.4)=>{x.lineWidth=w;x.beginPath();x.moveTo(a,b);x.lineTo(p,q);x.stroke()};
 const T=(t,X,Y,z=17,al='left',b=0,W=0)=>{F(z,b);while(W&&z>9&&x.measureText(t).width>W)F(z-=.5,b);x.textAlign=al;x.fillText(t,X,Y)};
 const lines=(t,w)=>{const o=[];let l='';for(const h of t.match(/[<約]?[\d.~]+%?|SDS|[^]/g)||[]){if(h==='\n'){o.push(l);l='';continue}if(x.measureText(l+h).width>w&&!'、。）)」%'.includes(h)){o.push(l);l=''}l+=h}if(l)o.push(l);return o};
 const fit=(t,X,Y,w,h,z,min,left)=>{let a;for(let q=z;q>=12.5;q-=.5){F(q);if(x.measureText(t).width<=w&&!t.includes('\n')){x.textAlign=left?'left':'center';x.fillText(t,left?X:X+w/2,Y+h/2);return true}}for(;;z-=.5){F(z);a=lines(t,w);if(a.length*z*1.22<=h||z<=min)break}const ok=a.length*z*1.22<=h+.5;x.textAlign=left?'left':'center';if(ok)a.forEach((l,i)=>x.fillText(l,left?X:X+w/2,Y+h/2+(i-(a.length-1)/2)*z*1.22));return ok};
 x.lineWidth=1.6;x.strokeRect(122,158,253,38);T('標準様式第11号',248,177,20,'center');
 T(wa(s.date),1043,252,17,'right');T('有機溶剤・特定化学物質等持込使用届',612,327,27,'center',1);
 const U=(l,X,Y,v,a,b,z)=>{T(l,X,Y,17);T(v,a+4,Y-1,z||18,'left',0,b-a-6);L(a,Y+11,b,Y+11)};
 U('事業所の名称',126,393,s.jigyo||'',277,580);U('所　長　名',126,431,'',277,580);T(s.shocho||'',281,430,18,'left',0,255);T('殿',564,430,17,'right');
 U('一次企業名',631,431,s.ichiji||'',752,1049,20);T('使用企業名',619,468);T('(　二　次)',619,489);T(s.shiyo||'',756,487,20,'left',0,290);L(752,499,1049,499);
 T('現場代理人',631,520);T('(現場責任者)',618,546);T(s.dairi||'',756,545,20,'left',0,290);L(752,556,1049,556);
 T('このたび、下記の有機物質・特定化学物質を持込み使用するのでお届けします。なお、使用に際しては、',166,624,17,'left',0,884);T('SDS(安全データシート)内容を掲示し、作業員に対して周知を行うとともに関係法規を遵守します。',150,653,17,'left',0,898);
 const V=[277,436,580,752,896,1049],Y=[671,710,748,787,825,863,902],R=[902,966,1030,1078,1189,1253,1349,1439];
 x.lineWidth=1.8;x.strokeRect(122,671,927,768);L(277,671,277,1439);for(const v of V.slice(1,5))L(v,671,v,902);for(const y of Y.slice(1,6))L(277,y,1049,y);for(const y of R.slice(0,7))L(122,y,1049,y);
 L(648,966,648,1030);L(752,966,752,1030);L(648,1189,648,1253);L(752,1189,752,1253);
 ['商　品　名','メーカー名','搬　入　量','種　　別','含有成分'].forEach((t,i)=>T(t,(V[i]+V[i+1])/2,691,17,'center'));
 const over=[];rows.forEach((r,i)=>{const cell=(k,t,min=9)=>fit(t||'',V[k]+5,Y[i+1]+1,V[k+1]-V[k]-(k===4?14:10),Y[i+2]-Y[i+1]-1,17,min);
  if(!cell(0,r.name))over.push(r.name);if(!cell(1,r.maker))over.push(r.name);if(!cell(2,r.qty))over.push(r.name);if(!cell(3,r.kind))over.push(r.name);
  const a=sortIngr(r.ingr.split('\n').map(v=>v.trim()).filter(Boolean));if(!cell(4,a.join('、'),10.5)){let n=a.length-1;while(n>0&&!cell(4,a.slice(0,n).join('、')+' ほかSDSのとおり',10.5))n--;if(!n)cell(4,'SDSのとおり')}});
 const H=(t,i,z=17)=>T(t,199,(R[i]+R[i+1])/2,z,'center');T('使 用 材 料',199,787,17,'center');H('使 用 場 所',0);H('保 管 場 所',1);H('使 用 期 間',2);H('作業主任者等',3);H('化学物質管理者',4);H('Ｓ　Ｄ　Ｓ',5);H('換 気 等 対 策',6);
 const ck=(a,b)=>{if(!a&&b)over.push(b)};
 ck(fit(s.basho||'',281,904,764,60,18,10),'使用場所');ck(fit(s.hokan||'',281,968,363,60,18,10),'保管場所');T('使用機械',700,989,17,'center');T('又は工具',700,1015,17,'center');ck(fit(s.kikai||'',756,968,289,60,18,10),'使用機械');
 T(`${wa(s.from)}　～　${wa(s.to)}（予定）`,663,1054,17,'center');
 T('氏　　名',317,1113);T(s.shunin||'',440,1113,18,'left',0,560);
 const yn=(l,y,v)=>{T(l,317,y);T('添付（　有　・　無　）',499,y);if(v){F(17);const a=x.measureText(v==='有'?'添付（　':'添付（　有　・　').width;x.lineWidth=1.6;x.beginPath();x.arc(499+a+8.500,y,13,0,7);x.stroke()}};
 yn('作業手順書',1155,s.tejun);yn('Ｓ　Ｄ　Ｓ',1301,s.sds);
 T('氏　名',317,1221);T(s.kanri||'',390,1221,18,'left',0,252);T('保護具着用',700,1212,17,'center');T('管理責任者',700,1238,17,'center');T('氏　名',792,1221);T(s.hogo||'',862,1221,18,'left',0,182);
 ck(fit(s.kanki||'',285,1351,756,86,18,10,true),'換気等対策');
 T('（注）　1. 商品名、種別、含有成分等は材料に添付されているラベル成分表等から写しを記入して下さい。',122,1459,16.500);T('2. 危険物とは、ガソリン、灯油、プロパン、アセチレンガス等をいいます。',174,1488,16.500);T('3. 有害物とは、塗装、防水などに使用する有機溶剤、特定化学物質などをいいます。',174,1518,16.500);
 T(`${no} / ${all}`,586,1554,16,'center');
 return {url:c.toDataURL('image/jpeg',.9),over};
}
