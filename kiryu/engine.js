// 裏で計算を続ける役（Worker の中で動く）。makeSim と makeScene を使う
function engine(){
  let SETTLE=32,FINE=25,blow=false; let s,sc,sc0={Q:0},run=0,paused=false,plane='front',timer=0,base=0,t0=0,lastPost=0,lastSlice=0;
  // 煙の粒：数字が出る少し前（FINE 秒）から細かくする。それまでは粗い粒で代用し、1粒を COARSE 倍の濃さで描く
  const MAX=16000,RATE=2000,COARSE=8; let px,py,pz,ps,pw,n=0,carry=0,hc=0;
  // 小さな渦：湧き出しのない、くり返し模様の風（1辺 TL m、波の長さ 8〜32cm）。強さは計算した混ざり方に合わせる
  const TN=48,TL=.64; let tb=null;
  function eddies(){ const A=TN*TN*TN,a=new Float32Array(A*3),C=new Float32Array(TN);for(let i=0;i<TN;i++)C[i]=Math.cos(6.2832*i/TN);
    for(let m=0;m<48;){const k=[0,0,0].map(()=>Math.round(Math.random()*16-8)),l=Math.hypot(...k);if(l<2||l>8)continue;m++;
      const r=[gauss(),gauss(),gauss()],e=[k[1]*r[2]-k[2]*r[1],k[2]*r[0]-k[0]*r[2],k[0]*r[1]-k[1]*r[0]].map(v=>v/l*Math.pow(l,-.8)),f=Math.floor(Math.random()*TN);
      for(let z=0,q=0;z<TN;z++)for(let y=0;y<TN;y++)for(let x=0;x<TN;x++,q+=3){const c=C[(((k[0]*x+k[1]*y+k[2]*z+f)%TN)+TN)%TN];a[q]+=e[0]*c;a[q+1]+=e[1]*c;a[q+2]+=e[2]*c}}
    let v=0;for(const x of a)v+=x*x;v=1/Math.sqrt(v/a.length*2);for(let i=0;i<a.length;i++)a[i]*=v; tb=a; }
  const at3=(x,y,z)=>{const f=TN/TL,i=Math.floor(x*f)%TN,j=Math.floor(y*f)%TN,k=Math.floor(z*f)%TN;return 3*((i<0?i+TN:i)+TN*((j<0?j+TN:j)+TN*(k<0?k+TN:k)))}; const o=[0,0,0];
  const gauss=()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(6.2832*Math.random());
  // 指定場所の風：まわり15cmの7点の平均を、直近15秒でならす
  let win=[]; const PT=[[0,0,0],[.15,0,0],[-.15,0,0],[0,.15,0],[0,-.15,0],[0,0,.15],[0,0,-.15]];
  function probe(){const g=sc.target;let v=0,T=0,m=0;for(const d of PT){const x=g.x+d[0],y=g.y+d[1],z=g.z+d[2];if(s.at(x,y,z))continue;s.vel(x,y,z,o);v+=Math.hypot(o[0],o[1],o[2]);T+=s.T[s.id(Math.floor(x/s.h)+1,Math.floor(y/s.h)+1,Math.floor(z/s.h)+1)];m++}
    if(m)win.push([s.st.t,v/m,T/m]);while(win.length&&win[0][0]<s.st.t-sc.win)win.shift()}
  const result=()=>{if(!blow)return s.stats();let v=0,T=0;for(const w of win){v+=w[1];T+=w[2]}const n=win.length||1;return {t:s.st.t,v:v/n,T:sc0.Ta+T/n,res:s.st.res,...(s.smW?(q=>({cap:q.capture,exT:q.exT}))(s.stats()):{})}};
  const begin=(P,h)=>{sc0=P;blow=P.mode==='blow';sc=makeScene(P,h);SETTLE=sc.settle;FINE=SETTLE-7;win=[]};
  // 道のり：風に乗せた印のうち、指定場所の20cm以内を通った物を集め、長さがまん中の1本を見せる。口が複数なら、一番多く来ている口の物
  let tr=[],hits=[],tc=0,lastPath=0; const pick=()=>{let r=Math.random()*sc.jets.reduce((a,j)=>a+j.Q,0),i=0;while(i<sc.jets.length-1&&(r-=sc.jets[i].Q)>0)i++;return i}; // 風量に比例して口を選ぶ
  function trace(dt){ const t=s.st.t,g=sc.target; if(t>SETTLE-30)for(tc+=30*dt;tc>=1;tc--){const R=()=>Math.random(),k=pick(),j=sc.jets[k];tr.push({k,x:j.x0+R()*(j.x1-j.x0),y:j.y0+R()*(j.y1-j.y0),z:j.z0+R()*(j.z1-j.z0),L:0,t:0,p:[],n:0})}
    let w=0;for(const a of tr){ s.vel(a.x,a.y,a.z,o);const q=s.id(Math.floor(a.x/s.h)+1,Math.floor(a.y/s.h)+1,Math.floor(a.z/s.h)+1),c=Math.sqrt(.6*s.nu[q]*dt);
      const x=a.x+dt*o[0]+c*gauss(),y=a.y+dt*o[1]+c*gauss(),z=a.z+dt*o[2]+c*gauss(),k=s.at(x,y,z);a.t+=dt;if(k===2||a.t>40||k===1&&suck(x,y,z))continue;
      if(!k){a.x=x;a.y=y;a.z=z;a.L+=dt*Math.hypot(o[0],o[1],o[2])} if(a.t>=a.n){a.p.push(a.x,a.y,a.z);a.n+=.12}
      if((a.x-g.x)**2+(a.y-g.y)**2+(a.z-g.z)**2<.04){a.p.push(g.x,g.y,g.z);hits.push(a);if(hits.length>200)hits.shift();continue} tr[w++]=a}
    tr.length=w }
  const path=()=>{if(hits.length<5)return null;const c=sc.jets.map((_,k)=>hits.filter(h=>h.k===k)),b=c.reduce((m,x)=>x.length>m.length?x:m),a=[...b].sort((a,b)=>a.L-b.L)[b.length>>1];return {L:a.L,t:a.t,p:a.p,k:a.k,share:c.map(x=>x.length/hits.length),n:hits.length}};
  const suck=(x,y,z)=>!!sc.exs&&sc.exs.some(e=>z>e.z-s.h&&x>e.x0-s.h&&x<e.x1+s.h&&y>e.y0-s.h&&y<e.y1+s.h); // フードの吸う面に入ったか
  const problem=()=>blow?(sc.hclash?'フードが重なっているか、近すぎます。離すか、1つの大きいフードにしてください。':s.exn.some(v=>!v)?'フードの中が、物か天井でふさがっています。フードの高さか、物を動かしてください。':sc.jets.some(j=>!(j.Q>0))?'風量が0です。風量を入れてください。':sc.clash?`制気口${sc.clash[0]}と${sc.clash[1]}が重なっているか、近すぎて分けて計算できません。離すか、計算を細かくしてください。`:s.jets.some(j=>!j.L.length)?`制気口${s.jets.length>1?s.jets.findIndex(j=>!j.L.length)+1:''}が物か吸込み口でふさがっています。動かしてください。`:!s.nret?'吸込み口が物でふさがっています。物か吸込み口を動かしてください。':s.at(sc.target.x,sc.target.y,sc.target.z)?'指定場所が物の中か、部屋の外です。動かしてください。':''):!s.src.length?'こんろの上が物でふさがっています。物を動かしてください。':!s.ex.length&&sc0.Q>0?'排気口がふさがっています。フードの寸法を見直してください。':'';
  function puffs(dt){
    const t=s.st.t,fine=t>FINE,wt=fine?1:COARSE,dr=sc0.drift||0,Lm=sc.cfg.mix; carry+=(blow?1200+200*sc.jets.length:RATE)/wt*dt; const e=sc.ex,h=s.h;
    while(carry>=1){carry--; const b=blow?sc.jets[pick()]:sc.source; if(n<MAX){let x,y,c=0;do{x=b.x0+Math.random()*(b.x1-b.x0);y=b.y0+Math.random()*(b.y1-b.y0)}while(!blow&&++c<6&&tb[at3(x+.37*t,y-.29*t,.25*t)]<1.6*Math.random()-.8);px[n]=x;py[n]=y;pz[n]=blow?b.z0+Math.random()*(b.z1-b.z0):b.z0+Math.random()*h;ps[n]=0;pw[n]=wt;n++}}
    if(blow&&s.smW){hc+=600/wt*dt;while(hc>=1){hc--;if(n>=MAX)break;let r=Math.random()*s.smW,b=null;for(const v of sc.smoke)if(b=v,(r-=v.W)<=0)break;px[n]=b.x0+Math.random()*(b.x1-b.x0);py[n]=b.y0+Math.random()*(b.y1-b.y0);pz[n]=b.z1+Math.random()*h;ps[n]=3;pw[n]=wt;n++}} // こんろなどの熱気の粒（3）
    for(let i=0;i<n;i++){
      let dead=false;
      if(!blow&&ps[i]===1){pz[i]+=dt*2.2; dead=pz[i]>sc.room.h+.35}
      else{
        s.vel(px[i],py[i],pz[i],o); const mx=px[i]+.5*dt*o[0],my=py[i]+.5*dt*o[1],mz=pz[i]+.5*dt*o[2]; s.vel(mx,my,mz,o);
        const q=s.id(Math.floor(px[i]/h)+1,Math.floor(py[i]/h)+1,Math.floor(pz[i]/h)+1),nu=s.nu[q],g=Math.sqrt(nu/.85*dt),am=(blow?Math.min(.6,.2*Math.hypot(o[0],o[1],o[2])):Math.min(.6,1.2*nu/Lm))*dt;
        const q1=at3(mx-dr*t,my,mz-.6*t),q2=at3(my+.31,mz-.3*t,mx-.7*dr*t),ex=am*(tb[q1]+tb[q2+2]),ey=am*(tb[q1+1]+tb[q2]),ez=am*(tb[q1+2]+tb[q2+1]);
        const x=px[i]+dt*o[0]+ex+g*gauss(),y=py[i]+dt*o[1]+ey+g*gauss(),z=pz[i]+dt*o[2]+ez+g*gauss(),k=s.at(x,y,z);
        if(k===2)dead=true;
        else if(k===1){ if(blow&&suck(x,y,z))dead=true; if(!blow&&z>e.z-h&&x>e.x0-h&&x<e.x1+h&&y>e.y0-h&&y<e.y1+h&&s.we>0){ps[i]=1;pz[i]+=Math.random()*dt*2.2;px[i]=Math.min(e.x1,Math.max(e.x0,px[i]));py[i]=Math.min(e.y1,Math.max(e.y0,py[i]))} }
        else{px[i]=x;py[i]=y;pz[i]=z;
          if(blow&&ps[i]===3){if(Math.random()<.12*dt)dead=true}else if(blow){const v=Math.hypot(o[0],o[1],o[2]),N=sc0.need;ps[i]=v>=2*N?0:v>=N?1:2;if(ps[i]===2&&Math.random()<.45*dt)dead=true}else{
          const H=sc.hood,m=h*1.1,inside=x>H.x0-m&&x<H.x1+m&&y>H.y0-m;
          ps[i]=!inside&&(z>H.z0||x<H.x0-.35||x>H.x1+.35||y<H.y0-.35)?2:0}}
      }
      if(dead){n--;px[i]=px[n];py[i]=py[n];pz[i]=pz[n];ps[i]=ps[n];pw[i]=pw[n];i--}
    }
  }
  function slice(){
    const f=plane==='front',b=blow?{x0:sc.target.x,x1:sc.target.x,y0:sc.target.y,y1:sc.target.y}:sc.source,h=s.h,na=f?s.nx:s.ny,nz=s.nz;
    const c=Math.floor((f?(b.y0+b.y1)/2:(b.x0+b.x1)/2)/h)+1,T=new Float32Array(na*nz),A=new Float32Array(na*nz),W=new Float32Array(na*nz),K=new Uint8Array(na*nz),B=new Float32Array(na*nz);
    for(let k=1;k<=nz;k++)for(let a=1;a<=na;a++){const q=f?s.id(a,c,k):s.id(c,a,k),m=(k-1)*na+a-1,d=f?1:s.SY,v=f?s.u:s.v;
      T[m]=s.T[q];K[m]=s.kind[q];A[m]=.5*(v[q]+v[q+d]);W[m]=.5*(s.w[q]+s.w[q+s.SZ]);const y=f?s.v:s.u,e=f?s.SY:1;B[m]=Math.hypot(A[m],W[m],.5*(y[q]+y[q+e]))}
    return {plane,na,nz,h,T,A,W,K,B};
  }
  function loop(){
    if(paused||!s)return; const a=performance.now(),settled=s.st.t>=SETTLE;
    if(settled&&!base){base=s.st.t;t0=a}
    const limit=settled?base+(a-t0)/1000:1e9;
    if(settled&&limit-s.st.t>.5){base=s.st.t;t0=a}
    let did=false;
    while(performance.now()-a<34&&s.st.t<limit){const dt=s.step();puffs(dt);if(blow){probe();trace(dt)}did=true}
    const now=performance.now();
    if(did&&now-lastPost>38){lastPost=now;const P=new Float32Array(n*4);for(let i=0;i<n;i++){P[i*4]=px[i];P[i*4+1]=py[i];P[i*4+2]=pz[i];P[i*4+3]=ps[i]+4*pw[i]}
      const m={type:'frame',run,P,stats:result(),settle:SETTLE}; if(blow&&now-lastPath>700){lastPath=now;m.path=path();m.traced=1} if(now-lastSlice>150){lastSlice=now;m.slice=slice()} postMessage(m,[P.buffer]);}
    timer=setTimeout(loop,settled?12:0);
  }
  function sweep(m){ // 条件を変えた比べ。jobs は {i, P, h}
    const go=j=>{ if(m.run!==run||j>=m.jobs.length)return; const J=m.jobs[j];
      begin(J.P,J.h);if(!blow)sc.cfg.window=14; s=makeSim(sc.cfg); if(problem()){postMessage({type:'bar',run,i:J.i,v:NaN});return go(j+1)}
      const part=()=>{ if(m.run!==run)return; const a=performance.now(); while(performance.now()-a<60&&s.st.t<SETTLE){s.step();if(blow)probe()}
        if(s.st.t<SETTLE)setTimeout(part,0); else{const e=result();postMessage({type:'bar',run,i:J.i,v:blow?e.v:e.capture,cap:e.cap});setTimeout(()=>go(j+1),0)} }; part(); };
    go(0);
  }
  onmessage=ev=>{const m=ev.data;
    if(m.type==='start'){clearTimeout(timer);run=m.run;begin(m.P,m.h);s=makeSim(sc.cfg);tr=[];hits=[];tc=0;lastPath=0;base=0;n=0;carry=0;px=new Float32Array(MAX);py=new Float32Array(MAX);pz=new Float32Array(MAX);ps=new Uint8Array(MAX);pw=new Uint8Array(MAX);if(!tb)eddies();
      const e=problem(); if(e){s=null;postMessage({type:'problem',run,text:e});return} loop()}
    if(m.type==='sweep'){run=m.run;sweep(m)}
    if(m.type==='stop')run=m.run;
    if(m.type==='pause'){paused=m.on;clearTimeout(timer);base=0;if(!paused)loop()}
    if(m.type==='plane'){plane=m.plane;lastSlice=0;if(paused&&s)postMessage({type:'slice',run,slice:slice()})}
  };
}
