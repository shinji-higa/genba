// 画面の入力（m）から、計算に渡す形を作る
function makeScene(P,h){
  if(P.mode==='blow')return blowScene(P,h);
  const G=x=>Math.round(x/h)*h, R={w:G(4),d:G(3),h:G(P.ceil)}, cx=R.w/2, solids=[], show=[];
  const add=(name,kind,x0,x1,y0,y1,z0,z1)=>{const b={x0,x1,y0,y1,z0,z1};solids.push(b);show.push({name,kind,...b});return b};
  const back=R.d, sx0=cx-P.sw/2, sx1=cx+P.sw/2, sy0=back-P.sd;
  add('こんろ','stove',sx0,sx1,sy0,back,0,P.sh);
  const hx=cx+P.hx, hx0=hx-P.hw/2, hx1=hx+P.hw/2, hy0=back-P.hd, z0=P.hz, z1=Math.min(P.hz+.4,R.h-.1), t=h*1.001;
  const hood={x0:hx0,x1:hx1,y0:hy0,y1:back,z0,z1};
  solids.push({x0:hx0-t,x1:hx0,y0:hy0-t,y1:back,z0,z1},{x0:hx1,x1:hx1+t,y0:hy0-t,y1:back,z0,z1},{x0:hx0-t,x1:hx1+t,y0:hy0-t,y1:hy0,z0,z1});
  solids.push({x0:hx0-t,x1:hx1+t,y0:hy0-t,y1:back,z0:z1,z1:R.h+1});       // 天板から上はふさぐ
  if(P.side){add('側板','side',hx0-t,hx0,hy0,back,P.sh,z0);add('側板','side',hx1,hx1+t,hy0,back,P.sh,z0)}
  (P.boxes||[]).forEach((o,i)=>{add(o.name,'box',o.x-o.w/2,o.x+o.w/2,o.y-o.d/2,o.y+o.d/2,o.z||0,(o.z||0)+o.h);show[show.length-1].oi=i});
  const e=Math.min(.5,P.hw*.6,P.hd*.6), ey=back-P.hd/2;
  const m=Math.min(.1,P.sw/4,P.sd/4);
  const source={x0:sx0+m,x1:sx1-m,y0:sy0+m,y1:back-m,z0:P.sh,z1:P.sh+h*1.01};
  const D=Math.sqrt((source.x1-source.x0)*(source.y1-source.y0));
  return {cfg:{h,room:R,open:{left:1,right:1,front:1,back:0,top:0},solids,Ta:P.Ta,heat:P.kw*1000*P.conv/100,mix:.088*D,drift:P.drift,
      exhaust:{Q:P.Q/3600,z:z1,x0:hx-e/2,x1:hx+e/2,y0:ey-e/2,y1:ey+e/2},source},
    room:R,settle:32,hood,show,source,ex:{x0:hx-e/2,x1:hx+e/2,y0:ey-e/2,y1:ey+e/2,z:z1}};
}
const DEF={mode:'suck',ceil:2.5,sw:.9,sd:.6,sh:.8,hw:1.1,hd:.8,hz:1.8,hx:0,side:false,kw:12,conv:50,Q:950,Ta:25,drift:0,boxes:[]};
// 吹出し：壁で囲んだ部屋。壁か天井の制気口（1つ目は P そのもの、2つ目からは P.more）から吹き、吸込み口（P.rets。無ければ天井の rx,ry に1つ）から全部の合計と同じ量が出ていく
// P.plan があるときは図面の部屋：5cm のマスごとの天井の高さ（cm、0＝部屋の外）
function blowScene(P,h){
  const G=x=>Math.max(1,Math.round(x/h))*h, R={w:G(P.w),d:G(P.d),h:G(P.ceil)}, solids=[], show=[], NX=Math.round(R.w/h),NY=Math.round(R.d/h),NZ=Math.round(R.h/h);
  let top=null,block=null;
  if(P.plan){const {r,nx,ny,z}=P.plan,Z=new Int16Array(nx*ny);for(let i=0,c=0;i<z.length;i+=2){Z.fill(z[i],c,c+z[i+1]);c+=z[i+1]}
    top=new Int16Array(NX*NY);block=new Uint8Array(NX*NY*NZ); // top＝その場所の、天井までのマスの数
    for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const a=[];let n=0;for(let y=Math.floor(j*h/r+.5);y<(j+1)*h/r-.49;y++)for(let x=Math.floor(i*h/r+.5);x<(i+1)*h/r-.49;x++){n++;const v=x<nx&&y<ny?Z[y*nx+x]:0;if(v)a.push(v)}
      a.sort((p,q)=>p-q);const k=a.length*2>=n&&a.length?Math.min(NZ,Math.round(a[a.length>>1]/100/h)):0;top[j*NX+i]=k;for(let q=k;q<NZ;q++)block[i+NX*(j+NY*q)]=1}}
  const air=(i,j,k)=>i>=0&&j>=0&&k>=0&&i<NX&&j<NY&&k<(top?top[j*NX+i]:NZ);
  // マスより薄い物も、必ず1マス分は残す
  const MN=2, sn=(c,s,M,mn=1)=>{const n=Math.max(mn,Math.round(s/h)),a=Math.min(Math.max(0,Math.round(M/h)-n),Math.max(0,Math.round((c-s/2)/h)));return [a*h,(a+n)*h]};
  const raw=(a,b)=>{const p=Math.round(a/h),q=Math.max(p+1,Math.round(b/h));return [p*h,q*h]};
  // フード：まわりを1マスの板で囲み、天板から上は天井までふさぐ。天板の中央（長さの6割×奥行の6割、500mmまで）から吸う。下の機器の熱気は、機器の上から出し、フードの中へ入った分だけが吸われる
  const exs=[],zones=[],smoke=[];for(const o of P.boxes||[])if(o.Qe!=null){const x0=o.x-o.w/2,x1=o.x+o.w/2,y0=o.y-o.d/2,y1=o.y+o.d/2,X=raw(x0,x1),Y=raw(y0,y1),ct=top?(top[Math.min(NY-1,Math.max(0,Math.floor(o.y/h)))*NX+Math.min(NX-1,Math.max(0,Math.floor(o.x/h)))]||NZ)*h:R.h,za=Math.min(Math.round(o.z/h),Math.round(ct/h)-1)*h,zb=Math.min(ct,Math.max(za+h,Math.round((o.z+o.h)/h)*h)),B={z0:za,z1:zb};
    solids.push({x0:X[0]-h,x1:X[0],y0:Y[0]-h,y1:Y[1]+h,...B},{x0:X[1],x1:X[1]+h,y0:Y[0]-h,y1:Y[1]+h,...B},{x0:X[0]-h,x1:X[1]+h,y0:Y[0]-h,y1:Y[0],...B},{x0:X[0]-h,x1:X[1]+h,y0:Y[1],y1:Y[1]+h,...B},{x0:X[0]-h,x1:X[1]+h,y0:Y[0]-h,y1:Y[1]+h,z0:zb,z1:R.h+1});
    const L=o.w>=o.d,ew=L?o.w*.6:Math.min(.5,o.w*.6),ed=L?Math.min(.5,o.d*.6):o.d*.6,inn=(c,e,V)=>{const a=Math.min(V[1]-h,Math.max(V[0],Math.round((c-e/2)/h)*h));return [a,Math.min(V[1],Math.max(a+h,Math.round((c+e/2)/h)*h))]},[a0,a1]=inn(o.x,ew,X),[b0,b1]=inn(o.y,ed,Y);
    show.push({name:o.name,kind:'hood',x0,x1,y0,y1,z0:o.z,z1:Math.min(o.z+o.h,P.ceil),ex:{x0:o.x-ew/2,x1:o.x+ew/2,y0:o.y-ed/2,y1:o.y+ed/2}});if(o.Qe>0)exs.push({Q:o.Qe/3600,z:zb,x0:a0,x1:a1,y0:b0,y1:b1});
    const U=(P.boxes||[]).filter(q=>q.W>0&&hoodOf(P,q)===o);if(U.length){const m=.35+h;zones.push({x0:Math.min(X[0],...U.map(q=>q.x-q.w/2))-m,x1:Math.max(X[1],...U.map(q=>q.x+q.w/2))+m,y0:Math.min(Y[0],...U.map(q=>q.y-q.d/2))-m,y1:Math.max(Y[1],...U.map(q=>q.y+q.d/2))+m,z0:0,z1:zb,mix:.088*Math.sqrt(U.reduce((a,q)=>a+q.w*q.d,0))})}}
  // 熱：すぐ空気を温める分は、人・機器・窓・壁のまわりの空気へ。放射の分（radOf）は、まわりの面へ。ブラインドの無い窓の日射は全部が面へ入り、直射の分のうちすぐ出る割合（F0）だけを、日の当たる床から出す
  const heats=[],TR=trans(P),TK=tank(P),us=using(P);let rad=TK.D,wi=0; // 床や間仕切りにたまる熱：吸われた分を放射の分から引き、前の時間にたまった分を足す
  for(const o of P.boxes||[]){if(o.Qe!=null)continue;if(o.win){const X=o.win==='left'||o.win==='right',s=o.win==='left'||o.win==='front'?1:-1,W=(o.I||0)*o.w*o.h,H=o.w/2,m={z0:o.z,z1:Math.min(P.ceil,o.z+o.h)},p={z0:0,z1:9},tp=o.tp||0,sn1=tp>.05?Math.min(8,o.z/tp):0,dp=tp>.05?Math.min(9,(o.z+o.h)/tp):0,Wd=o.blind?W:tp>.05?W*(o.dq??0):0,[A,B]=X?['x','y']:['y','x'],a=o[A],b=o[B];m[A+0]=m[A+1]=a;m[B+0]=p[B+0]=b-H;m[B+1]=p[B+1]=b+H;p[A+0]=s>0?a+sn1:a-dp;p[A+1]=s>0?a+dp:a-sn1;
      show.push({name:o.name,kind:'win',...m,sun:o.blind||!Wd?null:p});if(W>0){const e=2.5*h;const Wf=Wd*(o.blind?1-radOf('win',o):TK.F0);if(Wd)heats.push({W:Wf,at:o.blind?'win':'floor',face:o.win,box:o.blind?{...m,[A+0]:a-e,[A+1]:a+e}:p});rad+=W-Wf}
      const Tw=TR.win[wi++],Wt=Tw.W;if(Wt){const e=2.5*h;heats.push({W:Wt*(1-Tw.r),at:'win',face:o.win,box:{...m,[A+0]:a-e,[A+1]:a+e}});rad+=Wt*Tw.r}continue}
    const b={x0:o.x-o.w/2,x1:o.x+o.w/2,y0:o.y-o.d/2,y1:o.y+o.d/2,z0:o.z||0,z1:Math.min((o.z||0)+o.h,P.ceil)};
    const X=raw(b.x0,b.x1),Y=raw(b.y0,b.y1),Z=raw(b.z0,b.z1);const sb={x0:X[0],x1:X[1],y0:Y[0],y1:Y[1],z0:Z[0],z1:Z[1]};solids.push(sb);if(o.W*us>0){const [c,r]=itemOf(o,P),H=hoodOf(P,o);if(H){const W=o.W-r;heats.push({W,at:'top',box:sb,smoke:1});smoke.push({...b,W})}else heats.push({W:c,at:'shell',box:sb});rad+=r}show.push({name:(o.kd||o.name).replace('ほかの',''),kind:'box',oi:P.boxes.indexOf(o),...b})}
  if(P.light*us>0){const [c,r]=lightOf(P);heats.push({W:c,at:'ceil',box:{x0:0,x1:R.w,y0:0,y1:R.d,z0:P.ceil*.6,z1:99}});rad+=r}
  for(const w of TR.wall)if(w.W){heats.push({W:w.W*(1-w.r),at:'wall',face:w.f});rad+=w.W*w.r}
  if(Math.abs(rad)>1e-6)heats.push({W:rad,at:'surf'});
  // 口のある面。n＝吹く向き、mouth＝見せる口（本当の寸法）、j＝計算の口（マスに合わせた寸法。壁や天井のすぐ内側の1マス）
  const NV={top:[0,0,-1],left:[1,0,0],right:[-1,0,0],front:[0,1,0],back:[0,-1,0]};
  // 部屋の中に浮いた口（o.free。露出ダクトの制気口）：後ろに箱を付けて、そこから吹かせる。口の前の1マスは必ず空ける
  const clear=[],BK=Math.max(h,.3),body=(b,sh,j)=>{solids.push(b);show.push({name:'',kind:'box',...sh,z0:Math.max(0,sh.z0),z1:Math.min(P.ceil,sh.z1)});clear.push(j)};
  const face=(o,mw,mh=mw)=>{const n=NV[o.face];if(o.face==='top'&&o.rot){o={...o,ow:o.oh,oh:o.ow};[mw,mh]=[mh,mw]}if(o.face==='top'){const x=sn(o.ox,o.ow,R.w,mw),y=sn(o.oy,o.oh,R.d,mh);let k=NZ,c=P.ceil;
      if(top){k=top[Math.min(NY-1,Math.floor(o.oy/h))*NX+Math.min(NX-1,Math.floor(o.ox/h))]||NZ;const p=P.plan;let q=(Math.floor(o.oy/p.r)*p.nx+Math.floor(o.ox/p.r)),i=0;while(i<p.z.length-2&&q>=p.z[i+1]){q-=p.z[i+1];i+=2}c=p.z[i]/100||P.ceil}
      if(o.free&&o.oz<c-.01){k=Math.max(2,Math.min(k,Math.round(o.oz/h)));c=o.oz;if(k<NZ)body({x0:x[0],x1:x[1],y0:y[0],y1:y[1],z0:k*h,z1:k*h+BK},{x0:o.ox-o.ow/2,x1:o.ox+o.ow/2,y0:o.oy-o.oh/2,y1:o.oy+o.oh/2,z0:c,z1:c+BK},{x0:x[0],x1:x[1],y0:y[0],y1:y[1],z0:(k-1)*h,z1:k*h})}
      return {n,mouth:{x0:o.ox-o.ow/2,x1:o.ox+o.ow/2,y0:o.oy-o.oh/2,y1:o.oy+o.oh/2,z0:c,z1:c},j:{face:'top',x0:x[0],x1:x[1],y0:y[0],y1:y[1],z0:(k-1)*h,z1:k*h}}}
    const ax=n[0]?0:1,s=n[ax],z=sn(o.oz,o.oh,R.h,mh),a=ax?sn(o.ox,o.ow,R.w,mw):sn(o.oy,o.ow,R.d,mw),at=top||o.free?(ax?o.oy:o.ox):s>0?0:ax?P.d:P.w,M=ax?NY:NX;let c=s>0?0:M-1;
      if(o.free)c=Math.min(M-2,Math.max(1,Math.round(at/h)-(s>0?0:1)));else if(top){const e=Math.round(at/h)-(s>0?0:1),m=Math.floor((a[0]+a[1])/2/h),k=Math.floor((z[0]+z[1])/2/h),ok=v=>ax?air(m,v,k)&&!air(m,v-s,k):air(v,m,k)&&!air(v-s,m,k);c=[0,1,-1,2,-2,3,-3].map(d=>e+d).find(ok)??e}
      const mo={z0:o.oz-o.oh/2,z1:o.oz+o.oh/2},jj={face:o.face,z0:z[0],z1:z[1]},A=ax?'y':'x',B=ax?'x':'y',m=ax?o.ox:o.oy;mo[A+0]=mo[A+1]=at;mo[B+0]=m-o.ow/2;mo[B+1]=m+o.ow/2;jj[A+0]=c*h;jj[A+1]=(c+1)*h;jj[B+0]=a[0];jj[B+1]=a[1];if(o.free){const v=(j,p)=>({...j,[A+0]:s>0?p-BK:p,[A+1]:s>0?p:p+BK});body(v(jj,s>0?c*h:(c+1)*h),v(mo,at),jj)}return {n,mouth:mo,j:jj}};
  // 種類：VHS（上下・左右の羽根。もとの計算）、HS（上下の羽根だけ）、nozzle（丸い口。向きを変えられる）、fixed（丸い口。まっすぐだけ）、line（細長いすき間）、anemo（天井から全部の方向へ広がる）
  const outs=[P,...(P.more||[])].map(P=>{const t0=P.type||'VHS',line=t0==='line',anemo=t0==='anemo',round=anemo||t0==='nozzle'||t0==='fixed';if(anemo)P={...P,face:'top'};if(round)P={...P,oh:P.ow,rot:0};
    const {n,mouth,j}=face(P,MN,line?1:MN),A=round?Math.PI/4*P.ow*P.ow:P.ow*P.oh*(line?1:P.open/100), V=P.Q/3600/A, rad=Math.PI/180, up=P.face==='top',one=t0==='HS'||line,fix=t0==='fixed';
    // 上下の羽根だけの物とラインは、口の長い向きと直角にだけ傾く
    const a=(fix||anemo?0:up?(one?P.tilt:P.ang):P.wang)*rad, b=(fix||anemo?0:up?(one?(P.rot?0:90):P.turn):one?0:P.wturn)*rad,ca=Math.cos(a),t=n[0]?[0,1,0]:[1,0,0];
    const dir=up?[Math.sin(a)*Math.cos(b),Math.sin(a)*Math.sin(b),-ca]:[ca*(n[0]*Math.cos(b)+t[0]*Math.sin(b)),ca*(n[1]*Math.cos(b)+t[1]*Math.sin(b)),Math.sin(a)];
    // 計算の口は、たて横とも2マス以上にする（ラインのすき間は1マス）。風量と勢いは本当の寸法の値のまま
    // 混ざり方 0.022 と 10倍 は、まっすぐ吹いたときの中心の風速が公式（ASHRAE、係数5.7）に合うように決めた値
    const jet={...j,Q:P.Q/3600,V,n,dir,dT:P.dT,nu:.022*V*Math.sqrt(A),grow:10*Math.sqrt(A)};
    // アネモ：口のまわりの輪で外向きに押す。混ざり方 mh（真横）・mv（真下）は、空研工業のカタログの表（C2 丸・E2 角の、0.5 m/s に落ちる距離）に合うように決めた値
    // b＝輪の向きごとの強さ。丸は、マスの縦横の向きに片寄るくせの打ち消し。角は、カタログの図のとおり4方向へ伸ばす
    if(anemo){const f=P.fan*rad,s=Math.sin(f),d=P.ow,sq=P.cone==='E2',lim=(v,a,b)=>Math.min(b,Math.max(a,v)),mh=sq?lim(.55+4*(d-.2),.45,1.2):lim(1.65+3*(d-.2),1.4,1.95),mv=sq?lim(3.1+17*(d-.2),2.2,5):lim(4+(d<.2?16:8)*(d-.2),2.8,5);
      const odd=Math.round((j.x1-j.x0)/h)%2;jet.dir=[0,0,-Math.cos(f)];jet.ring={s,c:0,r:(.24+.75*d)/h,b:sq?s:s*(odd?0:lim(.77-3*h,0,.55)*lim((.37-d)/.07,0,1))};jet.nu*=mv+(mh-mv)*s}
    // ライン：口の近くは板のような風で、混ざり方は √距離 に比例して増え、丸い風の値で頭打ち
    // カタログ（空研工業 VTL p.39。スロット1〜4本＝風が出る幅 19.5〜78mm）の、0.5 m/s に落ちる距離に合うように、幅と傾きで強さを直す（垂直・水平の表の間は、傾きでつなぐ）
    if(line){const q=Math.min(3,Math.max(0,P.oh/.0195-1)),i=Math.min(2,Math.floor(q)),tb=T=>T[i]+(T[i+1]-T[i])*(q-i),s=up?Math.abs(Math.sin(a)):0,k=tb([1.5,1.03,.8,.72])*(1-s)+tb([4,1.35,.65,.72])*s;jet.nu*=k;jet.line={ax:up?(P.rot?1:0):n[0]?1:0,L:P.ow,c:.0102*V*Math.sqrt(P.oh)*k}}
    return {mouth,jet,dir,V,type:t0,round,fan:anemo?P.fan:null,cone:anemo?P.cone:null}});
  const rs=(P.rets?.length?P.rets:[{face:'top',ox:P.rx,oy:P.ry,ow:.5,oh:.5}]).map(o=>face(o,1));
  // フードの排気で出ていく分は、空気の入口（戸口。幅0.9×高さ2m）を壁に足して入れる。部屋の空気を冷やして戻す空調（P.circ）なら排気の全部、外の空気を冷やして入れるとき（P.circ=0）は制気口の風で足りない分だけ（lackQ と同じ）。場所は P.mk {win:面, x, y}、決めていなければフードからいちばん遠い、物の無い壁
  let mk=null;const inlets=[],lack=exs.reduce((a,b)=>a+b.Q,0)-(P.circ===0?outs.reduce((a,o)=>a+o.jet.Q,0):0);if(lack>1e-6){const W=Math.min(2,P.ceil-.1),K=Math.floor(1/h),n=Math.max(1,Math.ceil(.45/h)),HD=(P.boxes||[]).filter(o=>o.Qe>0);let m=P.mk,b=-1;
    if(!m)for(const [win,a,c] of [['front',0,-1],['left',-1,0],['right',1,0],['back',0,1]])for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){if(!air(i,j,K)||air(i+a,j+c,K))continue;const x=(i+(a<0?0:a>0?1:.5))*h,y=(j+(c<0?0:c>0?1:.5))*h,d=Math.min(...HD.map(o=>Math.hypot(o.x-x,o.y-y)));if(d<=b+1e-6)continue;let ok=1;for(let t=-n;t<=n&&ok;t++){const u=i+(a?0:t),v=j+(a?t:0);ok=air(u,v,K)&&!air(u+a,v+c,K)}if(!ok||(P.boxes||[]).some(o=>!o.win&&o.Qe==null&&Math.abs(o.x-x)<o.w/2+.5&&Math.abs(o.y-y)<o.d/2+.5))continue;b=d;m={win,x,y}}
    if(m){const q=face({face:m.win,ox:m.x,oy:m.y,oz:W/2,ow:.9,oh:W},1);mk={i:rs.length,win:m.win};rs.push(q);inlets.push({...q.j,Q:lack,dT:P.mko&&P.To!=null?outT(P)-P.Ta:0})}}
  const rets=(mk?rs.slice(0,-1):rs).map(o=>o.j),HB=(P.boxes||[]).filter(o=>o.Qe!=null),hclash=HB.some((a,i)=>HB.some((b,j)=>j>i&&Math.abs(a.x-b.x)<(a.w+b.w)/2+h*.5&&Math.abs(a.y-b.y)<(a.d+b.d)/2+h*.5));
  // 同じ面で重なる口（計算の口はマスに合わせて広がるので、近すぎる口も重なる）
  // 図面の口は、角でぶつかるラインなど少しの重なりなら計算を続ける（重なったマスは先の口の物。風量はそれぞれ保つ）。半分より多く重なるときだけ止める
  const lap=(a,b)=>['x','y','z'].reduce((v,k)=>v*Math.max(0,Math.min(a[k+1],b[k+1])-Math.max(a[k+0],b[k+0])),1),vol=a=>(a.x1-a.x0)*(a.y1-a.y0)*(a.z1-a.z0);
  let clash=null;outs.forEach(({jet:a},i)=>outs.forEach(({jet:b},j)=>{const e=1e-6;if(j>i&&!clash&&a.face===b.face&&(!P.plan||lap(a,b)>.5*Math.min(vol(a),vol(b))+e)&&a.y0<b.y1-e&&b.y0<a.y1-e&&a.x0<b.x1-e&&b.x0<a.x1-e&&a.z0<b.z1-e&&b.z0<a.z1-e)clash=[i+1,j+1]}));
  const jets=outs.map(o=>o.jet),hot=jets.some(j=>j.dT)||heats.length>0||inlets.some(b=>b.dT),{mouth,jet,dir,V}=outs[0];
  return {cfg:{h,room:R,open:{left:0,right:0,front:0,back:0,top:0},solids,block,clear,Ta:P.Ta,mix:0,sharp:1,heats,jets,rets,exhausts:exs,inlets,zones,window:hot?30:15},exs,smoke,mk,hclash,
    room:R,settle:hot?90:45,win:hot?30:15,show,outs,jets,clash,mouth,jet,retm:rs.map(o=>o.mouth),dir,V,target:{x:P.tx,y:P.ty,z:P.tz}};
}
// 部屋の大きさとマスの数から、マスの大きさを決める
// 人1人の、空気を温める熱（顕熱。W）。椅子でパソコン作業の人。Engineering ToolBox「Metabolic Heat Gain from Persons」の表を間つなぎ
const manW=T=>{const t=[[20,84],[22,78],[24,70],[26,60],[27,55],[28,50]];if(T<=20)return 84;for(let i=1;i<t.length;i++)if(T<=t[i][0]){const [a,b]=t[i-1],[c,d]=t[i];return Math.round(b+(d-b)*(T-a)/(c-a))}return 50};
// 窓から入る日射（W/m²）。よく晴れた日の、大阪あたり（北緯34.7度）の値を、太陽の高さから計算する。直射はブーゲの式、空からの分はベルラーゲの式、大気透過率0.7、地面の照り返し0.2
// 熱が部屋へ入る割合 η は BESTwindowDB（IBECs）の表：[ブラインド無し, 明るい色の内側ブラインド]
const GLASS={透明1枚:[.88,.43],透明ペア:[.72,.45],'遮熱Low-Eペア':[.41,.30]},DIRS={北:180,北東:-135,東:-90,南東:-45,南:0,南西:45,西:90,北西:135};
// 日の当たり方（W/m²）。deg＝面が向く方位（度。南0・西90・北180）、'top'＝平らな屋根。直射と、空・照り返しの分。計算役（Worker）にも渡す
function sunOn(ssn,hr,deg){const r=Math.PI/180,la=34.7*r,de=(ssn==='冬'?-20.0:20.1)*r,t=(hr-12)*15*r,sh=Math.sin(la)*Math.sin(de)+Math.cos(la)*Math.cos(de)*Math.cos(t);if(sh<.02)return {d:0,s:0,g:0,sh:0,ch:1};
  const ch=Math.sqrt(1-sh*sh),az=Math.atan2(Math.cos(de)*Math.sin(t)/ch,(sh*Math.sin(la)-Math.sin(de))/(ch*Math.cos(la))),J0=1367,Pm=.7,Jn=J0*Math.pow(Pm,1/sh),Js=.5*J0*sh*(1-Math.pow(Pm,1/sh))/(1-1.4*Math.log(Pm));if(deg==='top')return {d:Jn*sh,s:Js,g:1,sh,ch};
  const g=Math.cos(az-deg*r);return {d:g>.01?Jn*ch*g:0,s:.5*Js+.5*.2*(Jn*sh+Js),g,sh,ch}}
function solar(o){const {d,s,g,sh,ch}=sunOn(o.ssn,o.hr,DIRS[o.dirS]);if(!s)return {I:0,dq:0,tp:0};
  return {I:Math.round((d+s)*GLASS[o.gl][o.blind?1:0]),dq:+(d/(d+s)).toFixed(3),tp:g>.01?+(sh/ch/g).toFixed(3):0}}
// 壁が温まるまでの遅れ。外の温度が1時間だけ1℃上がったとき、k時間後に室内へどれだけ効くか（24個。合計1）。毎日同じ天気が続くとして、層ごとの熱の伝わりを1日の波に分けて解く（室温は一定）
// 層は室内側から [厚さm, 熱伝導率, 容積比熱 kJ/m³K]。厚さ0は熱抵抗だけの層。容積比熱は省エネ基準の計算プログラムの付録の表。断熱材と空気の層の重さは0とみる
function layersOf(k){return {コンクリート150:[[.15,1.6,2000]],'コンクリート＋断熱25mm':[[.008,.22,830],[0,.09],[.025,.04,0],[.15,1.6,2000],[.025,1.5,1600],[.01,1.3,2000]],ALC100:[[.1,.17,660]],鉄板1枚:[],
  // 床・間仕切り・天井（室内側から）。両側に部屋がある物は、厚さの半分まで。じゅうたん（0.059・398）と合板の熱伝導率0.115 は ASHRAE の材料の表、容積比熱は省エネ基準の表
  'カーペット＋コンクリート':[[.007,.059,398],[.075,1.6,2000]],コンクリートのまま:[[.075,1.6,2000]],木の床:[[.012,.115,720]],せっこうボード:[[.0125,.22,830]],'ALC100の間仕切り':[[.05,.17,660]],コンクリート150の間仕切り:[[.075,1.6,2000]],天井板:[[.0095,.22,830]]}[k]||[]}
function lagOf(kind){const L=layersOf(kind),mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],H=[];
  for(let n=0;n<=12;n++){let A=[1,0],B=[.11,0];const res=r=>{B=add(B,mul(A,[r,0]))};
    for(const [l,k,c] of L){if(!l){res(k);continue}if(!c||!n){res(l/k);continue}const g=Math.sqrt(n*2*Math.PI/86400*c*1000/k/2),x=g*l,ch=[Math.cosh(x)*Math.cos(x),Math.sinh(x)*Math.sin(x)],sh=[Math.sinh(x)*Math.cos(x),Math.cosh(x)*Math.sin(x)],z=[k*g,k*g],q=z[0]*z[0]+z[1]*z[1],b=mul(sh,[z[0]/q,-z[1]/q]),c2=mul(sh,z);[A,B]=[add(mul(A,ch),mul(B,c2)),add(mul(A,b),mul(B,ch))]}
    res(.04);H.push(B)}
  const R=H[0][0];return Array.from({length:24},(_,k)=>H.reduce((s,b,n)=>{const q=b[0]*b[0]+b[1]*b[1],re=R*b[0]/q,im=-R*b[1]/q,w=n*k*Math.PI/12;return s+(n&&n<12?2:1)*(re*Math.cos(w)-im*Math.sin(w))},0)/24)}
// 熱のうち、放射でまわりの面へ行く割合（残りは、すぐ空気を温める）。ASHRAE Transactions 2010（Spitler・Nigusse）表1。照明0.57は ASHRAE 2021 Fundamentals 18章 表3（吊り下げの蛍光灯）を引いた計算例から
// ガラスは、日射の入る割合（ブラインド無し）が0.5より大きいか。機器は、ファンのある事務機器0.1・無い事務機器0.3（表では、機器ぜんたいで0.1〜0.8）
// 照明の種類 [使う電気のうち部屋に入る割合, そのうち放射（使う電気に対する割合）]。LEDはアイオワ州立大学の実測（Zhong 2016、表7.2〜7.5の平均）。残りは天井裏へ行く。蛍光灯は ASHRAE の表
const LIGHTS={'吊り下げLED':[1,.58],'埋め込みLED':[.47,.37],'LEDダウンライト':[.47,.16],'高天井LED':[1,.46],'吊り下げ蛍光灯':[1,.57]};
// 機器の種類 rd＝放射の割合、W＝目安の熱、s＝大きさ[幅,奥行,高さ,床から]。厨房は [電気, ガス]（放射は NREL 89130 表14、熱は ENERGY STAR の待機の上限。コンロ・焼き物器だけは NREL 表15の定格）
const ITEMS={'パソコンとモニター':{rd:.18,W:100,s:[.55,.4,.45,.7]},パソコン:{rd:.1,W:60,s:[.2,.4,.4,0]},ノートパソコン:{rd:.1,W:30,s:[.35,.25,.2,.7]},モニター:{rd:.3,W:40,s:[.55,.2,.4,.7]},コピー機:{rd:.1,W:225,s:[.6,.7,1.1,0]},モーター:{rd:.5,s:[.5,.3,.3,0]},'ほかの機器（ファン有り）':{rd:.1},'ほかの機器（ファン無し）':{rd:.3},
 グリドル:{k:1,rd:[.39,.18],W:[1920,4660],s:[.9,.6,.9,0]},フライヤー:{k:1,rd:[.36,.23],W:[800,2640],s:[.4,.8,.9,0]},オーブン:{k:1,rd:[.22,.08],W:[1400,2780],s:[1,1,1.5,0]},スチーマー:{k:1,rd:[.1,.1],W:[800,3660],s:[.6,.8,1.5,0]},'コンロ':{k:1,rd:[.1,.11],W:[21000,42500],s:[.9,.75,.85,0],full:1},'焼き物器':{k:1,rd:[.35,.12],W:[10800,28100],s:[.9,.75,.9,0],full:1}};
// 照明・機器から部屋に入る熱（W）の [すぐ空気へ, 放射]。フードの下の機器は、空気へ出る分のうち、使う熱の1割だけがフードから漏れるとみる（NREL 89130）
function lightOf(P){const [s,r]=LIGHTS[P.lt]||LIGHTS.吊り下げLED,W=P.light||0;return [W*(s-r),W*r]}
// フード（o.Qe のある物）を上に置いたときは、機器の熱気をそのまま流れの計算に入れる。P.cap＝計算で出た、フードに吸えた割合（出る前は1割漏れとみておく）
function itemOf(o,P){const r=radOf('box',o),W=o.W||0,H=P&&hoodOf(P,o);return [W*(H&&P.cap!=null?(1-r)*(1-P.cap):H||o.hood?Math.min(.1,1-r):1-r),W*r]}
// その物の真上にあるフード（物の中心がフードの下にあり、上の面がフードの下の端より低い物）
function hoodOf(P,o){return o.Qe!=null||o.win||o.name==='人'?undefined:(P.boxes||[]).find(q=>q.Qe>0&&Math.abs(o.x-q.x)<=q.w/2&&Math.abs(o.y-q.y)<=q.d/2&&(o.z||0)+o.h<=q.z+.051)}
function radOf(k,o){return k==='win'?((GLASS[o.gl]||GLASS.透明1枚)[0]>.5?.33:.46):k==='wall'?.46:k==='top'?.6:o.name==='人'?.6:o.rd??.1}
// 外の温度（℃）。P.To＝1日の最高（15時）、P.dr＝最高と最低の差
function outT(P,h=P.hr??15){return P.To-(P.dr||0)/2*(1-Math.cos((h-15)*Math.PI/12))}
// 外との温度差で、壁・屋根・窓ガラスを伝わる熱（W。マイナスは外へ逃げる）。面積×熱の通しやすさ（U値）×（外の温度−室温）。計算役（Worker）にも、この関数だけを渡す
// ガラスの U は BESTwindowDB（IBECs）の表：[ブラインド無し, 有り]。P.ex＝面ごとの、外に面した割合（書いていなければ、窓のある壁を外の壁とみなす）
// 日が当たる壁・屋根は、外の温度を「外の温度＋日射×吸収率×0.04」とみなす（等価外気温度。0.04＝外側の表面の熱の伝わりにくさ）。P.sun＝入れるか、P.aw・P.ar＝壁・屋根の吸収率、P.az＝奥の壁が向く方位（無ければ、窓の方位から）
// 外の温度は、P.To＝1日の最高（15時）、P.dr＝最高と最低の差の、なめらかな波。P.lag＝壁が温まるまでの遅れを入れるか。壁の種類は U値から見分け、U値を手で変えたときは P.wk・P.rk
function trans(P){const GU={透明1枚:[6.0,4.2],透明ペア:[3.1,2.6],'遮熱Low-Eペア':[1.7,1.5]},ws=(P.boxes||[]).filter(o=>o.win),hr=P.hr??15,out=h=>P.To-(P.dr||0)/2*(1-Math.cos((h-15)*Math.PI/12)),dT=P.To==null?0:out(hr)-P.Ta,ex={},A={left:P.d*P.ceil,right:P.d*P.ceil,front:P.w*P.ceil,back:P.w*P.ceil,top:P.w*P.d};
  for(const f in A)ex[f]=+(P.ex?.[f]??(ws.some(o=>o.win===f)?1:0));
  if(P.plan&&(P.tank||Object.values(ex).some(v=>v))){const {r,nx,ny,z}=P.plan,Z=new Int16Array(nx*ny);for(let i=0,c=0;i<z.length;i+=2){Z.fill(z[i],c,c+z[i+1]);c+=z[i+1]}for(const f in A)A[f]=0;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const v=Z[j*nx+i]/100;if(!v)continue;A.top+=r*r;if(!i||!Z[j*nx+i-1])A.left+=v*r;if(i===nx-1||!Z[j*nx+i+1])A.right+=v*r;if(!j||!Z[(j-1)*nx+i])A.front+=v*r;if(j===ny-1||!Z[(j+1)*nx+i])A.back+=v*r}}
  const qw=ws.find(o=>o.dirS),FA={back:0,right:90,front:180,left:-90},az=P.az??(qw?'北 北東 東 南東 南 南西 西 北西'.split(' ').indexOf(qw.dirS)*45-180-FA[qw.win]:0),sol=(f,h)=>{if(!P.sun||P.To==null)return 0;const q=sunOn(P.ssn,h,f==='top'?f:az+FA[f]);return q.d+q.s},KU={4.1:'コンクリート150',.98:'コンクリート＋断熱25mm',1.36:'ALC100',6.67:'鉄板1枚'},
    day=(g,kind)=>{const E=Array.from({length:24},(_,h)=>g(h)),r=lagOf(kind);return P.lag?E.map((_,h)=>r.reduce((s,v,k)=>s+v*E[(h-k+24)%24],0)):E},at=(V,h)=>{const i=Math.floor(h),u=h-i;return V[i%24]*(1-u)+V[(i+1)%24]*u};
  const win=ws.map(o=>{const U=o.U||(GU[o.gl]||GU.透明1枚)[o.blind?1:0],a=o.w*o.h;return {A:a,U,W:a*U*dT,r:radOf('win',o)}}),wall=Object.keys(A).filter(f=>ex[f]>0).map(f=>{const a=Math.max(0,A[f]*Math.min(1,ex[f])-ws.reduce((s,o)=>s+(o.win===f?o.w*o.h:0),0)),tp=f==='top',U=tp?P.Ur:P.Uw,kind=KU[U]||(tp?P.rk:P.wk)||'コンクリート＋断熱25mm',al=((tp?P.ar:P.aw)??.6)*.04,none=P.To==null,S=none?[0]:day(h=>sol(f,h)*al,kind),O=none?[0]:day(out,kind),now=none?0:P.lag?at(S,hr):sol(f,hr)*al,o=none?0:P.lag?at(O,hr):out(hr),V=O.map((v,h)=>v+S[h]),pk=V.indexOf(Math.max(...V));return {f,A:a,U,kind,V,r:radOf(tp?'top':'wall'),I:sol(f,hr),Te:o+now,pk,Tp:V[pk],Ws:a*U*now,W:none?0:a*U*(o+now-P.Ta)}}),all=[...win,...wall];
  const sum=g=>P.To==null?null:Array.from({length:24},(_,h)=>win.reduce((s,o)=>s+g(o)*o.A*o.U*(out(h)-P.Ta),0)+wall.reduce((s,o)=>s+g(o)*o.A*o.U*(o.V[h]-P.Ta),0)),all24=sum(()=>1); // dayR・WR＝そのうち放射の分
  return {win,wall,ex,area:A,day:all24,dayR:sum(o=>o.r),WR:all.reduce((s,o)=>s+o.W*o.r,0),out:P.To==null?null:out(hr),UA:P.To==null?0:all.reduce((s,o)=>s+o.A*o.U,0),Ws:wall.reduce((s,o)=>s+o.Ws,0),W:all.reduce((s,o)=>s+o.W,0)}}
// 床・間仕切り・天井にたまる熱。面に当たった熱（放射・日なた）が、k時間後に部屋の空気へどれだけ出てくるか（24個。合計1）を返す。R＝部屋じゅうの面へ広がる分、F＝床の日なたに当たる分。O＝Fのうち、日の当たる床から直接空気へ出る分（残りは、放射でほかの面へ移ってから出る）
// 面どうしは放射でやり取りし（hr）、面から空気へは対流で移る（hc）。面の裏側は熱が抜けないとみる。室温は一定、毎日同じ天気と使い方が続くとして、1日の波（120個）に分けて解く。熱は1時間ごとの値の間をまっすぐつないだ物とみる（sc の2乗）。S＝面の一覧 {A 面積, hc, L 層, floor}
function tankOf(S){const key=JSON.stringify(S);if(tankOf.k===key)return tankOf.v;const mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],inv=a=>{const q=a[0]*a[0]+a[1]*a[1];return [a[0]/q,-a[1]/q]},hr=5.21,HR=[],HF=[],HO=[],Af=S.reduce((s,o)=>s+(o.floor?o.A:0),0);
  for(let n=0;n<=120;n++){let G=[0,0],out=[0,0],fD=[0,0],fO=[0,0];
    for(const {A,hc,L,floor} of S){let T=[1,0],q=[0,0];for(const [l,k,c] of [...L].reverse()){if(!l||!c||!n){T=add(T,mul(q,[l?l/k:k,0]));continue}const g=Math.sqrt(n*2*Math.PI/86400*c*1000/k/2),x=g*l,ch=[Math.cosh(x)*Math.cos(x),Math.sinh(x)*Math.sin(x)],sh=[Math.sinh(x)*Math.cos(x),Math.cosh(x)*Math.sin(x)],z=[k*g,k*g];[T,q]=[add(mul(T,ch),mul(mul(q,sh),inv(z))),add(mul(mul(T,sh),z),mul(q,ch))]}
      const D=inv(add([hr+hc,0],mul(q,inv(T))));G=add(G,[A*hr*(1-hr*D[0]),-A*hr*hr*D[1]]);out=add(out,[A*hc*hr*D[0],A*hc*hr*D[1]]);if(floor){fD=add(fD,[hr*D[0]*A/Af,hr*D[1]*A/Af]);fO=add(fO,[hc*D[0]*A/Af,hc*D[1]*A/Af])}}
    const r=mul(out,inv(G));HR.push(r);HO.push(fO);HF.push(add(fO,mul(fD,r)))}
  const sc=n=>n?(Math.sin(n*Math.PI/24)/(n*Math.PI/24))**2:.5,back=(H,to=1)=>{const v=Array.from({length:24},(_,k)=>H.reduce((s,[a,b],n)=>s+2*sc(n)*(a*Math.cos(n*k*Math.PI/12)-b*Math.sin(n*k*Math.PI/12)),0)/24),q=v.reduce((a,b)=>a+b);return v.map(x=>x*to/q)};tankOf.k=key;return tankOf.v={R:back(HR),F:back(HF),O:back(HO,HO[0][0])}}
// 人・機器・照明を使う時間（P.use＝決めているか、P.ua 時から P.ub 時まで）に入っているか。1か0
function using(P,h=P.hr??15){const a=P.ua??8,b=P.ub??18;return !P.use||(a<b?h>=a&&h<b:h>=a||h<b)?1:0}
// 部屋の熱の、1日の出入り。D＝いま床や間仕切りから出てくる熱−いま吸われている熱（W）、day＝時刻ごとの、空気に入る熱の合計、F0＝床の日なたの熱のうち、すぐにその場の空気へ出る割合。free＝手で直した日射を使わない
// 熱の分け方は radOf。ブラインドの無い窓の日射は、全部が面へ（直射の分は床の日なたへ）。たまる熱を切ったときは、床の日なたの熱は4.04÷(4.04＋5.21)がその場の空気へ、残りは放射
function tank(P,free){const T=trans(P),hr=P.hr??15,ws=(P.boxes||[]).filter(o=>o.win),A=T.area,sum=(f)=>ws.reduce((s,o)=>s+(f(o)?o.w*o.h:0),0),on=!!P.tank,S=[];
  if(on){const ext=layersOf,wall=f=>{const w=T.wall.find(w=>w.f===f);return w},put=(a,hc,k,floor)=>{if(a>.01)S.push({A:a,hc,L:ext(k),floor})},pw={ALC100:'ALC100の間仕切り',コンクリート150:'コンクリート150の間仕切り'}[P.pw]||'せっこうボード';
    put(A.top,4.04,layersOf(P.fl).length?P.fl:'カーペット＋コンクリート',1);for(const f of ['left','right','front','back']){const w=wall(f),g=sum(o=>o.win===f),e=Math.min(1,T.ex[f]);if(w)put(w.A,3.076,w.kind);put(A[f]*(1-e)-(w?0:g),3.076,pw);put(g,3.076,'')}
    {const w=wall('top');if(w)put(w.A,.948,w.kind);put(A.top*(1-Math.min(1,T.ex.top)),.948,'天井板')}for(const o of P.boxes||[])if(/間仕切り|垂れ壁/.test(o.name))put(2*Math.max(o.w,o.d)*o.h,3.076,pw)}
  const one=[1,...Array(23).fill(0)],r=on?tankOf(S):{R:one,F:one,O:one.map(v=>v*4.04/9.25)},I=ws.map(o=>{const q=o.dirS&&P.hr!=null?solar({...o,hr,ssn:P.ssn??o.ssn}).I:0;return !o.dirS||(!free&&!q&&o.I)?null:free||!q?1:(o.I||0)/q}),memo={};
  const at=h=>{const k=(h%24+24)%24;if(memo[k])return memo[k];const u=using(P,k);const l=lightOf(P);let c=l[0]*u,R=l[1]*u,F=0,i=0;for(const o of P.boxes||[]){if(o.win){const f=I[i++],q=f==null?o:solar({...o,hr:k,ssn:P.ssn??o.ssn}),W=(f==null?o.I||0:q.I*f)*o.w*o.h;if(o.blind){const r=radOf('win',o);c+=W*(1-r);R+=W*r}else{const d=(q.tp||0)>.05?W*(q.dq??0):0;F+=d;R+=W-d}}else if(o.W>0){const q=itemOf(o,P);c+=q[0]*u;R+=q[1]*u}}
    let w=0,wr=0;if(k===hr){w=T.W;wr=T.WR}else if(T.day){const i=Math.floor(k),v=k-i,g=V=>V[i]*(1-v)+V[(i+1)%24]*v;w=g(T.day);wr=g(T.dayR)}return memo[k]={c:c+w-wr,R:R+wr,F}};
  const load=h=>{let s=at(h).c;for(let k=0;k<24;k++){const q=at(h-k);s+=r.R[k]*q.R+r.F[k]*q.F}return s},n=at(hr);
  return {D:on?load(hr)-n.c-n.R-n.F:0,day:Array.from({length:24},(_,h)=>load(h)),r,F0:r.O[0],R:n.R+n.F}}
// 壁・屋根の種類と U値（W/m²K）。1÷(室内側0.11＋材料の厚さ÷熱伝導率＋室外側0.04)。0.11・0.04、コンクリート1.6 と、断熱25mmの例 0.98 は建築研究所の資料。ALC は設計で使われる 0.17。鉄板は、板そのものの分を0とみた値
const WALLS={コンクリート150:4.1,'コンクリート＋断熱25mm':.98,ALC100:1.36,鉄板1枚:6.67},OUTT={夏:35.7,冬:1.8},SWING={夏:7.2,冬:0}; // OUTT＝大阪の設計用の外の温度（建築設備設計基準 令和3年版）。SWING＝1日の最高と最低の差（夏は気象庁の7月の平年値 31.8−24.6。冬は寒い温度が1日続くとみる）
// 外側の色ごとの、日射を吸い込む割合（Engineering ToolBox の表。幅のある物は真ん中）
const PAINT={'白っぽい':.33,'灰色':.45,'コンクリートのまま':.6,'亜鉛めっき（新しい）':.64,'亜鉛めっき（汚れた）':.92,'黒・濃い色':.85};
// この風と熱だけで落ち着く室温（℃）。壁・屋根・窓ガラスを伝わる熱も入れて釣り合わせる
const endT=P=>{const L=[P,...(P.more||[])],Q=L.reduce((a,o)=>a+o.Q,0),G=353/(P.Ta+273.15)*1006*Q/3600,{UA,W}=trans(P),X=353/(P.Ta+273.15)*1006/3600*lackQ(P),g=G+X;return g+UA>0?(g*P.Ta+airW(P)+353/(P.Ta+273.15)*1006/3600*L.reduce((a,o)=>a+o.Q*o.dT,0)+blowW(P)+W+tank(P).D+UA*P.Ta)/(g+UA):P.Ta};
// フードの排気の合計（m³/h）と、フードの下の機器から上がる熱気（W）。lackQ＝空気の入口から入る量（m³/h）
// airW＝空気の入口から外の空気が入るとき（P.mko）、室温との差で部屋に入る熱（W。冬はマイナス。湿気の分は loadOf で数える）
const lackQ=P=>Math.max(0,hoodQ(P)-(P.circ===0?blowQ(P):0));
const airW=(P,h)=>P.mko&&P.To!=null?353/(P.Ta+273.15)*1006/3600*lackQ(P)*(outT(P,h)-P.Ta):0;
const hoodQ=P=>(P.boxes||[]).reduce((a,o)=>a+(o.Qe||0),0),hoodW=P=>(P.boxes||[]).reduce((a,o)=>a+(o.W>0&&hoodOf(P,o)?o.W*(1-radOf('box',o)):0),0)*using(P);
// 1日の時刻ごとの、部屋の空気に入る熱（W。たまった熱の出入りも）と、夏はいちばん暑く、冬はいちばん寒くなる時刻（0〜23時）。変わらないときは null
function hotHour(P){const W=tank(P,1).day.map((w,h)=>w+airW(P,h)),c=P.ssn==='冬',k=c?-1:1;let b=6;for(let i=1;i<24;i++){const h=(30-i)%24;if(k*(W[h]-W[b])>1e-6)b=h}return Math.max(...W)-Math.min(...W)<1?null:{h:b,W,cold:c}}
// ---- 必要な冷房・暖房の能力 ----
// 空気の湿気（g/kg。乾いた空気1kgあたりの水）。satX＝その温度で空気が含める限り（マグヌスの式）、xIn＝室内（P.rh％）、xOut＝外（P.xo で決めていなければ大阪の設計用の値 XO を時刻の間でつなぐ。含める限りは超えない）
const satX=(T,rh=1)=>{const e=rh*611.2*Math.exp(17.62*T/(243.12+T));return 622*e/(101325-e)},xIn=P=>satX(P.Ta,(P.rh??50)/100),XO=[[9,19.3],[12,18.9],[14,18.3],[16,18.1],[33,19.3]];
const xOut=(P,h=P.hr??15)=>{let v=P.xo;if(v==null){if(P.ssn==='冬')v=2.5;else{const t=h<9?h+24:h,i=XO.findIndex((a,i)=>i&&t<=a[0]),[a,b]=XO[i-1],[c,d]=XO[i];v=b+(d-b)*(t-a)/(c-a)}}return Math.min(v,satX(outT(P,h)))};
// 換気で入れる外の空気（m³/h）。決めていなければ、1人あたり30m³/h（使う時間だけ）
const manN=P=>(P.boxes||[]).filter(o=>o.name==='人').length,ventQ=P=>P.va??30*manN(P);
// 時刻ごと（0〜23時）の必要な能力（W）。room＝部屋に入る熱（入口の外の空気は除く）、oa＝外の空気の温度の分、sweat＝人の汗（1人120W−温度の分）、wet＝外の空気の湿気の分。Qo＝入る外の空気の量（入口・機械・換気。重ねて数えない）
// cool＝冷房（温度の分＋湿気の分）、heat＝暖房（温度の分だけ。加湿は入れない）。k＝いちばん大きい時刻、cold＝暖房で決まるか
function loadOf(P){const a=353/(P.Ta+273.15)/3600,D=tank(P).day,xi=xIn(P),no=P.To==null,door=P.mko&&!no?lackQ(P):0,mach=P.circ===0?blowQ(P):0,H=D.map((room,h)=>{const u=using(P,h),Qo=no?0:Math.max(door+mach,ventQ(P)*u),t=no?0:outT(P,h),x=no?0:xOut(P,h),oa=a*Qo*1006*(t-P.Ta),sweat=manN(P)*(120-manW(P.Ta))*u,wet=a*Qo*(x*(2501+1.86*t)-xi*(2501+1.86*P.Ta)),S=room+oa,L=Math.max(0,sweat+wet);
    return {h,room,oa,sweat,wet,Qo,S,L,air:room+a*door*1006*(t-P.Ta),heat:Math.max(0,-S),cool:Math.max(0,S)+(P.ssn!=='冬'||S>0?L:0)}}),top=k=>H.reduce((m,o)=>o[k]>m[k]+1e-6?o:m),w=P.ssn==='冬'?top('heat'):null,cold=!!w&&w.heat>.5;return {H,cold,k:cold?w:top('cool')}}
// いちばん大きい時刻の温度の分を、今の温度の風で取るのに要る風量（m³/h）。外の空気を冷やして入れるときは、風が増えると入口から入る分が減る
function needQ(P,o,cold){const L=[P,...(P.more||[])],Q=blowQ(P),d=-L.reduce((s,q)=>s+q.Q*q.dT,0)/Q,c=353/(P.Ta+273.15)/3600*1006;if(!(cold?d<-.5&&o.air<0:d>.5&&o.air>0))return null;if(P.circ===0&&P.mko&&P.To!=null&&lackQ(P)>0){const t=outT(P,o.h)-P.Ta,E=hoodQ(P),q=(o.room+c*E*t)/(c*(d+t));if(q>=0&&q<=E)return q}return (P.circ===0?o.room:o.air)/(c*d)}
// ---- 夜に空調を止めた後の、朝の立ち上がり ----
// 今までの熱（tank・trans）は「室温が一定」の値。ここでは、空調を止めて室温が動いた分だけ、床・壁・天井・家具・窓に出入りする熱を、薄く切った層で5分ずつ解いて足す（riseNet）。室温がずっと一定なら、loadOf と同じ値になる
// 1週間（毎日同じ、または5日使って2日休む）を2回まわして、2回目を使う。人・機器・照明・換気・フードは使う時間（P.ua〜P.ub）だけ。空調は、使い始めの lead 時間前に入れ、使い終わりに止める
// 家具＝木25mmを床の半分の広さ（ASHRAE の部屋の条件と同じ）。P.nv＝空調を止めている間のすき間風（回/h）
function riseNet(P,dt){const T=trans(P),A=T.area,ws=(P.boxes||[]).filter(o=>o.win),S=[],hr=5.21,wA=f=>ws.reduce((s,o)=>s+(o.win===f?o.w*o.h:0),0),pw={ALC100:'ALC100の間仕切り',コンクリート150:'コンクリート150の間仕切り'}[P.pw]||'せっこうボード',ext=P.To!=null;
  // Uo＝外まで抜けるときの熱の通しやすさ。層の合計が U値と合うように、層の熱伝導率をそろえる。無ければ裏は熱が抜けない
  const put=(a,hc,L,Uo)=>{if(a<=.01)return;const N=[];let Rb=0;if(Uo&&ext){const R=Math.max(.001,1/Uo-.15),R0=L.reduce((s,[l,k])=>s+(l?l/k:k),0);Rb=.04;if(R0)L=L.map(([l,k,c])=>l?[l,k*R0/R,c]:[0,k*R/R0]);else L=[[0,R]]}
    // 節点は層を1cm以下に切った物。重さの無い層は、間の抵抗だけ。r[i]＝表面側のとなりとの抵抗
    let r=0;for(const [l,k,c] of L){if(!l||!c){r+=l?l/k:k;continue}const n=Math.max(2,Math.ceil(l/.01-1e-9)),d=l/n;for(let i=0;i<n;i++){N.push({c:c*1000*d,r:r+d/k/2});r=d/k/2}}
    const m=N.length,out=Uo&&ext?1/(r+Rb):0,h=hc+hr;if(!m){S.push({a,hc,h,m,out,Gs:out});return} // 重さの無い面（窓・鉄板・間仕切りの無い所）
    const g0=1/N[0].r,W=N.map((o,i)=>o.c/dt),dn=[],q=[];N.forEach((o,i)=>{const up=i?1/o.r:0,lo=i<m-1?1/N[i+1].r:out;dn.push([W[i]+up+lo,up,lo])});
    // 裏から表へ消していく（毎回同じ係数）。最初の点は表面とつながる
    const D=Array(m);for(let i=m-1;i>=0;i--)D[i]=dn[i][0]-(i<m-1?dn[i][2]*dn[i][2]/D[i+1]:0);S.push({a,hc,h,m,out,W,D,g0,lo:dn.map(x=>x[2]),G:g0-g0*g0/(D[0]+g0),Gs:Uo&&ext?1/(N.reduce((v,o)=>v+o.r,0)+r+Rb):0})};
  const wall=f=>T.wall.find(w=>w.f===f);put(A.top,4.04,layersOf(layersOf(P.fl).length?P.fl:'カーペット＋コンクリート'));put(A.top/2,3.076,[[.0127,.153,995]]);
  for(const f of ['left','right','front','back']){const w=wall(f),e=Math.min(1,T.ex[f]);if(w)put(w.A,3.076,layersOf(w.kind),w.U);put(A[f]*(1-e)-(w?0:wA(f)),3.076,layersOf(pw))}
  for(const w of T.win)put(w.A,3.076,[],w.U);{const w=wall('top');if(w)put(w.A,.948,layersOf(w.kind),w.U);put(A.top*(1-Math.min(1,T.ex.top)),.948,layersOf('天井板'))}for(const o of P.boxes||[])if(/間仕切り|垂れ壁/.test(o.name))put(2*Math.max(o.w,o.d)*o.h,3.076,layersOf(pw));
  // 表面の温度 Ts＝(hc・室温＋hr・放射の点＋g0の先から来る分)÷(…)。放射の点は、面の平均で決まる。合計は、室温の1次式になる
  let Vol=A.top*P.ceil;if(P.plan){Vol=0;const {r,z}=P.plan;for(let i=0;i<z.length;i+=2)Vol+=z[i]/100*z[i+1]*r*r}
  // Kd＝ずっと止めたときに、室温が外の温度へ落ち着くように足す分。trans の U値は室内側の熱の伝わりにくさを0.11とみるが、ここの面は hc＋hr なので、少し小さく出る差を埋める
  const sum=n=>{let sA=0,sB=0,sH=0,K=0;for(const s of S){s.k=1/(s.h+(s[n]??s.out));sH+=s.a*hr;sB+=s.a*hr*s.k*hr;sA+=s.a*hr*s.k*s.hc}const kR=1/(sH-sB);for(const s of S)K+=s.a*s.hc*(1-s.k*(s.hc+hr*sA*kR));return [K,sA,kR]},Kd=T.UA-sum('Gs')[0],[K0,sA,kR]=sum('G'),K=K0+Kd;
  const off=[];let n=0;for(const s of S){off.push(n);n+=s.m}
  // step(X)：いまの層の温度 X から、[室温0のときに空気へ出る熱, 仕上げの関数] を返す。done(室温) で X を進める
  const B=new Float64Array(n),Y=S.map(()=>0);
  return {Vol,n,K,begin(X){let b=0;S.forEach((s,j)=>{if(!s.m){Y[j]=0;return}const o=off[j];for(let i=s.m-1;i>=0;i--)B[o+i]=s.W[i]*X[o+i]+(i<s.m-1?s.lo[i]*B[o+i+1]/s.D[i+1]:0);Y[j]=s.g0*B[o]/(s.D[0]+s.g0);b+=s.a*hr*s.k*Y[j]});this.R0=b*kR;let q=0;S.forEach((s,j)=>q+=s.a*s.hc*s.k*(Y[j]+hr*this.R0));return q},
    end(X,t){const Tr=this.R0+sA*kR*t;S.forEach((s,j)=>{if(!s.m)return;const o=off[j],Ts=s.k*(s.hc*t+hr*Tr+Y[j]);X[o]=(B[o]+s.g0*Ts)/(s.D[0]+s.g0);for(let i=1;i<s.m;i++)X[o+i]=(B[o+i]+s.lo[i-1]*X[o+i-1])/s.D[i]})}}}
// 朝の立ち上がり。leads＝使い始めの何時間前に空調を入れるか（いくつか）。冬は暖房として解く
// 返す物：leads＝[{h, day:{need 間に合わせるのに要る能力W, T0 空調を入れる直前の室温}, mon:{…2日休んだ後}, peak 使っている間のいちばん大きい能力W, pk その時刻}]、curve＝ふつうの日の室温 [時刻, ℃]（いちばん初めの lead）、mins＝今の制気口の風だけで間に合わせるのに要る分数 {day, mon}（null は間に合わない）
function riseOf(P0,leads=[1,.5,2,3],dt=300){const ua=P0.ua??8,ub=(P0.ub??18)%24,len=(ub-ua+24)%24;if(!len)return null;const off=24-len,P={...P0,use:1,ua,ub,tank:1},cold=P.ssn==='冬',sg=cold?-1:1,no=P.To==null,a=353/(P.Ta+273.15)/3600,ac=a*1006,per=3600/dt,D=24*per,net=riseNet(P,dt),cC=net.Vol*ac*per;
  // 室温が一定のときの熱 F：外からの分（tank）＋人・機器・照明の分（すぐ出る分と、たまってから出る分）
  const inn=(P.boxes||[]).filter(o=>!o.win&&o.W>0&&o.Qe==null),l=lightOf(P);let Ci=l[0],Ri=l[1];for(const o of inn){const q=itemOf(o,P);Ci+=q[0];Ri+=q[1]}
  const tk=tank({...P,light:0,boxes:(P.boxes||[]).filter(o=>!inn.includes(o))}),rr=tk.r.R,at24=V=>Array.from({length:D},(_,i)=>{const j=Math.floor(i/per),u=i/per-j;return V[j]*(1-u)+V[(j+1)%24]*u}),ex=at24(tk.day),to=at24(Array.from({length:24},(_,h)=>no?0:outT(P,h)-P.Ta)),hx=at24(Array.from({length:24},(_,h)=>no?0:xOut(P,h)));
  const door=P.mko&&!no?lackQ(P):0,Q=blowQ(P),mach=P.circ===0&&!no?Q:0,vent=no?0:Math.max(door+mach,ventQ(P)),dTs=Q?[P,...(P.more||[])].reduce((s,o)=>s+o.Q*o.dT,0)/Q:0,xi=xIn(P),n0=no?0:P.nv??.2,sweat=manN(P)*(120-manW(P.Ta)),wetOf=(q,i)=>a*q*(hx[i]*(2501+1.86*(P.Ta+to[i]))-xi*(2501+1.86*P.Ta));
  const run=(days,lead)=>{const N=days.length*D,L=lead*per,oS=ua*per,U=len*per,on=new Uint8Array(N),us=new Uint8Array(N),md=i=>(i%N+N)%N;days.forEach((w,d)=>{if(w)for(let i=-L;i<U;i++){on[md(d*D+oS+i)]=1;if(i>=0)us[md(d*D+oS+i)]=1}});
    const F=Array.from({length:N},(_,i)=>{let s=ex[i%D]+Ci*us[i];for(let k=0;k<24;k++)s+=rr[k]*Ri*us[md(i-k*per)];return s});
    // 5分進める。m：0＝空調なし、1＝室温を保つ（能力の上限 cap まで）、2＝今の制気口の風を出し続ける。t＝室温との差、E＝空調が取る熱（逆の向きの分は、窓を開けるなどで逃がして室温を保つとみる。能力には数えない）
    let E=0;const step=(i,X,t0,m,cap)=>{const k=md(i),j=k%D,q=m?us[k]?m===2?Math.max(door,ventQ(P)*!no-mach):vent:m===2?0:mach:n0*net.Vol,g=cC+net.K+ac*q,r=cC*t0+F[k]+net.begin(X)+ac*q*to[j];let t=0;E=0;if(m===1){E=Math.min(sg*r,cap)*sg;t=E===r?0:(r-E)/g}else t=m?(r+ac*Q*dTs)/(g+ac*Q):r/g;net.end(X,t);return t};
    const X=new Float64Array(net.n),res=[],curve=[],stop=[],s0=oS+U;let t=0,x=xi,peak=0,pk=ua,cap=1e9;
    for(let j=0;j<2*N;j++){const i=s0+j,k=md(i),last=j>=N;if(last&&!on[k]&&on[md(k-1)]){let M=1;while(!us[md(k+M)])M++;stop.push([i,X.slice(),t,M])};
      if(on[k]&&!on[md(k-1)]){const wet=cold?0:Math.max(0,net.Vol*a*3600*(x-xi)*2501/(L*dt))+Math.max(0,wetOf(mach,k%D)),end=c=>{const Z=X.slice();let v=t;for(let n=0;n<L;n++)v=step(i+n,Z,v,1,c);return sg*v};let lo=0,hi=0;
        if(end(0)>1e-3){hi=1000;while(end(hi)>1e-3&&hi<1e8){lo=hi;hi*=2}for(let n=0;n<20;n++){const c=(lo+hi)/2;end(c)>1e-3?lo=c:hi=c}}cap=hi;if(last)res.push({need:hi+wet,sens:hi,wet,T0:P.Ta+t})}
      t=step(i,X,t,on[k],us[k]?1e9:cap);x=on[k]?xi:Math.min(satX(P.Ta+t),x+(hx[k%D]-x)*(1-Math.exp(-n0/per)));
      if(last){if(us[k]){const w=cold?0:Math.max(0,sweat+wetOf(vent,k%D)),e=Math.max(0,sg*E)+(cold?0:w);if(e>peak){peak=e;pk=(k%D)/per}}curve.push([(k%D)/per,P.Ta+t])}}
    // 今の制気口の風だけで間に合う、いちばん短い時間。止めた時から何もしない場合を進め、入れる時刻を二分して探す
    const mins=q=>{const [i0,X0,t0,M]=stop[q];const S=[];let Z=X0.slice(),v=t0;for(let n=0;n<M;n++){S.push([Z.slice(),v]);v=step(i0+n,Z,v,0)}if(sg*v<=.05)return 0;const ok=n=>{const Y=S[M-n][0].slice();let w=S[M-n][1];for(let c=0;c<n;c++)w=step(i0+M-n+c,Y,w,2);return sg*w<=.05};if(!ok(M))return null;let lo=0,hi=M;while(hi-lo>1){const c=(lo+hi)>>1;ok(c)?hi=c:lo=c}return hi*dt/60};
    return {res,peak,pk,curve,mins,stop}};
  const H=leads.filter(h=>h<off),out=H.map((h,z)=>{const d=run([1],h),w=run([1,1,1,1,1,0,0],h),mon=w.res.reduce((p,q)=>q.need>p.need?q:p);return {h,day:d.res[0],mon,peak:d.peak,pk:d.pk,peakW:w.peak,curve:d.curve,...(z?{}:{mins:{day:d.mins(0),mon:w.mins(w.stop.length-1-w.stop.slice().reverse().findIndex(s=>s[3]>D))}})}});
  return H.length?{ua,ub,off,cold,Ta:P.Ta,Vol:net.Vol,leads:out,curve:out[0].curve,mins:out[0].mins}:null}
// 部屋に入れた熱の合計（W）と、室温と違う温度の風で取れる熱（W。マイナスは暖める）
const sum2=a=>a[0]+a[1];
const blowW=P=>(P.boxes||[]).reduce((a,o)=>a+(o.win?(o.I||0)*o.w*o.h:sum2(itemOf(o,P))*using(P)),sum2(lightOf(P))*using(P)),coolW=P=>[P,...(P.more||[])].reduce((a,o)=>a-353/(P.Ta+273.15)*1006*o.Q/3600*o.dT,0);
const blowQ=P=>[P,...(P.more||[])].reduce((a,o)=>a+o.Q,0); // 全部の制気口の風量の合計
const blowH=(P,n)=>Math.max(.05,Math.ceil(Math.cbrt(P.w*P.d*P.ceil/n)*200)/200);
const BLOW={mode:'blow',w:6,d:4,ceil:2.7,type:'VHS',face:'left',ow:.4,oh:.2,open:80,ox:1,oy:2,oz:2.3,ang:30,turn:0,wang:-12,wturn:0,tilt:0,fan:90,cone:'C2',rot:0,Q:600,dT:0,Ta:26,tx:4.5,ty:2,tz:1.5,need:.25,rx:5.2,ry:.6,light:0,lt:'吊り下げLED',To:35.7,Uw:.98,Ur:.98,sun:1,aw:.6,ar:.6,ssn:'夏',hr:15,dr:7.2,lag:1,wk:'コンクリート＋断熱25mm',rk:'コンクリート＋断熱25mm',tank:1,fl:'カーペット＋コンクリート',pw:'せっこうボード',circ:1,rh:50,use:0,ua:8,ub:18,nv:.2,boxes:[],more:[]};
if(typeof module!=='undefined')module.exports={makeScene,DEF,BLOW,blowH,blowQ,blowW,coolW,manW,solar,endT,trans,hotHour,sunOn,lagOf,layersOf,tankOf,tank,using,radOf,lightOf,itemOf,hoodOf,hoodQ,hoodW,airW,lackQ,loadOf,needQ,riseNet,riseOf,satX,xIn,xOut,ventQ,outT,LIGHTS,ITEMS,SWING,PAINT,GLASS,DIRS,WALLS,OUTT};
