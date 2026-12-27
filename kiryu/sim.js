// 空気の流れの計算（非圧縮＋浮力、格子の間に風速を置く方式）。単位は m, s, ℃, W
function makeSim(c){
  const h=c.h, nx=Math.round(c.room.w/h), ny=Math.round(c.room.d/h), nz=Math.round(c.room.h/h);
  const X=nx+2, Y=ny+2, Z=nz+2, SX=1, SY=X, SZ=X*Y, N=X*Y*Z;
  const id=(i,j,k)=>i+j*SY+k*SZ;                      // 1..nx が部屋の中、0 と nx+1 は外
  const F=()=>new Float32Array(N);
  const kind=new Uint8Array(N);                       // 0 空気, 1 固体, 2 外（開いている）
  const u=F(),v=F(),w=F(),u0=F(),v0=F(),w0=F(),p=F(),rhs=F(),T=F(),S=F(),T1=F(),S1=F();
  const fu=new Uint8Array(N),fv=new Uint8Array(N),fw=new Uint8Array(N); // 1 = 自由に動く面
  const g=9.81, Ta=c.Ta??25, TaK=Ta+273.15, rho=353/TaK, cp=1006;
  const open=c.open;                                  // {left,right,front,back,top}
  for(let k=0;k<Z;k++)for(let j=0;j<Y;j++)for(let i=0;i<X;i++){
    let t=0; const n=(i==0||i==nx+1)+(j==0||j==ny+1)+(k==0||k==nz+1);
    if(n){ t=1; if(n==1) t=(i==0&&open.left)||(i==nx+1&&open.right)||(j==0&&open.front)||(j==ny+1&&open.back)||(k==nz+1&&open.top)?2:1; }
    kind[id(i,j,k)]=t;
  }
  const inBox=(b,i,j,k)=>{const x=(i-.5)*h,y=(j-.5)*h,z=(k-.5)*h;const e=1e-5;return x>=b.x0-e&&x<b.x1-e&&y>=b.y0-e&&y<b.y1-e&&z>=b.z0-e&&z<b.z1-e};
  const each=f=>{for(let k=1;k<=nz;k++)for(let j=1;j<=ny;j++)for(let i=1;i<=nx;i++)f(i,j,k,id(i,j,k))};
  if(c.block)each((i,j,k,q)=>{if(c.block[i-1+nx*(j-1+ny*(k-1))])kind[q]=1}); // 図面の部屋の外（1＝壁や天井の中）
  const OUT={top:SZ,left:-SX,right:SX,front:-SY,back:SY}; // 口の外側の向き
  for(const b of c.solids) each((i,j,k,q)=>{if(inBox(b,i,j,k))kind[q]=1});
  for(const b of c.clear||[]) each((i,j,k,q)=>{if(inBox(b,i,j,k)&&!(c.block&&c.block[i-1+nx*(j-1+ny*(k-1))]))kind[q]=0}); // 浮いた口の前は、必ず空気にする
  // 排気口：hood の天板の下面にある面を決まった風速で上へ吸う
  // 吹出しの部屋では、フードをいくつでも置ける（c.exhausts）。exn＝フードごとの、吸う面のマスの数
  const ex=[],exW=[],exn=[],exs=(c.exhausts||(c.exhaust?[c.exhaust]:[])).filter(b=>b.Q>0),exQ=exs.reduce((a,b)=>a+b.Q,0);for(const b of exs){const kz=Math.ceil(b.z/h+.5-1e-4)-1,L=[];
    each((i,j,k,q)=>{if(k==kz&&!kind[q]&&kind[q+SZ]==1&&inBox({...b,z0:-9,z1:99},i,j,k)&&!ex.includes(q+SZ))L.push(q+SZ)});exn.push(L.length);for(const q of L){ex.push(q);exW.push(b.Q/(L.length*h*h))}}
  const we=ex.length?exW[0]:0;
  const src=[]; if(c.source)for(const b of [c.source]) each((i,j,k,q)=>{if(!kind[q]&&inBox(b,i,j,k))src.push(q)});
  // 天井の吸込み口（空気が出ていける所）
  const rc=[];for(const b of c.rets||(c.ret?[{...c.ret,face:'top',z0:c.room.h-h,z1:c.room.h}]:[])){const st=OUT[b.face];each((i,j,k,q)=>{if(!kind[q]&&kind[q+st]===1&&inBox(b,i,j,k)&&!(st===SZ&&ex.includes(q+st)))rc.push([q,st])})}
  for(const [q,st] of rc)kind[q+st]=2;const nret=rc.length;
  // 物でふたをされて、吸込み口とつながっていないフードは、吸えない（exn を0にして知らせる）
  if(c.exhausts&&ex.length&&nret){const seen=new Uint8Array(N),L=rc.map(r=>r[0]);for(const q of L)seen[q]=1;while(L.length){const q=L.pop();for(const d of [1,-1,SY,-SY,SZ,-SZ])if(!kind[q+d]&&!seen[q+d]){seen[q+d]=1;L.push(q+d)}}let n=0;exn.forEach((m,i)=>{for(let e=n;e<n+m;e++)if(!seen[ex[e]-SZ])exn[i]=0;n+=m})}
  // 空気の入口（戸口）：決まった量の、室温の空気が、面いっぱいに静かに入る
  const inn=[],inT=[];for(const b of c.inlets||[]){const st=OUT[b.face],L=[];each((i,j,k,q)=>{if(!kind[q]&&kind[q+st]===1&&inBox(b,i,j,k))L.push(q)});const V=L.length?b.Q/(L.length*h*h):0;if(b.dT&&L.length)inT.push({L,k:V/h,dT:b.dT});for(const q of L)inn.push([Math.abs(st)===SX?0:1,st<0?q:q+st,st<0?V:-V])}
  const drift=c.drift||0;                             // 左から右への横風 m/s
  // 吹出口：固い面（天井・壁）に付いた制気口。風量はそのまま、勢い（風量×吹出し風速）は、口のすぐ前の空気を押す力で合わせる
  // 口はいくつでもよい。L＝その口のマス、vj＝口のマスでの風速、st＝口の外側の向き（天井は上、左の壁は左、奥の壁は奥）
  const used=new Uint8Array(N);const jets=(c.jets||(c.jet?[c.jet]:[])).filter(j=>j.Q>0).map(j=>{const st=OUT[j.face],L=[];each((i,k1,k,q)=>{if(!kind[q]&&kind[q+st]===1&&!used[q]&&inBox(j,i,k1,k)){used[q]=1;L.push(q)}});return {...j,st,L,vj:L.length?j.Q/(L.length*h*h):0}});
  const jet=jets.length>0, hot=jets.some(j=>j.dT)||!!c.heats?.length||(c.inlets||[]).some(b=>b.dT), inl=jets.flatMap(j=>j.L);
  // 人・機器・日射・照明の熱。ceil＝天井ぎわ（照明）、shell＝物のまわりの空気、floor＝日の当たる床の上、win＝窓ぎわ（ブラインド）、wall＝外に面した壁・屋根のすぐ内側、surf＝部屋の壁・床・天井・物の表面ぜんぶ（放射で広がる分）
  const NB=[1,-1,SY,-SY,SZ,-SZ],surfL=[];if(c.heats?.length)each((i,j,k,q)=>{if(!kind[q]&&NB.some(d=>kind[q+d]===1))surfL.push(q)});
  const heats=(c.heats||[]).filter(H=>H.W).map(H=>{let L=[];const b=H.box;if(H.at==='shell'){const nb=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];each((i,j,k,q)=>{if(!kind[q]&&nb.some(d=>inBox(b,i+d[0],j+d[1],k+d[2])))L.push(q)})}
    if(H.at==='floor')each((i,j,k,q)=>{if(!kind[q]&&kind[q-SZ]===1&&inBox(b,i,j,k))L.push(q)});if(H.at==='win')each((i,j,k,q)=>{if(!kind[q]&&kind[q+OUT[H.face]]===1&&inBox(b,i,j,k))L.push(q)});if(H.at==='ceil')each((i,j,k,q)=>{if(!kind[q]&&kind[q+SZ]===1&&inBox(b,i,j,k))L.push(q)});if(H.at==='wall'){const D={left:[-1,0,0],right:[1,0,0],front:[0,-1,0],back:[0,1,0],top:[0,0,1]}[H.face],away=(i,j,k)=>i<1||j<1||i>nx||j>ny||k>nz||!!c.block?.[i-1+nx*(j-1+ny*(k-1))];each((i,j,k,q)=>{if(!kind[q]&&away(i+D[0],j+D[1],k+D[2]))L.push(q)})}
    if(H.at==='top'){each((i,j,k,q)=>{if(!kind[q]&&kind[q-SZ]===1&&inBox(b,i,j,k-1))L.push(q)});if(!L.length)each((i,j,k,q)=>{if(!kind[q]&&NB.some(d=>kind[q+d]===1)&&inBox({x0:b.x0-h,x1:b.x1+h,y0:b.y0-h,y1:b.y1+h,z0:b.z0,z1:b.z1+h},i,j,k))L.push(q)})}
    if(!L.length)L=surfL;return {smoke:H.smoke,L,k:H.W/(rho*cp*Math.max(1,L.length)*h*h*h),W:H.W}});
  // フードの下の区域（c.zones）：下の機器の熱気に印（S）を付け、区域の外へ出た印は消す。吸えた割合＝吸う面に入った印÷出した印
  const zone=c.zones?.length?new Float32Array(N):null,away=[],still=[];if(zone){each((i,j,k,q)=>{for(const z of c.zones)if(inBox(z,i,j,k))zone[q]=Math.max(zone[q],z.mix||1e-6);if(!kind[q])(zone[q]?0:(away.push(q),still.push(q)))})}
  const smk=heats.filter(H=>H.smoke),smW=smk.reduce((a,H)=>a+H.W,0);
  const mark=(f,st)=>{for(let q=st;q<N;q++){const a=kind[q-st],b=kind[q]; f[q]=(a==0&&b==0)||(a==0&&b==2)||(a==2&&b==0)?1:0}};
  mark(fu,SX);mark(fv,SY);mark(fw,SZ);
  if(rc.length){const ok=new Set(rc.map(([q,st])=>Math.abs(st)+':'+(st>0?q+st:q)));for(const [q,st] of rc){const b=q+st;for(const [f,s] of [[fu,SX],[fv,SY],[fw,SZ]])for(const e of [b,b+s])if(e<N&&!ok.has(s+':'+e))f[e]=0}} // 吸込み口の横からは出入りさせない
  const inflow=[]; if(drift>0&&open.left) for(let k=1;k<=nz;k++)for(let j=1;j<=ny;j++){const q=id(1,j,k); if(fu[q]){fu[q]=0;inflow.push(q)}}
  // 横風があるときは、手前へ風が逃げて弱まらないように、手前の面を通り抜けさせない（面に沿っては自由に流れる）
  if(drift>0&&open.front) for(let k=1;k<=nz;k++)for(let i=1;i<=nx;i++)fv[id(i,1,k)]=0;
  const red=[],blk=[]; each((i,j,k,q)=>{if(!kind[q])((i+j+k)&1?red:blk).push(q)});
  const R=Int32Array.from(red),B=Int32Array.from(blk); const cells=Int32Array.from([...red,...blk]);
  const diag=F(); for(const q of cells){const d=fu[q]+fu[q+SX]+fv[q]+fv[q+SY]+fw[q]+fw[q+SZ]; diag[q]=d?1/d:0}
  // 6面とも自由なマス（大半）は掛け算を省いて速く解く
  const six=q=>fu[q]&&fu[q+SX]&&fv[q]&&fv[q+SY]&&fw[q]&&fw[q+SZ], pair=L=>[L.filter(six),L.filter(q=>!six(q))], RP=pair(R), BP=pair(B);
  const fix=()=>{for(const {L,st,vj} of jets){const s=Math.abs(st),a=s===SX?u:s===SY?v:w;for(const q of L)if(st<0)a[q]=vj;else a[q+s]=-vj} for(let n=0;n<ex.length;n++)w[ex[n]]=exW[n]; for(const [a,q,V] of inn)(a?v:u)[q]=V; for(const q of inflow)u[q]=drift};
  if(drift) for(let q=0;q<N;q++) if(fu[q]) u[q]=drift;
  fix(); T.fill(0);
  const st={t:0,exS:0,exT:0,rel:0,outS:0,res:0,win:[]};
  const smp=(a,x,y,z)=>{ // 3方向の直線補間（添字の座標）
    x=x<0?0:x>X-1.001?X-1.001:x; y=y<0?0:y>Y-1.001?Y-1.001:y; z=z<0?0:z>Z-1.001?Z-1.001:z;
    const i=x|0,j=y|0,k=z|0,a1=x-i,b1=y-j,c1=z-k,q=i+j*SY+k*SZ,a0=1-a1,b0=1-b1;
    return (1-c1)*(b0*(a0*a[q]+a1*a[q+1])+b1*(a0*a[q+SY]+a1*a[q+SY+1]))+c1*(b0*(a0*a[q+SZ]+a1*a[q+SZ+1])+b1*(a0*a[q+SZ+SY]+a1*a[q+SZ+SY+1]));};
  const ghosts=()=>{ // 開いた外側は、すぐ内側と同じ流れ方にする
    for(let k=1;k<=nz;k++)for(let j=1;j<=ny;j++){let a=id(0,j,k),b=id(nx+1,j,k); v[a]=v[a+1];w[a]=w[a+1];v[b]=v[b-1];w[b]=w[b-1];u[a]=u[a+1]}
    for(let k=1;k<=nz;k++)for(let i=1;i<=nx;i++){let a=id(i,0,k),b=id(i,ny+1,k); if(open.front){u[a]=u[a+SY];w[a]=w[a+SY]}else{u[a]=0;w[a]=0} if(open.back){u[b]=u[b-SY];w[b]=w[b-SY]} v[a]=v[a+SY]}
    if(open.top)for(let j=1;j<=ny;j++)for(let i=1;i<=nx;i++){const b=id(i,j,nz+1);u[b]=u[b-SZ];v[b]=v[b-SZ]}
  };
  const trace=(dst,free,ox,oy,oz,a,dt)=>{const s=dt/h;
    for(let k=1;k<Z;k++)for(let j=1;j<Y;j++)for(let i=1,q=1+j*SY+k*SZ;i<X;i++,q++){if(!free[q]){dst[q]=a[q];continue}
      // 面の中心から半歩、さらに一歩さかのぼる
      const x=i-ox,y=j-oy,z=k-oz;
      let U=smp(u0,x+.5,y,z),V=smp(v0,x,y+.5,z),W=smp(w0,x,y,z+.5);
      const x1=x-.5*s*U,y1=y-.5*s*V,z1=z-.5*s*W;
      U=smp(u0,x1+.5,y1,z1);V=smp(v0,x1,y1+.5,z1);W=smp(w0,x1,y1,z1+.5);
      dst[q]=smp(a,x-s*U+ox,y-s*V+oy,z-s*W+oz);}};
  const lim=(a,b,cc)=>{const d1=b-a,d2=cc-b;return d1*d2<=0?0:d1*d2/(d1+d2)}; // van Leer（片側の半分の傾き）
    const move=(a,b,dt,old)=>{ // 量が保存される運び方。戻り値は {排気, 外へ}
    const s=dt/h; b.set(a); let e=0,o=0;
    const dir=(f,st)=>{for(let q=st;q<N;q++){const U=f[q]; if(U===0)continue; const l=q-st,kl=kind[l],kr=kind[q];
        if(kl==1&&kr==1)continue; let val;
        if(U>0){ if(kl==2)val=0; else if(kl==1)continue; else {const ll=l-st; val=a[l]+(ll>=0&&kind[ll]==0&&kr==0?lim(a[ll],a[l],a[q])*(1-U*s):0);} }
        else { if(kr==2)val=0; else if(kr==1)continue; else {const rr=q+st; val=a[q]-(rr<N&&kind[rr]==0&&kl==0?lim(a[l],a[q],a[rr])*(1+U*s):0);} }
        const fl=val*U*s; if(kl==0)b[l]-=fl; if(kr==0)b[q]+=fl; if(kr==1&&U>0)e+=fl; if(kr==2&&U>0||kl==2&&U<0)o+=Math.abs(fl);}};
    dir(u,SX);dir(v,SY);dir(w,SZ);
    if(old)for(const q of cells){let d=u[q+SX]-u[q]+v[q+SY]-v[q]+w[q+SZ]-w[q];b[q]+=a[q]*d*s} // 空気の出入りの残りの分は、熱を増減させない
    a.set(b); return [e,o];};
  // 吹出し用：風の勢いが増えも減りもしない運び方（となりへ渡した分だけ減らす）。口から入る勢いも、向きごと正しく入る
  const Bk=c.sharp?F():null, outs=[]; if(c.sharp)for(const [f,st] of [[fu,SX],[fv,SY],[fw,SZ]])for(let q=st;q<N;q++)if(f[q]&&(kind[q]===2||kind[q-st]===2))outs.push([f,q,kind[q]===2?q-st:q+st]);
  const carry=(a,free,me,dt)=>{ const s=dt/h; Bk.set(a);
    for(const [V,d] of [[u0,SX],[v0,SY],[w0,SZ]]){const e=d===me?d:me; for(let q=SZ;q<N;q++){const l=q-d; if(!free[q]&&!free[l])continue;
      const C=.5*(V[q]+V[q-e])*s; if(C===0)continue;
      const val=C>0?a[l]+(l>=d?lim(a[l-d],a[l],a[q])*(1-C):0):a[q]-(q+d<N?lim(a[l],a[q],a[q+d])*(1+C):0), fl=C*val;
      if(free[l])Bk[l]-=fl; if(free[q])Bk[q]+=fl}}
    a.set(Bk); for(const [f,q,n] of outs)if(f===free)a[q]=a[n]};
  // 渦による混ざり（混合長 L。上昇気流の公式に合うように決めた値）と、壁や物の表面の摩擦
  const Lm=c.mix??.05, Cf=c.cf??.01, nu=F(), L2=F();
  { // 壁の近くは混ざりにくい：混合長は 0.41×壁までの距離まで
    const LZ=c.zones?.length?Math.max(Lm,...c.zones.map(z=>z.mix||0)):Lm,dist=new Float32Array(N).fill(99); for(let q=0;q<N;q++)if(kind[q]==1)dist[q]=0;
    for(let n=0;n<Math.ceil(LZ/.41/h)+2;n++)for(const q of cells){const m=Math.min(dist[q-1],dist[q+1],dist[q-SY],dist[q+SY],dist[q-SZ],dist[q+SZ])+1;if(m<dist[q])dist[q]=m}
    for(const q of cells){const l=Math.min(zone?.[q]||Lm,.41*(dist[q]-.5)*h);L2[q]=l*l}
  }
  const mixing=dt=>{ const cap=.14*h*h/dt, ih=1/h;
    for(const q of cells){
      const ux=(u[q+1]-u[q])*ih,vy=(v[q+SY]-v[q])*ih,wz=(w[q+SZ]-w[q])*ih,e=.25*ih;
      const uy=(u[q+SY]+u[q+SY+1]-u[q-SY]-u[q-SY+1])*e,vx=(v[q+1]+v[q+1+SY]-v[q-1]-v[q-1+SY])*e;
      const uz=(u[q+SZ]+u[q+SZ+1]-u[q-SZ]-u[q-SZ+1])*e,wx=(w[q+1]+w[q+1+SZ]-w[q-1]-w[q-1+SZ])*e;
      const vz=(v[q+SZ]+v[q+SZ+SY]-v[q-SZ]-v[q-SZ+SY])*e,wy=(w[q+SY]+w[q+SY+SZ]-w[q-SY]-w[q-SY+SZ])*e;
      const a=uy+vx,b=uz+wx,d=vz+wy; const n=L2[q]*Math.sqrt(2*(ux*ux+vy*vy+wz*wz)+a*a+b*b+d*d); const m=jet?zone&&zone[q]?Math.max(NW[q],n):NW[q]:n; nu[q]=m>cap?cap:m;}
    const k=dt/(h*h);
    const dif=(a,f,own)=>{T1.set(a);const D=own===1?[SY,-SY,SZ,-SZ]:own===SY?[1,-1,SZ,-SZ]:[1,-1,SY,-SY],d0=D[0],d1=D[1],d2=D[2],d3=D[3],cd=Cf*dt/h;
      for(let q=SZ;q<N-SZ;q++)if(f[q]){const n=k*(kind[q]===0&&kind[q-own]===0?.5*(nu[q]+nu[q-own]):nu[q]+nu[q-own]),c0=T1[q];
        let r=T1[q-own]+T1[q+own]-2*c0,wall=0;
        if(f[q+d0])r+=T1[q+d0]-c0;else if(kind[q+d0]===1&&kind[q+d0-own]===1)wall++;
        if(f[q+d1])r+=T1[q+d1]-c0;else if(kind[q+d1]===1&&kind[q+d1-own]===1)wall++;
        if(f[q+d2])r+=T1[q+d2]-c0;else if(kind[q+d2]===1&&kind[q+d2-own]===1)wall++;
        if(f[q+d3])r+=T1[q+d3]-c0;else if(kind[q+d3]===1&&kind[q+d3-own]===1)wall++;
        let val=c0+n*r;while(wall-->0)val-=val*Math.min(.5,cd*Math.abs(val));a[q]=val}};
    dif(u,fu,1);dif(v,fv,SY);dif(w,fw,SZ);
    const sc=a=>{T1.set(a);const kk=k/.85;for(const d of [1,SY,SZ])for(let q=d;q<N;q++)if(kind[q]==0&&kind[q-d]==0){const f=kk*.5*(nu[q]+nu[q-d])*(T1[q-d]-T1[q]);a[q]+=f;a[q-d]-=f}};
    sc(T);sc(S);};
  // 噴流の渦の混ざり：丸い噴流では、混ざり方の強さが 口の勢いの平方根 に比例する。壁の近くは混ざりにくい
  const NW=F(); if(jet){const C=jets.map(j=>[(j.x0+j.x1)/2,(j.y0+j.y1)/2,((j.z0??c.room.h)+(j.z1??c.room.h))/2]); // 口の近くは芯が残り、離れるほど混ざる
    // 口が複数のとき：近い口の値を使う。どの口からも同じくらい離れた所では風が1つにまとまるので、勢いを足した値（2乗の和の平方根）になる
    for(const q of cells){const i=q%X,j=(q/SY|0)%Y,k=q/SZ|0,d=C.map((a,n)=>{const b=[(i-.5)*h-a[0],(j-.5)*h-a[1],(k-.5)*h-a[2]],l=jets[n].line;if(l)b[l.ax]=Math.max(0,Math.abs(b[l.ax])-l.L/2);return Math.hypot(...b)}),m=Math.max(1e-6,Math.min(...d));let t=0;jets.forEach((a,n)=>{t+=(a.line?Math.min(a.nu,a.line.c*Math.sqrt(d[n])):a.nu*Math.min(1,d[n]/a.grow))**2*Math.pow(m/Math.max(1e-6,d[n]),12)});NW[q]=Math.sqrt(t)}}
  // 口に垂直な向きは、足りない勢いを力で足す。斜めに吹く分は、口の内側に入れた風が勢いごと運ばれて入る
  // 口の内側（壁や天井の中）にも同じ風を入れておく。ここが0だと、口から出る風が薄まる
  const inside=()=>{for(const {st,V,n,vj,dir,L} of jets)
    for(const q of L){const b=q+st;[[u,SX],[v,SY],[w,SZ]].forEach(([a,s],d)=>{ if(n[d]){const o=(st>0?b+s:b);if(o>=0&&o<N)a[o]=n[d]*vj} else {const g=V*dir[d];a[b]=g;a[b+s]=g} })} };
  const push=dt=>{ for(const {V,n,Q,vj,dir,L} of jets){const k=dt*Q/(L.length*h*h*h);
    for(const q of L)for(const [a,f,d,s] of [[u,fu,0,SX],[v,fv,1,SY],[w,fw,2,SZ]])if(n[d]){const e=k*(V*dir[d]-vj*n[d]);if(f[q])a[q]+=e;else if(f[q+s])a[q+s]+=e}} };
  // アネモ：口のふちの輪に沿って、外向きに押す。勢いの合計は 風量×吹出し風速。輪の上の点ごとに、まわりの動ける面へ割り振る
  for(const j of jets)if(j.ring){const W=new Map(),c=[(j.x0+j.x1)/2,(j.y0+j.y1)/2,(j.z0+j.z1)/2],r=(j.ring.r?j.ring.r*h:(j.x1-j.x0)/2),M=48;
    for(let m=0;m<M;m++){const f=6.283185*(m+.5)/M,o=[Math.cos(f),Math.sin(f)],P=[c[0]+r*o[0],c[1]+r*o[1],c[2]],D=[j.ring.s*o[0],j.ring.s*o[1],-j.ring.c];
      [[u,fu],[v,fv],[w,fw]].forEach(([a,free],d)=>{if(Math.abs(D[d])<1e-6)return;const x=P.map((p,e)=>p/h+(e===d?1:.5)),b=x.map(Math.floor),g=[];let t=0;
        for(let e=0;e<8;e++){const q=[e&1,e>>1&1,e>>2],k=q.reduce((p,v,i)=>p*(v?x[i]-b[i]:1-x[i]+b[i]),1),n=id(b[0]+q[0],b[1]+q[1],b[2]+q[2]);if(k>1e-6&&n>=0&&n<N&&free[n]){g.push([n,k]);t+=k}}
        for(const [n,k] of g){const K=d*N+n,z=W.get(K)||[a,n,0];z[2]+=k/t*D[d]/M*(1+(j.ring.b||0)*Math.cos(4*f))*j.Q*j.V/(h*h*h);W.set(K,z)}})}
    j.W=[...W.values()]}
  const blowOut=dt=>{for(const j of jets)if(j.W)for(const [a,n,k] of j.W)a[n]+=k*dt};
  // 囲まれた部屋では、部屋全体の圧力を一度に上げ下げして、入る量と出る量を先に合わせる（1マスずつの計算だけでは追いつかない）
  let nout=0; if(jet)for(const q of cells){for(const [f,st] of [[fu,SX],[fv,SY],[fw,SZ]]){if(f[q]&&kind[q-st]===2)nout++;if(f[q+st]&&kind[q+st]===2)nout++}}
  const level=()=>{let e=0;for(const q of cells)e+=rhs[q];for(const q of cells)for(const [f,st] of LF){if(f[q]&&kind[q-st]===2)e-=p[q];if(f[q+st]&&kind[q+st]===2)e-=p[q]}const m=e/nout;for(const q of cells)p[q]+=m};
  const LF=[[fu,SX],[fv,SY],[fw,SZ]];
  function step(dtMax){
    let m=1e-3; for(const q of cells){const a=Math.max(Math.abs(u[q]),Math.abs(u[q+SX]))+Math.max(Math.abs(v[q]),Math.abs(v[q+SY]))+Math.max(Math.abs(w[q]),Math.abs(w[q+SZ])); if(a>m)m=a}
    const dt=jet?Math.min(dtMax??.12,(c.cfl||1.2)*h/m):Math.min(dtMax??.06,.85*h/m), sub=Math.max(1,Math.ceil(dt*m/(.85*h))); // 吹出しは大きめに進め、熱と空気の運びだけ細かく分ける
    // 熱と煙の発生
    if(jet){ for(const j of jets){const k=j.vj*dt/h; for(const q of j.L){T[q]+=(j.dT||0)*k;if(!smW)S[q]+=k}} // 入る空気の熱。出ていく分は move が運ぶので、ここでは引かない
      for(const {L,k,dT} of inT)for(const q of L)T[q]+=dT*k*dt;
      if(smW){for(const q of away)S[q]=0;for(const {L,W} of smk){const k=dt*W/smW/L.length;for(const q of L)S[q]+=k}}
      for(const {L,k} of heats)for(const q of L)T[q]+=k*dt;
      if(hot){let m=0;const A=still.length>cells.length*.3?still:cells;for(const q of A)m+=T[q];m/=A.length;for(const q of cells)T[q]-=m} } // 室温は、部屋全体の熱の出入りで保たれているとする
    else { const dT=c.heat*dt/(rho*cp*src.length*h*h*h), dS=dt/src.length; for(const q of src){T[q]+=dT;S[q]+=dS} }
    const a=[0,0],b=[0,0];for(let i=0;i<sub;i++){const e=move(T,T1,dt/sub,jet),f=move(S,S1,dt/sub);a[0]+=e[0];a[1]+=e[1];b[0]+=f[0];b[1]+=f[1]}
    // 風が風を運ぶ
    ghosts(); if(jet)inside(); u0.set(u);v0.set(v);w0.set(w);
    if(c.sharp)for(let i=0;i<sub;i++){carry(u,fu,SX,dt/sub);carry(v,fv,SY,dt/sub);carry(w,fw,SZ,dt/sub)}
    else{trace(u,fu,.5,0,0,u0,dt);trace(v,fv,0,.5,0,v0,dt);trace(w,fw,0,0,.5,w0,dt)}
    if(jet){push(dt);blowOut(dt)}
    if(Lm>0||jet)mixing(dt);
    // 浮力：熱い空気ほど軽い
    for(let q=SZ;q<N;q++)if(fw[q]){const t=jet?.5*(T[q]+T[q-SZ]):.5*(Math.max(0,T[q])+Math.max(0,T[q-SZ])); w[q]+=dt*g*t/(TaK+t)}
    fix();
    // 圧力で、出入りの釣り合いを取る
    const r=h/dt; for(const q of cells)rhs[q]=-(u[q+SX]-u[q]+v[q+SY]-v[q]+w[q+SZ]-w[q])*r;
    const om=1.75,o6=om/6,o1=1-om; for(let it=0;it<(c.iters??24);it++){ if(jet&&nout&&it%6===0)level(); for(const [I,E] of [RP,BP]){
      for(let n=0;n<I.length;n++){const q=I[n];p[q]=o1*p[q]+o6*(p[q-1]+p[q+1]+p[q-SY]+p[q+SY]+p[q-SZ]+p[q+SZ]+rhs[q])}
      for(let n=0;n<E.length;n++){const q=E[n];
        const s=fu[q]*p[q-SX]+fu[q+SX]*p[q+SX]+fv[q]*p[q-SY]+fv[q+SY]*p[q+SY]+fw[q]*p[q-SZ]+fw[q+SZ]*p[q+SZ];
        p[q]+=om*((s+rhs[q])*diag[q]-p[q]);}}}
    const s=dt/h; for(let q=SZ;q<N;q++){if(fu[q])u[q]-=s*(p[q]-p[q-SX]);if(fv[q])v[q]-=s*(p[q]-p[q-SY]);if(fw[q])w[q]-=s*(p[q]-p[q-SZ])}
    let d=0; for(const q of cells)d+=Math.abs(u[q+SX]-u[q]+v[q+SY]-v[q]+w[q+SZ]-w[q]); st.res=d*h*h; // m3/s のずれの合計
    st.t+=dt; st.exS+=b[0]; st.outS+=b[1]; st.exT+=a[0]; st.rel+=dt;
    st.win.push([st.t,b[0],b[1],a[0],dt]); while(st.win.length&&st.win[0][0]<st.t-(c.window??15))st.win.shift();
    return dt;}
  const stats=()=>{let e=0,o=0,a=0,d=0;for(const x of st.win){e+=x[1];o+=x[2];a+=x[3];d+=x[4]}
    return {t:st.t,capture:d?e/d:0,out:d?o/d:0,exT:exQ&&d?Ta+a*h*h*h/(exQ*d):Ta,res:st.res}};
  const vel=(x,y,z,o)=>{const a=x/h+.5,b=y/h+.5,d=z/h+.5; o[0]=smp(u,a+.5,b,d);o[1]=smp(v,a,b+.5,d);o[2]=smp(w,a,b,d+.5);return o};
  const at=(x,y,z)=>{const i=Math.floor(x/h)+1,j=Math.floor(y/h)+1,k=Math.floor(z/h)+1;return i<0||j<0||k<0||i>=X||j>=Y||k>=Z?2:kind[id(i,j,k)]};
  return {step,stats,vel,at,st,nu,nx,ny,nz,h,X,Y,Z,SY,SZ,id,kind,u,v,w,T,S,src,ex,we,cells,inl,jets,nret,heats,exn,smW};
}
if(typeof module!=='undefined')module.exports={makeSim};
