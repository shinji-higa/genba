{
const VER='Ver.SDS20261230-04';
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const svg=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC={
 cam:'<path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="4"/>',
 mask:'<path d="M8 6c1-1.6 2.300-2.500 4-2.500S15 4.400 16 6l1 5c0 4-2 7-5 7s-5-3-5-7z"/><circle cx="6" cy="15" r="3.200" fill="#fff"/><circle cx="18" cy="15" r="3.200" fill="#fff"/><path d="M10.500 13h3M10.500 15h3M7.500 7 3 5M16.500 7 21 5"/>',
 hand:'<path d="M18 11V6a2 2 0 0 0-4 0"/><path d="M14 10V4a2 2 0 0 0-4 0v2"/><path d="M10 10.500V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.800 0-4.500-.860-5.990-2.340l-3.600-3.600a2 2 0 0 1 2.830-2.820L7 15"/>',
 eye:'<circle cx="6" cy="15" r="4"/><circle cx="18" cy="15" r="4"/><path d="M14 15a2 2 0 0 0-4 0M2.500 13 5 7c.700-1.300 1.400-2 3-2M21.500 13 19 7c-.700-1.300-1.500-2-3-2"/>',
 body:'<path d="M20.380 3.460 16 2a4 4 0 0 1-8 0L3.620 3.460a2 2 0 0 0-1.340 2.230l.580 3.470a1 1 0 0 0 .990.840H6v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10h2.150a1 1 0 0 0 .990-.840l.580-3.470a2 2 0 0 0-1.340-2.230z"/>'};
const PPE=['mask','hand','eye','body'];
const CLS={'1':'第1種有機溶剤等','2':'第2種有機溶剤等','3':'第3種有機溶剤等','0':'有機溶剤の区分なし','':'有機溶剤の区分が未入力'};
const NAMES={cls:'有機溶剤の種類',mask:'マスク',hand:'手',eye:'目',body:'体',harm:'体への害',vent:'換気',fire:'火気',ext:'燃えたときの消し方',maker:'メーカー名',ingr:'含まれる成分',place:'保管場所'};
const blank=()=>({id:'i'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:'',photo:'',pages:[],date:'',cls:'',toku:false,pict:[],mask:[],hand:[],eye:[],body:[],harm:[],vent:[],fire:[],ext:[],aid:{},memo:'',maker:'',ingr:'',place:'',auto:false});

// ---- この端末の中だけに残す ----
let mem={},dbp=null,safe=true;
const db=()=>dbp||(dbp=new Promise((r,j)=>{const q=indexedDB.open('genba-sds',1);q.onupgradeneeded=()=>q.result.createObjectStore('k');q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error);setTimeout(()=>j(new Error('timeout')),4000)}));
async function op(mode,f){const d=await db();return new Promise((r,j)=>{const t=d.transaction('k',mode),q=f(t.objectStore('k'));t.oncomplete=()=>r(q.result);t.onerror=t.onabort=()=>j(t.error)})}
const put=async(k,v)=>{mem[k]=v;try{await op('readwrite',s=>s.put(v,k));return true}catch(e){safe=false;return false}};
const del=async k=>{delete mem[k];try{await op('readwrite',s=>s.delete(k))}catch(e){safe=false}};
async function loadAll(){try{const [ks,vs]=[await op('readonly',s=>s.getAllKeys()),await op('readonly',s=>s.getAll())];ks.forEach((k,i)=>mem[k]=k==='site'?vs[i]:Object.assign(blank(),vs[i]))}catch(e){safe=false}}
const items=()=>Object.keys(mem).filter(k=>k[0]==='i').map(k=>mem[k]).sort((a,b)=>a.name.localeCompare(b.name,'ja'));

let view='',cur=null,d=null,sv=0,busy=false;
const save=()=>{clearTimeout(sv);sv=setTimeout(()=>put('draft',d),400)};
const bar=(t,b,foot='')=>{$('ttl').textContent=t;$('back').hidden=!b;$('foot').hidden=!foot;$('fb').innerHTML=foot};
const years=s=>{if(!s)return 0;const [y,m,q]=s.split('-').map(Number),n=new Date();return n.getFullYear()-y-((n.getMonth()+1<m||(n.getMonth()+1===m&&n.getDate()<q))?1:0)};
const jd=s=>s?s.split('-').map(Number).map((v,i)=>v+'年月日'[i]).join(''):'日付の入力なし';

function home(){
 view='home';cur=null;const a=items();bar('現場SDS（試作）',false);
 const dr=mem.draft;
 $('m').innerHTML=`<button class="btn" id="add">${svg(IC.cam)}商品を登録する</button>
 ${dr?`<div class="two" style="margin-top:10px"><button class="btn w" id="res">書きかけの続き</button></div>`:''}
 ${a.length?`<h2>登録した商品</h2><div class="grid" style="margin-top:0">${a.map(t=>`<button class="it" data-id="${t.id}"><span class="ph">${t.photo?`<img src="${t.photo}" alt="">`:'写真なし'}</span>${esc(t.name)}</button>`).join('')}</div><h2>元請に出す届</h2><button class="btn w" id="tdk">持込使用届を作る</button>`
 :`<h2>まだ登録がありません</h2><p class="lead">用意する物は2つです。</p><div class="row"><p><b>1</b>使う缶や容器</p><p><b>2</b>その商品のSDS（PDFか、紙を撮った写真）。無いときは買った店かメーカーに頼みます。</p></div>`}
 <p class="note">写真とSDSはこの端末の中だけに残り、どこにも送りません。試作なので、端末の都合で登録が消えることがあります。${VER}</p>${safe?'':'<p class="old">この開き方では登録を残せません。閉じると消えます。</p>'}`;
 $('add').onclick=()=>{d=blank();form()};if(a.length)$('tdk').onclick=()=>todoke();if(dr)$('res').onclick=()=>{d=dr;form()};
 scrollTo(0,0);
}
$('m').addEventListener('click',e=>{const b=e.target.closest('.it');if(b&&view==='home')item(mem[b.dataset.id])});

// ---- 登録 ----
const chips=k=>`<div class="ch" data-k="${k}">${OPT[k].map(o=>`<button type="button" data-v="${o}" aria-pressed="${d[k].includes(o)}">${o}</button>`).join('')}</div>`;
function form(){
 view='form';bar(mem[d.id]?'登録を直す':'商品を登録する',true,'<button class="btn" id="ok">見比べた。登録する</button>');
 $('m').innerHTML=`<h2>1　缶を撮って名前を付ける</h2><div id="cam"></div>
 <input type="text" id="nm" placeholder="名前（例：さび止めスプレー）" aria-label="名前">
 <h2>2　SDSを入れる</h2><div id="sd"></div>
 <h2>3　SDSを見ながら選ぶ</h2><div id="ch"></div>`;
 $('nm').value=d.name;$('nm').oninput=e=>{d.name=e.target.value;save()};
 cam();sdsBox();choose();$('ok').onclick=done;scrollTo(0,0);
}
const pickFile=(id,label,acc,extra,cb,w)=>[`<input type="file" id="${id}" accept="${acc}" ${extra}><label class="btn ${w?'w':''}" for="${id}">${label}</label>`,()=>$(id).onchange=e=>{const f=[...e.target.files];e.target.value='';if(f.length)cb(f)}];
function cam(){
 const [h,b]=pickFile('fc',svg(IC.cam)+(d.photo?'撮り直す':'缶を撮る'),'image/*','capture="environment"',async f=>{try{d.photo=await shrink(f[0],900,.8);save();cam()}catch(e){tell('この写真は開けませんでした。もう一度撮ってください。')}},d.photo);
 $('cam').innerHTML=(d.photo?`<img src="${d.photo}" alt="撮った缶">`:'')+`<div>${h}</div>`;b();
}
const tell=s=>{const p=$('say');if(p)p.textContent=s};
function sdsBox(){
 const has=d.pages.length;
 const [h1,b1]=pickFile('fp',has?'PDFを入れ直す':'PDFを選ぶ','application/pdf,.pdf','',f=>run(()=>pdf(f[0])),has);
 const [h2,b2]=pickFile('fi',has?'写真を足す':'写真で入れる','image/*','multiple',f=>run(async()=>{if(d.fromPdf){d.pages=[];d.fromPdf=false}for(const x of f)d.pages.push(await shrink(x,1500,.75));tell('')}),true);
 $('sd').innerHTML=`<div class="two"><div style="flex:1">${h1}</div><div style="flex:1">${h2}</div></div><p class="msg" id="say">${has?`SDS ${d.pages.length}枚が入っています。`:''}${d.auto?'<br>PDFの文字から先に選びました。間違いや抜けがあるので、SDSと見比べて直してください。':''}</p>${has?'<div class="two"><button class="btn w" id="see">SDSを見る</button></div><button class="link" id="clr">SDSを消してやり直す</button>':''}`;
 b1();b2();if(has){$('see').onclick=over;$('clr').onclick=()=>{d.pages=[];d.auto=false;save();sdsBox()}}
}
async function run(f){if(busy)return;busy=true;tell('読み込んでいます…');let m='';try{m=await f()||''}catch(e){console.log('SDS',e&&e.message);m='このSDSは開けませんでした。写真で入れてください。'}busy=false;if(view!=='form')return;save();sdsBox();if(m)tell(m)}
async function shrink(f,max,q){const u=URL.createObjectURL(f);try{const i=new Image();i.src=u;await i.decode();const s=Math.min(1,max/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=i.naturalWidth*s;c.height=i.naturalHeight*s;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);return c.toDataURL('image/jpeg',q)}finally{URL.revokeObjectURL(u)}}
let lib=null;
async function pdfLib(){if(lib)return lib;const p=await import('./pdf.js');p.GlobalWorkerOptions.workerSrc=new URL('pdf.worker.js',document.baseURI).href;const maps=await(await fetch('cmaps.json')).json();
 class CM{constructor(){}async fetch({name}){const b=maps[name];if(!b)throw new Error('cmap '+name);return{cMapData:Uint8Array.from(atob(b),c=>c.charCodeAt(0)),isCompressed:true}}}
 return lib={p,CM}}
async function pdf(f){
 const me=d,{p,CM}=await pdfLib();const doc=await p.getDocument({data:new Uint8Array(await f.arrayBuffer()),CMapReaderFactory:CM,cMapUrl:'x/',cMapPacked:true,useWorkerFetch:false,isEvalSupported:false,verbosity:0}).promise;
 const N=Math.min(doc.numPages,40),pages=[];let txt='';
 for(let i=1;i<=N;i++){tell(`読み込んでいます… ${i}／${N}枚`);const g=await doc.getPage(i),b=g.getViewport({scale:1}),v=g.getViewport({scale:1100/b.width}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;await g.render({canvasContext:c.getContext('2d'),viewport:v,background:'#fff'}).promise;pages.push(c.toDataURL('image/jpeg',.72));c.width=c.height=0;
  const rows=[];for(const t of (await g.getTextContent()).items){if(!t.str.trim())continue;const y=t.transform[5];let r=rows.find(r=>Math.abs(r.y-y)<3);if(!r)rows.push(r={y,a:[]});r.a.push([t.transform[4],t.str])}
  txt+=rows.sort((a,b)=>b.y-a.y).map(r=>r.a.sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join(' ')).join('\n')+'\n'}
 const cut=doc.numPages>N;doc.destroy();if(d!==me)return;
 d.pages=pages;d.fromPdf=true;const r=readSds(txt);window.LAST=r;
 for(const k of ['pict','mask','hand','eye','body','harm','vent','fire','ext'])d[k]=r.found?r[k]:[];
 d.cls=r.found?r.cls:'';d.toku=r.found&&r.toku;d.aid=r.found?r.aid:{};d.auto=r.found;d.date=r.date||'';d.maker=r.found?r.maker:'';d.ingr=r.found?r.ingr:'';d.miss=r.miss;if(!d.name&&r.found&&r.name){d.name=r.name;$('nm').value=r.name}
 choose();
 return (r.found?'':'このPDFからは文字を読み取れませんでした。SDSを見ながら、下を選んでください。')+(cut?`長いので最初の${N}枚だけ入れました。`:'');
}
function choose(){
 $('ch').innerHTML=`<h3>SDSの日付（改訂日）</h3><input type="date" id="dt" aria-label="SDSの日付">
 <h3>メーカー名（1項）</h3><input type="text" id="f-maker" data-f="maker" aria-label="メーカー名"><h3>含まれる成分と濃度（3項）</h3><textarea id="f-ingr" data-f="ingr" rows="5" aria-label="含まれる成分と濃度" placeholder="1行に1つ（例：トルエン 18.1%）"></textarea>${d.auto?`<p class="warn" style="margin:6px 0 0">${!d.ingr||d.miss?'成分を全部は読めていません。SDSの3項を見て入れてください。':'成分は、SDSの3項と1つずつ見比べてください。'}</p>`:''}
 <h3>現場の保管場所</h3><input type="text" id="f-place" data-f="place" aria-label="現場の保管場所" placeholder="例：1階 資材置き場">
 <h3>マーク（SDSの2項）</h3><div class="pk" data-k="pict">${Object.entries(OPT.pict).map(([k,n])=>`<button type="button" data-v="${k}" aria-pressed="${d.pict.includes(k)}"><img src="p/g-${k}.png" alt="">${n}</button>`).join('')}</div>
 <h3>有機溶剤の種類（15項）</h3><div class="ch" data-k="cls">${[['1','第1種'],['2','第2種'],['3','第3種'],['0','書かれていない']].map(([v,n])=>`<button type="button" data-v="${v}" aria-pressed="${d.cls===v}">${n}</button>`).join('')}<button type="button" data-v="toku" aria-pressed="${d.toku}">特定化学物質にも当たる</button></div>
 <h3>マスク（8項）</h3>${chips('mask')}<h3>手</h3>${chips('hand')}<h3>目</h3>${chips('eye')}<h3>体</h3>${chips('body')}
 <h3>体への害（2項）</h3>${chips('harm')}<h3>換気（7・8項）</h3>${chips('vent')}<h3>火気（7項）</h3>${chips('fire')}<h3>燃えたときの消し方（5項）</h3>${chips('ext')}
 <h3>具合が悪くなったら（4項）</h3>${Object.entries(AID).map(([k,n])=>`<label for="a-${k}"><b>${n}</b></label><textarea id="a-${k}" data-a="${k}" placeholder="SDSの4項を写す"></textarea><button type="button" class="link" data-u="${k}" ${d.aid[k]?'hidden':''}>よくある文を入れる</button>`).join('')}
 <h3>ほかの注意（なくてもよい）</h3><textarea id="mo" aria-label="ほかの注意"></textarea>
 <p class="warn">登録する前に、もう一度SDSと見比べてください。間違えると、中毒・やけど・火事につながります。先に選ばれている所にも、間違いや抜けがあります。</p>
 ${mem[d.id]?'<p style="margin-top:24px"><button type="button" class="link" id="rm">この商品を消す</button></p>':''}`;
 $('dt').value=d.date;$('dt').onchange=e=>{d.date=e.target.value;save()};$('mo').value=d.memo;$('mo').oninput=e=>{d.memo=e.target.value;save()};
 for(const t of $('ch').querySelectorAll('[data-f]')){t.value=d[t.dataset.f];t.oninput=()=>{d[t.dataset.f]=t.value;save()}}
 for(const t of $('ch').querySelectorAll('[data-a]')){t.value=d.aid[t.dataset.a]||'';t.oninput=()=>{d.aid[t.dataset.a]=t.value;save()}}
 if($('rm'))$('rm').onclick=()=>{const b=$('rm');if(b.dataset.y){del(d.id);del('draft');d=null;home()}else{b.dataset.y=1;b.textContent='本当に消す（元に戻せません）'}};
 $('ch').onclick=e=>{const u=e.target.closest('[data-u]');if(u){const k=u.dataset.u;d.aid[k]=USUAL[k];$('a-'+k).value=USUAL[k];u.hidden=true;save();return}
  const b=e.target.closest('[data-v]');if(!b)return;const g=b.parentElement.closest('[data-k]'),k=g.dataset.k,v=b.dataset.v;
  if(v==='toku')d.toku=!d.toku;else if(k==='cls')d.cls=d.cls===v?'':v;else{const a=d[k],i=a.indexOf(v);i<0?a.push(v):a.splice(i,1);if(k==='mask'&&i<0)d.mask=v.startsWith('SDSに')?[v]:a.filter(x=>!x.startsWith('SDSに'))}
  for(const x of g.querySelectorAll('[data-v]'))x.setAttribute('aria-pressed',x.dataset.v==='toku'?d.toku:k==='cls'?d.cls===x.dataset.v:d[k].includes(x.dataset.v));save()};
}
function over(s='閉じて選びに戻る'){const o=document.createElement('div');o.id='ov';o.innerHTML='<div id="pages"></div><button class="btn">'+s+'</button>';d.pages.forEach(u=>{const i=new Image();i.src=u;o.firstChild.append(i)});o.lastChild.onclick=()=>o.remove();document.body.append(o)}
async function done(){
 const ng=!d.name.trim()?['nm','名前を入れてください。']:!d.pages.length?['sd','SDSを入れてください。']:null;
 if(ng){$(ng[0]).scrollIntoView({block:'center'});if(ng[0]==='nm')$('nm').focus();tell(ng[1]);$('ok').textContent=ng[1];setTimeout(()=>{if($('ok'))$('ok').textContent='見比べた。登録する'},2500);return}
 clearTimeout(sv);d.name=d.name.trim();const t=d;const ok=await put(t.id,t);await del('draft');d=null;item(t);if(!ok){const p=document.createElement('p');p.className='old';p.textContent='この端末に残せませんでした。閉じると消えます。';$('m').prepend(p)}
}
// ---- 見る ----
const say=(t,k)=>t[k].length?t[k].map(esc).join('<br>'):'未入力';
const one=s=>s.split('\n').map(v=>v.trim()).filter(Boolean).join('、');
const lack=t=>[...['maker','ingr','place'].filter(k=>!t[k].trim()),...(t.cls===''?['cls']:[]),...['mask','hand','eye','body','harm','vent','fire','ext'].filter(k=>!t[k].length)].map(k=>NAMES[k]).concat(Object.keys(AID).filter(k=>!(t.aid[k]||'').trim()).map(k=>'応急処置の「'+AID[k]+'」'));
function item(t){
 view='item';cur=t;bar('使う前に見る',true,'<button class="btn w" id="bS">SDSを見る</button><button class="btn" id="bP">貼る紙を作る</button>');
 const y=years(t.date);
 $('m').innerHTML=`<div class="top">${t.photo?`<img src="${t.photo}" alt="">`:''}<div><h2>${esc(t.name)}</h2><span class="cls c${t.cls}">${CLS[t.cls]}</span></div></div>
 ${y>=5?`<p class="old">このSDSは${y}年前の物です。新しいSDSがあるか、買った店に確認してください。</p>`:''}
 <p class="warn">登録した人が選んだ内容です。使う前に必ずSDSで確かめてください。違うときはSDSが正しいです。</p>
 ${t.pict.length?`<div class="pic">${t.pict.map(p=>`<div><img src="p/g-${p}.png" alt="">${OPT.pict[p]}</div>`).join('')}</div>`:''}
 <h3>つける物</h3><div class="ppe">${PPE.map(k=>`<div>${svg(IC[k])}${k==='mask'&&t.mask[0]?.startsWith('SDSに')?'マスクの種類の記載なし<br>職長に確認':say(t,k)}</div>`).join('')}</div>
 <h3>場所と火</h3><div class="row">${['vent','fire','ext'].map(k=>`<p><b>${NAMES[k]}</b>${say(t,k).replace(/<br>/g,'、')}</p>`).join('')}${t.memo?`<p><b>ほかの注意</b>${esc(t.memo)}</p>`:''}</div>
 <h3>具合が悪くなったら</h3><div class="row">${Object.entries(AID).map(([k,n])=>`<p><b>${n}</b>${esc(t.aid[k]||'未入力。SDSの4項を見る')}</p>`).join('')}<p><b>意識がない・息がおかしい</b>すぐ119番。SDSを見せる。</p></div>
 <h3>商品のこと</h3><div class="row">${['maker','ingr','place'].map(k=>`<p><b>${NAMES[k]}</b>${esc(one(t[k]))||'未入力'}</p>`).join('')}<p><b>${NAMES.harm}</b>${say(t,'harm').replace(/<br>/g,'、')}</p></div>
 ${t.toku?'<p class="msg">特定化学物質にも当たります。</p>':''}
 <p class="note">SDSの日付：${jd(t.date)}</p><button class="link" id="ed">登録を直す</button>`;
 $('bS').onclick=()=>{view='sds';bar('SDS '+t.name,true);$('m').innerHTML='<div id="pages"></div>';t.pages.forEach((u,i)=>{const m=new Image();m.alt='SDS '+(i+1)+'枚目';m.src=u;$('pages').append(m)});scrollTo(0,0)};
 $('bP').onclick=()=>paper();$('ed').onclick=()=>{d=structuredClone(t);form()};scrollTo(0,0);
}
const load=s=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>j(new Error('img'));i.src=s});
async function paper(go){
 const t=cur;view='paper';bar('貼る紙（A4）',true);const L=lack(t);
 if(L.length){$('m').innerHTML=`<h2>まだ入っていない所があります</h2><div class="row">${L.map(x=>`<p>${x}</p>`).join('')}</div><p class="lead" style="margin-top:14px">SDSを見て入れてから、紙を作ります。</p><button class="btn" id="fx">入れに行く</button>`;$('fx').onclick=()=>{d=structuredClone(t);form();$('ch').scrollIntoView()};scrollTo(0,0);return}
 if(go!==true){const j=k=>t[k].map(esc).join('、');$('m').innerHTML=`<h2>紙にする前の最後の確認</h2><p class="warn">この紙を見て、みんなが保護具を決めます。間違えると、中毒・やけど・火事につながります。SDSと1つずつ見比べてください。</p><div class="row"><p><b>商品名と日付</b>${esc(t.name)}（SDS ${jd(t.date)}）</p>${['maker','ingr','place'].map(k=>`<p><b>${NAMES[k]}</b>${esc(one(t[k]))}</p>`).join('')}<p><b>有機溶剤の種類</b>${CLS[t.cls]}${t.toku?'、特定化学物質にも当たる':''}</p><p><b>マーク</b>${t.pict.map(p=>OPT.pict[p]).join('、')||'なし'}</p>${PPE.map(k=>`<p><b>${NAMES[k]}</b>${j(k)}</p>`).join('')}<p><b>${NAMES.vent}</b>${j('vent')}</p><p><b>${NAMES.fire}</b>${j('fire')}</p><p><b>${NAMES.ext}</b>${j('ext')}</p><p><b>${NAMES.harm}</b>${j('harm')}</p>${Object.entries(AID).map(([k,n])=>`<p><b>${n}</b>${esc(t.aid[k])}</p>`).join('')}${t.memo?`<p><b>ほかの注意</b>${esc(t.memo)}</p>`:''}</div><p style="margin:14px 0"><button class="btn w" id="cs">SDSを見る</button></p><button class="btn" id="go">全部SDSと合っている。紙を作る</button><p style="margin-top:18px"><button class="link" id="fx2">違う所を直す</button></p>`;$('go').onclick=()=>paper(true);$('cs').onclick=()=>{d=t;over('閉じて確認に戻る');d=null};$('fx2').onclick=()=>{d=structuredClone(t);form()};scrollTo(0,0);return}
 $('m').innerHTML='<p id="pm">作っています…</p><div id="paper"></div>';scrollTo(0,0);
 try{
 const W=1240,H=1754,M=60,c=document.createElement('canvas');c.width=W*2;c.height=H*2;const x=c.getContext('2d');x.scale(2,2);
 const F=(s,b)=>x.font=`${b?700:400} ${s}px "Hiragino Sans","Noto Sans JP","Yu Gothic UI",Meiryo,sans-serif`;
 const wrap=(s,w)=>{const o=[];let l='';for(const ch of s){if(ch==='\n'){o.push(l);l='';continue}if(x.measureText(l+ch).width>w&&!'、。）」'.includes(ch)){o.push(l);l=''}l+=ch}if(l)o.push(l);return o};
 const text=(s,X,Y,w,z,b)=>{F(z,b);for(const l of wrap(s,w)){x.fillText(l,X,Y);Y+=z*1.38}return Y};
 const gp=await Promise.all(t.pict.map(p=>load(`p/g-${p}.png`))),pp=await Promise.all(PPE.map(k=>load('data:image/svg+xml,'+encodeURIComponent(svg(IC[k]).replace('<svg','<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"').replace(/currentColor/g,'#111'))))),ph=t.photo?await load(t.photo):null;
 const draw=K=>{const S=v=>Math.round(v*K),w=W-2*M;
  x.fillStyle='#fff';x.fillRect(0,0,W,H);x.textBaseline='top';x.textAlign='left';
  x.fillStyle={'1':'#d3121b','2':'#ffd800','3':'#0b57b8'}[t.cls]||'#e8eaed';x.fillRect(0,0,W,118);x.fillStyle=t.cls==='1'||t.cls==='3'?'#fff':'#111';F(56,1);x.fillText(CLS[t.cls],M,32);
  x.fillStyle='#111';let y=138;const tw=ph?w-250:w;if(ph){const s=Math.min(ph.width,ph.height);x.drawImage(ph,(ph.width-s)/2,(ph.height-s)/2,s,s,W-M-230,138,230,230)}
  let z=54;F(z,1);while(x.measureText(t.name).width>tw&&z>36)F(--z,1);y=text(t.name,M,y,tw,z,1);
  y=text('メーカー：'+one(t.maker),M,y,tw,30,1);
  y=text('SDSの日付：'+jd(t.date)+(t.toku?'　特定化学物質にも当たる':''),M,y,tw,26)+10;
  const n=gp.length,gs=Math.min(120,(tw-10*n)/Math.max(n,1)-16);gp.forEach((g,i)=>{const X=M+i*Math.max(gs+16,Math.min(170,tw/n));x.drawImage(g,X,y,gs,gs);F(Math.min(22,gs/5.4),1);x.textAlign='center';x.fillText(OPT.pict[t.pict[i]],X+gs/2,y+gs+4);x.textAlign='left'});y=Math.max(n?y+gs+46:y,ph?384:0);
  const head=s=>{x.fillStyle='#1d1f21';x.fillRect(M,y,w,S(44));x.fillStyle='#fff';F(S(28),1);x.fillText(s,M+14,y+S(8));x.fillStyle='#111';y+=S(54)};
  head('つける物（保護具）');const cw=w/4;let mx=y;x.textAlign='center';PPE.forEach((k,i)=>{const X=M+i*cw+cw/2;x.drawImage(pp[i],X-48,y,96,96);let Y=y+102;for(const v of t[k][0].startsWith('SDSに')?['種類の記載なし','職長に確認']:t[k])Y=text(v,X,Y,cw-14,S(25),1);mx=Math.max(mx,Y)});x.textAlign='left';y=mx+10;
  const B=S(26),p=s=>y=text(s,M+6,y,w-12,B);
  head('含まれる成分');p(one(t.ingr));y+=10;
  head('体への害と症状');p(t.harm.join('、'));y+=10;
  head('取扱いの注意');p('換気：'+t.vent.join('、'));p('火気：'+t.fire.join('、'));p('消火：'+t.ext.join('、'));p('保管場所：'+one(t.place));if(t.memo)p('注意：'+t.memo);y+=10;
  head('具合が悪くなったら（応急処置）');for(const [k,n] of Object.entries(AID))p(n+'：'+t.aid[k]);
  y=text('意識がない・息がおかしいときは、すぐ119番',M+6,y+6,w,S(32),1)+4;
  return text('注意：この紙は、登録した人がSDSを見て選んだ内容です。使う前に必ずSDSの原本で確かめてください。違うときはSDSが正しいです。',M+6,y,w-12,Math.max(24,S(24)),1)};
 let y=9999;for(let K=1.5;K>=.6&&y>1700;K-=.03)y=draw(K);window.PAPER_Y=y;
 const im=new Image();im.alt='貼る紙 '+t.name;const u=c.toDataURL('image/jpeg',.9);im.src=u;if(view!=='paper'||cur!==t)return;$('paper').append(im);
 $('pm').innerHTML=y>1734?'<b class="old">文が長くて紙に入りきりません。登録を直して短くしてください。</b>':'';if(y<=1734)outBar([u],'掲示_'+t.name);
 }catch(e){$('pm').textContent='紙を作れませんでした。もう一度押してください。'}
}
// 印刷とPDFのボタン
function outBar(urls,name){
 $('pm').innerHTML=(canPrint()?'':'<b>この試作の置き場では、直接の印刷が止められています。PDFにしてから印刷してください。</b>');$('pm').hidden=canPrint();
 $('foot').hidden=false;$('fb').innerHTML=(canPrint()?'<button class="btn" id="oP">印刷する</button>':'')+'<button class="btn '+(canPrint()?'w':'')+'" id="oF">PDFにする</button>';
 if($('oP'))$('oP').onclick=()=>print();
 // 押してから作ると共有の画面が出ない端末があるので、先に作っておく
 const pdf=makePdf(urls);pdf.catch(()=>{});
 $('oF').onclick=async()=>{const b=$('oF');b.disabled=true;let s='';try{s=await givePdf(await pdf,name.replace(/[\\/:*?"<>|\s]+/g,'_')+'.pdf')}catch(e){s='PDFを作れませんでした。もう一度押してください。'}b.disabled=false;if($('pm')&&s){$('pm').hidden=false;$('pm').innerHTML='<b></b>';$('pm').firstChild.textContent=s;scrollTo(0,0)}};
}
// ---- 届 ----
const SITE=[['date','届の日付','date'],['jigyo','事業所の名称（現場名）'],['shocho','所長名'],['ichiji','一次企業名'],['shiyo','使用企業名（二次）'],['dairi','現場代理人（現場責任者）'],['basho','使用場所'],['hokan','保管場所'],['kikai','使用機械又は工具'],['from','使う期間：始まり（予定）','date'],['to','使う期間：終わり（予定）','date'],['shunin','作業主任者の氏名'],['kanri','化学物質管理者の氏名'],['hogo','保護具着用管理責任者の氏名'],['kanki','換気等対策']];
const kind=t=>[+t.cls>0?'第'+t.cls+'種有機溶剤':'',t.toku?'特定化学物質':''].filter(Boolean).join('・');
function todoke(){
 view='todoke';bar('持込使用届を作る',true,'<button class="btn" id="mk">見比べた。届を作る</button>');
 const s=mem.site=Object.assign({pick:{},sds:'有',tejun:''},mem.site),a=items();for(const k in s.pick)if(!mem[k])delete s.pick[k];
 const keep=()=>{clearTimeout(sv);sv=setTimeout(()=>put('site',s),400)};
 const yn=(k,l)=>`<h3>${l}</h3><div class="ch" data-y="${k}">${['有','無'].map(v=>`<button type="button" data-v="${v}" aria-pressed="${s[k]===v}">${v}</button>`).join('')}</div>`;
 $('m').innerHTML=`<h2>1　載せる商品</h2><div class="ch" id="pk">${a.map(t=>`<button type="button" data-v="${t.id}" aria-pressed="${!!s.pick[t.id]}">${esc(t.name)}</button>`).join('')}</div><div id="pl"></div>
 <h2>2　現場と使い方</h2><p class="lead">一度入れると、次も残っています。空けた所は空欄で出ます。</p>${SITE.map(([k,l,ty])=>`<label class="lb" for="s-${k}">${l}</label><input type="${ty||'text'}" id="s-${k}" data-s="${k}">`).join('')}
 ${yn('tejun','作業手順書の添付')}${yn('sds','SDSの添付')}
 <p class="warn">出す前に、商品名・種別・成分をSDSともう一度見比べてください。先に入っている内容にも、間違いや抜けがあります。</p><p class="msg" id="say"></p>`;
 const list=()=>{$('pl').innerHTML=a.filter(t=>s.pick[t.id]).map(t=>`<div class="row" style="margin-top:10px;padding-bottom:12px"><p style="border:0"><strong>${esc(t.name)}</strong></p><label class="lb" for="q-${t.id}">搬入量</label><input type="text" id="q-${t.id}" data-q="${t.id}" placeholder="例：420ml×6本"><label class="lb" for="k-${t.id}">種別</label><input type="text" id="k-${t.id}" data-k2="${t.id}">${t.maker.trim()&&t.ingr.trim()?'':'<p class="old" style="border:0">メーカー名か成分がまだ入っていません。登録を直すと入ります。</p>'}</div>`).join('');
  for(const e of $('pl').querySelectorAll('[data-q]')){e.value=s.pick[e.dataset.q].qty;e.oninput=()=>{s.pick[e.dataset.q].qty=e.value;keep()}}
  for(const e of $('pl').querySelectorAll('[data-k2]')){e.value=s.pick[e.dataset.k2].kind;e.oninput=()=>{s.pick[e.dataset.k2].kind=e.value;keep()}}};
 list();
 $('pk').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;const k=b.dataset.v;if(s.pick[k])delete s.pick[k];else{s.pick[k]={qty:'',kind:kind(mem[k])};if(!s.hokan&&mem[k].place){s.hokan=mem[k].place;$('s-hokan').value=s.hokan}}b.setAttribute('aria-pressed',!!s.pick[k]);keep();list()};
 for(const e of $('m').querySelectorAll('[data-s]')){e.value=s[e.dataset.s]||'';e.oninput=()=>{s[e.dataset.s]=e.value;keep()}}
 for(const g of $('m').querySelectorAll('[data-y]'))g.onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;const k=g.dataset.y;s[k]=s[k]===b.dataset.v?'':b.dataset.v;for(const x of g.children)x.setAttribute('aria-pressed',s[k]===x.dataset.v);keep()};
 $('mk').onclick=()=>{const p=a.filter(t=>s.pick[t.id]);if(!p.length){$('mk').textContent='載せる商品を選んでください';$('pk').scrollIntoView({block:'center'});setTimeout(()=>{if($('mk'))$('mk').textContent='見比べた。届を作る'},2500);return}
  clearTimeout(sv);put('site',s);const r=p.map(t=>({name:t.name,maker:one(t.maker),ingr:t.ingr,...s.pick[t.id]})),N=Math.ceil(r.length/5),g=[];for(let i=0;i<N;i++)g.push(drawTodoke(s,r.slice(i*5,i*5+5),i+1,N));
  view='tdkp';bar('持込使用届（A4）',true);const ov=[...new Set(g.flatMap(v=>v.over))];$('m').innerHTML='<p id="pm"></p>'+(ov.length?'<p class="old">長くて欄に入らない所があります。短くしてください：'+ov.map(esc).join('、')+'</p>':'')+'<div id="paper">'+g.map((v,i)=>`<img src="${v.url}" alt="届 ${i+1}枚目">`).join('')+'</div>';window.OVER=ov;outBar(g.map(v=>v.url),'持込使用届_'+(s.jigyo||''));scrollTo(0,0)};
 scrollTo(0,0);
}
$('back').onclick=()=>{if(view==='tdkp')return todoke();if(view==='todoke'){clearTimeout(sv);put('site',mem.site);return home()}if(view==='sds'||view==='paper')return item(cur);if(view==='form'){clearTimeout(sv);const t=mem[d.id];if(d.name||d.photo||d.pages.length)put('draft',d);d=null;return t?item(t):home()}home()};
window.SDSAPP={items,get d(){return d}};
loadAll().then(home);
}
