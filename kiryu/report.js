// 結果を1枚（A4たて）にまとめて描き、PDFにする。外の部品は使わない。紙の1点＝1/200インチ（1654×2339）
const RF='"BIZ UDPGothic","Hiragino Sans","Yu Gothic UI",Meiryo,sans-serif';
// 紙と、字・線・折り返し・画像の道具
function paper(){
  const W=1654,H=2339,M=80,w=W-2*M,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),INK='#22272a',SUB='#555c61',LN='#b9bfc3',T=(s,x,y,z,o={})=>{g.font=`${o.b?'bold ':''}${z}px ${RF}`;g.fillStyle=o.c||INK;g.textAlign=o.a||'left';g.textBaseline='alphabetic';g.fillText(s,x,y,o.m||undefined)},rule=(y,x=M,l=w)=>{g.fillStyle=LN;g.fillRect(x,y,l,2)};
  // 文を幅に合わせて折る。行の頭に 、。）などが来ないようにし、数字と英字は途中で切らない
  const wrap=(s,z,mw,b)=>{g.font=`${b?'bold ':''}${z}px ${RF}`;const L=[];let l='';for(const t of String(s).match(/[A-Za-z0-9.,:%℃³²#×+\-−/]+|[\s\S]/g)||[]){if(l&&g.measureText(l+t).width>mw&&!/^[、。）」・，．ー％]/.test(t)){L.push(l);l=t.trimStart()}else l+=t}if(l)L.push(l);return L};
  const fitBox=(im,x,y,bw,bh,bg)=>{const k=Math.min(bw/im.width,bh/im.height),a=im.width*k,b=im.height*k;if(bg){g.fillStyle=bg;g.fillRect(x,y,bw,bh)}g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(im,x+(bw-a)/2,y+(bh-b)/2,a,b)};
  g.fillStyle='#fff';g.fillRect(0,0,W,H);
  const top=D=>{let y=M;const tl=wrap(D.title||D.name,44,w-300,1).slice(0,2);T(D.date,W-M,y+34,24,{a:'right',c:SUB});for(const s of tl){y+=44;T(s,M,y,44,{b:1});y+=10}y+=28;T((D.title?D.name+'　':'')+D.sub,M,y,24,{c:SUB});y+=18;rule(y);return y+14};
  const keys=(D,y)=>{let x=M;for(const [col,s] of D.keys){g.fillStyle=col;g.strokeStyle=SUB;g.lineWidth=1.5;g.beginPath();g.arc(x+9,y+22,9,0,7);g.fill();g.stroke();T(s,x+26,y+30,21);x+=46+g.measureText(s).width}};
  const scale=(x,y,l,q)=>{const gr=g.createLinearGradient(x+130,0,x+l-190,0);q.ramp.forEach((c,i,A)=>gr.addColorStop(i/(A.length-1),`rgb(${c})`));T(q.lo,x+118,y+17,20,{a:'right'});g.fillStyle=gr;g.fillRect(x+130,y,l-320,20);T(q.hi,x+l-178,y+17,20)};
  return {W,H,M,w,c,g,INK,SUB,LN,T,rule,wrap,fitBox,top,keys,scale}}
// D：{title 件名, date, sub, facts:[[名前,値,ひとこと]], pic:(幅,高さ)=>画像, keys:[[色,文]], plan 画像, cut:{img,title,lo,hi,ramp}, bars:[{title,rows:[[名前,値か null,文,今か]],max,mark,find}], cond:[[名前,文]], notes:[文]}
function drawReport(D){
  const {W,H,M,w,c,g,INK,SUB,T,rule,wrap,fitBox,top,keys,scale}=paper();
  let y=top({...D,name:'気流の計算結果'});
  // 大事な数字
  const fw=w/D.facts.length;let fy=0;D.facts.forEach(([n,v,s],i)=>{const x=M+i*fw;T(n,x,y+28,22,{c:SUB,m:fw-16});let z=50;g.font=`bold ${z}px ${RF}`;while(z>26&&g.measureText(v).width>fw-20)g.font=`bold ${--z}px ${RF}`;T(v,x,y+84,z,{b:1});const L=wrap(s,21,fw-20).slice(0,2);L.forEach((t,j)=>T(t,x,y+116+j*27,21));fy=Math.max(fy,116+(L.length-1)*27)});y+=fy+24;
  // 下から決める：条件と注意の高さを測り、残りを図に使う。入らないときは字を小さく、それでも多いときは条件を減らす
  const nz=20,NL=D.notes.flatMap(s=>wrap('・'+s,nz,w)),nh=NL.length*28+22,PH=400,BR=40,bh=D.bars.length?Math.max(...D.bars.map(b=>b.rows.length*BR+48+wrap(b.find,21,(w-40)/D.bars.length).length*29))+20:0,mid=PH+94;let z=25,C,ch;const mk=()=>{C=D.cond.map(([n,s])=>[n,wrap(s,z,w-230)]);ch=C.reduce((a,[,L])=>a+L.length*z*1.38+9,0)+46};mk();
  const room=()=>H-M-y-nh-ch-mid-bh-(D.keys.length?52:14);while(room()<560&&z>20){z--;mk()}while(room()<470){const o=C.reduce((a,b)=>b[1].length>a[1].length?b:a);if(o[1].length<3)break;o[1]=o[1].slice(0,-1);o[1][o[1].length-1]=o[1].at(-1).slice(0,-2)+'…';ch=C.reduce((a,[,L])=>a+L.length*z*1.38+9,0)+46}
  const ph=Math.round(Math.min(D.bars.length?820:1120,Math.max(380,room())));fitBox(D.pic(w,ph),M,y,w,ph,'#171a1c');y+=ph;if(D.keys.length){keys(D,y);y+=52}else y+=14;
  // 配置と断面
  const half=(w-40)/2,x2=M+half+40;T('上から見た配置（上が奥）',M,y+28,24,{b:1});fitBox(D.plan,M,y+42,half,PH,'#fff');T(D.cut.title,x2,y+28,24,{b:1});if(D.cut.img)fitBox(D.cut.img,x2,y+42,half,PH-34,'#171a1c');
  scale(x2,y+42+PH-22,half,D.cut);y+=mid-26;
  // 比べの棒
  const bw=(w-40*(D.bars.length-1))/D.bars.length;y+=10;D.bars.forEach((b,i)=>{const x=M+i*(bw+40),nw=210,vw=150,lw=bw-nw-vw;T(b.title,x,y+26,24,{b:1,m:bw});let q=y+42;for(const [n,v,s,now] of b.rows){T(n,x,q+27,22,{b:now,m:nw-12});g.fillStyle='#eceeef';g.fillRect(x+nw,q+8,lw,24);if(v>0){g.fillStyle=now?'#1f6fd0':'#8dbcf0';g.fillRect(x+nw,q+8,lw*Math.min(1,v/b.max),24)}if(b.mark){g.fillStyle=INK;g.fillRect(x+nw+lw*b.mark/b.max-1.5,q+3,3,34)}T(s,x+nw+lw+12,q+27,22,{b:now,m:vw-12});q+=BR}wrap(b.find,21,bw).forEach((s,j)=>T(s,x,q+28+j*29,21))});y+=bh;
  // 条件と注意
  rule(y);y+=12;for(const [n,L] of C){T(n,M,y+z*1.08,z,{b:1,m:215});for(const s of L){T(s,M+230,y+z*1.08,z);y+=z*1.38}y+=9}y=Math.max(y+8,H-M-nh);rule(y);y+=8;for(const s of NL){y+=28;T(s,M,y,nz,{c:SUB})}
  return c}
// 2つの案を左右に並べた紙。D：{title, date, sub, names:[左,右], rows:[[名前,左,右,差]], A・B:{pic,plan,cut 画像, cutName,lo,hi,ramp}, keys, diff:[[名前,左,右]], same:[文], notes:[文]}
function drawCompare(D){const {W,H,M,w,c,g,INK,SUB,T,rule,wrap,fitBox,top,keys,scale}=paper(),half=(w-40)/2,x2=M+half+40,S=[[D.A,M],[D.B,x2]];let y=top({...D,name:'気流の計算結果　2つの案の比べ'});
  // 数字の表
  const X=[M+470,M+830,M+1190];g.fillStyle='#eceeef';g.fillRect(M,y,w,44);D.names.forEach((n,i)=>T(n,X[i],y+31,24,{b:1,m:340}));T('差（右−左）',X[2],y+31,24,{b:1});y+=44;D.rows.forEach(([n,a,b,d],i)=>{const z=i?25:30,h=i?40:48;T(n,M+10,y+h-12,i?23:25,{b:!i,m:445});T(a,X[0],y+h-12,z,{b:!i,m:340});T(b,X[1],y+h-12,z,{b:!i,m:340});T(d,X[2],y+h-12,z,{b:d!=='同じ',c:d==='同じ'?SUB:INK,m:300});y+=h;g.fillStyle='#dfe2e4';g.fillRect(M,y,w,1)});y+=16;
  // 条件の高さを先に測る。入らないときは字を小さく、それでも多いときは「…」で切る
  const nz=20,NL=D.notes.flatMap(s=>wrap('・'+s,nz,w)),nh=NL.length*28+22,nw=190,cw=(w-nw-30)/2;let PL=290,CT=240,z=24,F,SL,ch;const mk=()=>{F=D.diff.map(([n,a,b])=>[n,wrap(a,z,cw),wrap(b,z,cw)]);SL=D.same.length?wrap('同じ条件　'+D.same.join('／'),z-2,w):[];size()},size=()=>{ch=52+(F.length?F.reduce((a,[,p,q])=>a+Math.max(p.length,q.length)*z*1.36+9,0):40)+(SL.length?SL.length*(z-2)*1.4+16:0)};mk();
  const room=()=>H-M-nh-ch-y-(40+(D.keys.length?52:14)+34+PL+16+34+CT+34+18);while(room()<400&&z>20){z--;mk()}const cutL=(L,n)=>{if(L.length>n){L.length=n;L[n-1]=L[n-1].slice(0,-2)+'…'}};if(room()<330){cutL(SL,2);size()}for(let m=8;room()<330&&m>0;m--){for(const [,p,q] of F){cutL(p,m);cutL(q,m)}size()}while(room()<330&&F.length>1){F.pop();F.at(-1)[0]+=' ほか';size()}
  const ph=Math.round(Math.min(half/1.454,Math.max(300,room()))),ex=Math.max(0,room()-ph);PL+=Math.min(150,ex*.45);CT+=Math.min(170,ex*.55);
  // 図：左が1つ目、右が2つ目
  S.forEach(([a,x],i)=>T(D.names[i],x,y+28,26,{b:1,m:half}));y+=40;for(const [a,x] of S)fitBox(a.pic,x,y,half,ph,'#171a1c');y+=ph;if(D.keys.length){keys(D,y);y+=52}else y+=14;
  for(const [a,x] of S){T('上から見た配置（上が奥）',x,y+24,22,{b:1});fitBox(a.plan,x,y+34,half,PL,'#fff')}y+=34+PL+16;for(const [a,x] of S){T(a.cutName,x,y+24,22,{b:1});if(a.cut)fitBox(a.cut,x,y+34,half,CT,'#171a1c');scale(x,y+34+CT+10,half,a)}y+=34+CT+34+18;
  // 違う条件・同じ条件
  rule(y);y+=36;T('違う条件',M,y,24,{b:1});if(F.length)D.names.forEach((n,i)=>T(n,M+nw+i*(cw+30),y,22,{b:1,c:SUB,m:cw}));y+=12;if(!F.length){T('この紙に載せている条件には、違いがありません（ほかの細かい条件が違います）。',M,y+28,22);y+=40}for(const [n,p,q] of F){T(n,M,y+z*1.08,z,{b:1,m:nw-12});p.forEach((s,i)=>T(s,M+nw,y+z*1.08+i*z*1.36,z));q.forEach((s,i)=>T(s,M+nw+cw+30,y+z*1.08+i*z*1.36,z));y+=Math.max(p.length,q.length)*z*1.36+9}
  if(SL.length){y+=8;for(const s of SL){T(s,M,y+z,z-2,{c:SUB});y+=(z-2)*1.4}}
  y=Math.max(y+8,H-M-nh);rule(y);y+=8;for(const s of NL){y+=28;T(s,M,y,nz,{c:SUB})}
  return c}
// 1枚の画像（JPEG）を、A4の1ページの PDF に入れる
function pdfOf(jpg,W,H,title){const E=new TextEncoder(),out=[],pos=[];let n=0;const put=b=>{b=typeof b==='string'?E.encode(b):b;out.push(b);n+=b.length},obj=(i,s,d)=>{pos[i]=n;put(`${i} 0 obj\n${s}\n`);if(d){put('stream\n');put(d);put('\nendstream\n')}put('endobj\n')},hex='<FEFF'+[...Array(title.length).keys()].map(i=>title.charCodeAt(i).toString(16).padStart(4,'0')).join('').toUpperCase()+'>',cs=E.encode('q 595.28 0 0 841.89 0 0 cm /I Do Q');
  put('%PDF-1.4\n');put(new Uint8Array([37,226,227,207,211,10]));obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,'<</Type/Pages/Kids[3 0 R]/Count 1>>');obj(3,'<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>');obj(4,`<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>`,jpg);obj(5,`<</Length ${cs.length}>>`,cs);obj(6,`<</Title ${hex}>>`);
  const x=n;put('xref\n0 7\n0000000000 65535 f \n'+[1,2,3,4,5,6].map(i=>String(pos[i]).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size 7/Root 1 0 R/Info 6 0 R>>\nstartxref\n${x}\n%%EOF\n`);const r=new Uint8Array(n);let i=0;for(const b of out){r.set(b,i);i+=b.length}return r}
