// 図面（IFC）を読む。レブロなどの立体図面から、壁・床・天井・梁・制気口・ダクトなどの形と情報を取り出す
function readIFC(text){
  const T=new Map(),kinds=new Map(),cache=new Map();
  { // 1文ずつ「#番号=種類(中身)」に分ける。文字の中の ; は区切りにしない
    let i=text.indexOf('DATA;');if(i<0)throw Error('IFCの図面ではないようです');i+=5;const n=text.length;
    while(i<n){let j=i,q=false;for(;j<n;j++){const c=text.charCodeAt(j);if(c===39)q=!q;else if(c===59&&!q)break}
      const s=text.slice(i,j),m=/^\s*(?:\/\*[\s\S]*?\*\/\s*)*#(\d+)\s*=\s*([A-Za-z0-9_]+)\s*\(/.exec(s);if(m){const k=m[2].toUpperCase();T.set(+m[1],[k,s.slice(m[0].length)]);let a=kinds.get(k);if(!a)kinds.set(k,a=[]);a.push(+m[1])}i=j+1}
  }
  const dec=s=>s.replace(/\\X2\\([0-9A-F]+)\\X0\\/gi,(_,h)=>h.replace(/.{4}/g,x=>String.fromCharCode(parseInt(x,16)))).replace(/\\X\\([0-9A-F]{2})/gi,(_,h)=>String.fromCharCode(parseInt(h,16))).replace(/\\S\\(.)/g,(_,c)=>String.fromCharCode(c.charCodeAt(0)+128)).replace(/''/g,"'");
  function args(s){let i=0;const list=()=>{const a=[];for(;;){while(i<s.length&&/[\s,]/.test(s[i]))i++;const c=s[i];if(i>=s.length||c===')'){i++;return a}
      if(c==='('){i++;a.push(list())}
      else if(c==="'"){let j=i+1;for(;;){j=s.indexOf("'",j);if(j<0){j=s.length;break}if(s[j+1]==="'")j+=2;else break}a.push(dec(s.slice(i+1,j)));i=j+1}
      else if(c==='#'){let j=i+1;while(/\d/.test(s[j]))j++;a.push({r:+s.slice(i+1,j)});i=j}
      else if(c==='.'&&/[A-Z]/i.test(s[i+1])){const j=s.indexOf('.',i+1);a.push('.'+s.slice(i+1,j));i=j+1}
      else if(c==='$'||c==='*'){a.push(null);i++}
      else{let j=i;while(j<s.length&&!/[,()\s]/.test(s[j]))j++;const w=s.slice(i,j);i=j;if(s[i]==='('){i++;a.push({t:w.toUpperCase(),v:list()[0]})}else a.push(isNaN(+w)?w:+w)}}};return list()}
  const get=x=>{const id=x&&x.r!==undefined?x.r:x;if(id==null)return null;let c=cache.get(id);if(!c){const e=T.get(id);if(!e)return null;c={id,t:e[0],a:args(e[1])};cache.set(id,c)}return c};
  const all=k=>(kinds.get(k)||[]).map(get),P=x=>get(x).a[0];
  // 長さの単位（m にそろえる）
  let U=1;for(const u of all('IFCSIUNIT'))if(u.a[1]==='.LENGTHUNIT')U={'.MILLI':.001,'.CENTI':.01,'.DECI':.1,'.KILO':1000}[u.a[2]]||1;
  for(const u of all('IFCCONVERSIONBASEDUNIT'))if(u.a[1]==='.LENGTHUNIT'){const v=get(u.a[3]).a[0],b=get(get(u.a[3]).a[1]);U=(v.v??v)*(b?.a[2]==='.MILLI'?.001:1)}
  // 位置と向き。[x軸, y軸, z軸, 原点]
  const I=[[1,0,0],[0,1,0],[0,0,1],[0,0,0]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
  const mul=(M,p)=>[0,1,2].map(i=>M[0][i]*p[0]+M[1][i]*p[1]+M[2][i]*p[2]+M[3][i]),dirm=(M,p)=>[0,1,2].map(i=>M[0][i]*p[0]+M[1][i]*p[1]+M[2][i]*p[2]),com=(A,B)=>[dirm(A,B[0]),dirm(A,B[1]),dirm(A,B[2]),mul(A,B[3])];
  const v3=p=>[p[0]*U,p[1]*U,(p[2]||0)*U];
  const axis=x=>{const e=get(x);if(!e)return I;const o=v3(P(e.a[0]));if(e.t==='IFCAXIS2PLACEMENT2D'){const d=e.a[1]?unit([...P(e.a[1]).slice(0,2),0]):[1,0,0];return [d,[-d[1],d[0],0],[0,0,1],o]}
    const z=e.a[1]?unit(P(e.a[1])):[0,0,1];let d=e.a[2]?P(e.a[2]):Math.abs(z[0])>.9?[0,1,0]:[1,0,0];const k=d[0]*z[0]+d[1]*z[1]+d[2]*z[2];d=unit(d.map((v,i)=>v-k*z[i]));return [d,cross(z,d),z,o]};
  const plc=new Map(),place=x=>{const e=get(x);if(!e||e.t!=='IFCLOCALPLACEMENT')return I;let m=plc.get(e.id);if(!m){m=com(e.a[0]?place(e.a[0]):I,axis(e.a[1]));plc.set(e.id,m)}return m};
  const miss={};const no=k=>{miss[k]=(miss[k]||0)+1;return []};
  // 線（2次元・3次元）を点の並びにする
  const arc=(M,r,a,b)=>{const n=Math.max(4,Math.ceil(Math.abs(b-a)/.26)),o=[];for(let i=0;i<=n;i++){const t=a+(b-a)*i/n;o.push(mul(M,[r*Math.cos(t),r*Math.sin(t),0]))}return o};
  function curve(x){const e=get(x);if(!e)return [];if(e.t==='IFCPOLYLINE')return e.a[0].map(p=>v3(P(p)));if(e.t==='IFCCIRCLE')return arc(axis(e.a[0]),e.a[1]*U,0,2*Math.PI);
    if(e.t==='IFCINDEXEDPOLYCURVE')return P(e.a[0]).map(v3);
    if(e.t==='IFCCOMPOSITECURVE')return e.a[0].flatMap(s=>{const g=get(s),c=curve(g.a[2]);return g.a[1]==='.F'?c.reverse():c});
    if(e.t==='IFCTRIMMEDCURVE'){const b=get(e.a[0]),pt=t=>{for(const v of t){const q=v&&v.r!==undefined?get(v):null;if(q)return v3(P(q))}},A=pt(e.a[1]),B=pt(e.a[2]),num=t=>t.find(v=>v&&v.t==='IFCPARAMETERVALUE')?.v;
      if(b.t==='IFCCIRCLE'){const M=axis(b.a[0]),an=p=>{const d=[0,1,2].map(i=>p[i]-M[3][i]);return Math.atan2(d[0]*M[1][0]+d[1]*M[1][1]+d[2]*M[1][2],d[0]*M[0][0]+d[1]*M[0][1]+d[2]*M[0][2])};let a=A?an(A):num(e.a[1]),c=B?an(B):num(e.a[2]);if(e.a[3]==='.F'){while(c>a)c-=2*Math.PI}else while(c<a)c+=2*Math.PI;return arc(M,b.a[1]*U,a,c)}
      return A&&B?[A,B]:no(b.t)}
    return no(e.t)}
  function profile(x){const e=get(x),k=e.t.slice(3),rc=(a,b)=>[[-a/2,-b/2,0],[a/2,-b/2,0],[a/2,b/2,0],[-a/2,b/2,0]];
    if(k==='ARBITRARYCLOSEDPROFILEDEF')return [curve(e.a[2])];if(k==='ARBITRARYPROFILEDEFWITHVOIDS')return [curve(e.a[2]),...e.a[3].map(curve)];
    if(!/PROFILEDEF$/.test(k)||k==='COMPOSITEPROFILEDEF'||k==='DERIVEDPROFILEDEF')return no(e.t);
    const M=e.a[2]?axis(e.a[2]):I,a=e.a.slice(3).map(v=>v*U);let o;
    if(/^CIRCLE/.test(k)){o=[arc(I,a[0],0,2*Math.PI).slice(1)];if(k==='CIRCLEHOLLOWPROFILEDEF')o.push(arc(I,a[0]-a[1],0,2*Math.PI).slice(1))}
    else if(/^(ISHAPE|ASYMMETRICISHAPE)/.test(k)){const [w,h,t,f]=a,y=h/2,x1=w/2,s=t/2;o=[[[-x1,-y],[x1,-y],[x1,-y+f],[s,-y+f],[s,y-f],[x1,y-f],[x1,y],[-x1,y],[-x1,y-f],[-s,y-f],[-s,-y+f],[-x1,-y+f]].map(p=>[...p,0])]}
    else if(k==='RECTANGLEHOLLOWPROFILEDEF')o=[rc(a[0],a[1]),rc(a[0]-2*a[2],a[1]-2*a[2])];
    else if(/^(RECTANGLE|ROUNDEDRECTANGLE|LSHAPE|USHAPE|CSHAPE|TSHAPE|ZSHAPE)/.test(k))o=[/^(RECT|ROUND)/.test(k)?rc(a[0],a[1]):rc(a[1]||a[0],a[0])];else return no(e.t);
    return o.map(l=>l.map(p=>mul(M,p)))}
  // 立体を「面（外側の輪と穴の輪）」の集まりにする
  const swept=(rings,v)=>{const F=[];rings=rings.filter(r=>r.length>2);if(!rings.length)return F;F.push(rings,rings.map(r=>r.map(p=>p.map((c,i)=>c+v[i]))));for(const r of rings)for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];F.push([[a,b,b.map((c,j)=>c+v[j]),a.map((c,j)=>c+v[j])]])}return F};
  const tf=(F,M)=>F.map(f=>f.map(l=>l.map(p=>mul(M,p))));
  function shape(x,dep=0){const e=get(x);if(!e||dep>8)return [];const shell=s=>get(s).a[0].map(f=>get(f).a[0].map(b=>get(get(b).a[0])).filter(l=>l.t==='IFCPOLYLOOP').map(l=>l.a[0].map(p=>v3(P(p))))).filter(f=>f.length);
    switch(e.t){
      case'IFCEXTRUDEDAREASOLID':{const M=axis(e.a[1]),d=unit(P(e.a[2])),h=e.a[3]*U;return tf(swept(profile(e.a[0]),d.map(v=>v*h)),M)}
      case'IFCFACETEDBREP':case'IFCFACETEDBREPWITHVOIDS':return shell(e.a[0]);
      case'IFCSHELLBASEDSURFACEMODEL':case'IFCFACEBASEDSURFACEMODEL':return e.a[0].flatMap(shell);
      case'IFCMAPPEDITEM':{const s=get(e.a[0]),o=axis(s.a[0]),t=get(e.a[1]),d=t.a,sc=d[3]||1,x1=d[0]?unit(P(d[0])):[1,0,0],y1=d[1]?unit([...P(d[1]),0].slice(0,3)):[0,1,0],z1=d[4]?unit(P(d[4])):cross(x1,y1),M=[x1.map(v=>v*sc),y1.map(v=>v*sc),z1.map(v=>v*sc),v3(P(d[2]))];
        const inv=p=>{const q=p.map((v,i)=>v-o[3][i]);return [0,1,2].map(i=>q[0]*o[i][0]+q[1]*o[i][1]+q[2]*o[i][2])};return get(s.a[1]).a[3].flatMap(i=>shape(i,dep+1)).map(f=>f.map(l=>l.map(p=>mul(M,inv(p)))))}
      case'IFCBOOLEANCLIPPINGRESULT':case'IFCBOOLEANRESULT':return shape(e.a[1],dep+1); // 削る前の形で代える
      case'IFCTRIANGULATEDFACESET':case'IFCPOLYGONALFACESET':{const p=P(e.a[0]).map(v3);return e.t==='IFCTRIANGULATEDFACESET'?e.a[3].map(t=>[t.map(i=>p[i-1])]):e.a[2].map(f=>{const g=get(f);return [g.a[0],...(g.a[1]||[])].map(l=>l.map(i=>p[i-1]))})}
    } return no(e.t)}
  // 情報：種類の名前・系統・風量など
  const typ=new Map(),prop=new Map(),sys=new Map(),flow=new Map(),put=(M,k,v)=>{let a=M.get(k);if(!a)M.set(k,a=[]);a.push(v)};
  for(const r of all('IFCRELDEFINESBYTYPE'))for(const o of r.a[4])typ.set(o.r,get(r.a[5]));
  for(const r of all('IFCRELDEFINESBYPROPERTIES'))for(const o of r.a[4])for(const d of Array.isArray(r.a[5])?r.a[5]:[r.a[5]])put(prop,o.r,d);
  for(const r of all('IFCRELASSIGNSTOGROUP')){const g=get(r.a[6]);if(g&&/SYSTEM/.test(g.t))for(const o of r.a[4])put(sys,o.r,[g.a[2],g.a[4]].filter(Boolean).join(' '))}
  for(const r of all('IFCRELCONNECTSPORTTOELEMENT')){const p=get(r.a[4]);if(p&&p.a[7])put(flow,r.a[5].r,p.a[7])}
  const props=(id,t)=>{const o={};const rd=x=>{const s=get(x);if(s?.t==='IFCPROPERTYSET')for(const p of s.a[4]||[]){const q=get(p);if(q?.t==='IFCPROPERTYSINGLEVALUE'&&q.a[2]!=null)o[q.a[0]]=q.a[2]}};for(const s of t?.a[5]||[])rd(s);for(const s of prop.get(id)||[])rd(s);return o};
  const SKIP=/^IFC(OPENINGELEMENT|OPENINGSTANDARDCASE|SITE|GRID|ANNOTATION|DISTRIBUTIONPORT|BUILDING|BUILDINGSTOREY|VIRTUALELEMENT)$/,els=[],spaces=[];
  for(const k of kinds.keys()){ if(SKIP.test(k)||/^IFC(REL|PROPERTY|QUANTITY|MATERIAL)|TYPE$|STYLE$/.test(k))continue;
    for(const id of kinds.get(k)){const raw=T.get(id)[1];if(!/^\s*'/.test(raw))break;const e=get(id),rp=get(e.a[6]);if(!rp||rp.t!=='IFCPRODUCTDEFINITIONSHAPE')continue;
      const M=place(e.a[5]);let F=[];for(const r of rp.a[2].map(get)){if(/^(Axis|FootPrint|Box|Plan|Annotation|Profile|Reference|CoG|Clearance)$/i.test(r.a[1]||''))continue;for(const i of r.a[3]){try{for(const f of shape(i))F.push(f)}catch(x){no('読めない形')}}}
      if(!F.length)continue;F=tf(F,M);const t=typ.get(id),o={id,cls:k,name:e.a[2]||'',type:t?t.a[2]||'':'',tcls:t?t.t:'',tkind:t?String(t.a[9]||''):'',objtype:e.a[4]||'',sys:(sys.get(id)||[]).join(' '),flow:(flow.get(id)||[]).join(' '),props:props(id,t),F};
      if(k==='IFCSPACE'){o.name=e.a[7]||o.name;spaces.push(o)}else els.push(o)}}
  const storeys=all('IFCBUILDINGSTOREY').map(s=>({name:s.a[7]||s.a[2]||'',z:s.a[5]?place(s.a[5])[3][2]:(s.a[9]||0)*U})).sort((a,b)=>a.z-b.z);
  // 建物の向き：壁の横線の向きを長さで数え、一番多い向きをまっすぐにそろえる
  const H=new Float64Array(180);for(const e of els)if(/WALL|SLAB|BEAM/.test(e.cls))for(const f of e.F)for(const l of f)for(let i=0;i<l.length;i++){const a=l[i],b=l[(i+1)%l.length],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);if(d<.3||Math.abs(b[2]-a[2])>.01)continue;let g=Math.atan2(dy,dx)*180/Math.PI;g=((g%90)+90)%90;H[Math.round(g*2)%180]+=d}
  let bi=0;for(let i=1;i<180;i++)if(H[i]>H[bi])bi=i;let an=bi/2;if(an>45)an-=90;const c=Math.cos(-an*Math.PI/180),s=Math.sin(-an*Math.PI/180);
  for(const e of [...els,...spaces]){const b=e.b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(const f of e.F)for(const l of f)for(const p of l){if(bi){const x=p[0]*c-p[1]*s;p[1]=p[0]*s+p[1]*c;p[0]=x}for(let i=0;i<3;i++){if(p[i]<b[i])b[i]=p[i];if(p[i]>b[i+3])b[i+3]=p[i]}}}
  // 北の向き（図面に書いてあれば）。建物をまっすぐにそろえた後の角度（度、右が0・上が90）
  let north=null;for(const x of all('IFCGEOMETRICREPRESENTATIONCONTEXT')){const d=x.a[5]&&get(x.a[5]);if(d?.t==='IFCDIRECTION'&&/model|plan/i.test(x.a[1]||'Model')){const [p,q]=d.a[0];if(Math.hypot(p,q)>.1)north=Math.atan2(p*s+q*c,p*c-q*s)*180/Math.PI;break}}
  const no2=new Map();for(const e of els){const a=e.props.data_class,b=e.props.sequence_number;if(a&&b)no2.set((a.v??a)+(b.v??b),e)}
  return {els,spaces,no:no2,storeys:storeys.length?storeys:[{name:'',z:els.reduce((m,e)=>/SLAB/.test(e.cls)?Math.min(m,e.b[5]):m,1e9)}],miss,turn:an,north};
}
// 縦の線ごとに、物の中に入っている高さの範囲を出す。cb(列, 下, 上)
function columns(F,g,cb){const hit=new Map();
  for(const f of F){let n=[0,0,0];const o=f[0];if(o.length<3)continue;for(let i=0;i<o.length;i++){const a=o[i],b=o[(i+1)%o.length];n[0]+=(a[1]-b[1])*(a[2]+b[2]);n[1]+=(a[2]-b[2])*(a[0]+b[0]);n[2]+=(a[0]-b[0])*(a[1]+b[1])}
    const l=Math.hypot(...n);if(l<1e-9||Math.abs(n[2])/l<1e-3)continue;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of o){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}
    const j0=Math.max(0,Math.ceil((y0-g.y0)/g.r-.5)),j1=Math.min(g.ny-1,Math.floor((y1-g.y0)/g.r-.5)),q=o[0];
    for(let j=j0;j<=j1;j++){const y=g.y0+(j+.5)*g.r+1.3e-6,X=[];for(const r of f)for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];if((a[1]>y)!==(b[1]>y))X.push(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]))}X.sort((a,b)=>a-b);
      for(let k=0;k+1<X.length;k+=2)for(let i=Math.max(0,Math.ceil((X[k]-g.x0)/g.r-.5-1e-6));i<g.nx&&g.x0+(i+.5)*g.r<X[k+1]-1e-6;i++){const x=g.x0+(i+.5)*g.r,z=q[2]-(n[0]*(x-q[0])+n[1]*(y-q[1]))/n[2],c=j*g.nx+i;let a=hit.get(c);if(!a)hit.set(c,a=[]);a.push(z)}}}
  for(const [c,a] of hit){a.sort((x,y)=>x-y);if(a.length%2)cb(c,a[0]-.01,a[a.length-1]);else for(let i=0;i<a.length;i+=2)cb(c,a[i],a[i+1])}}
// 1つの階の間取り：壁で囲まれた部屋を見つける
const ARCH=/WALL|SLAB|ROOF|COVERING|COLUMN|BEAM|MEMBER|PLATE|WINDOW|DOOR|CURTAIN|STAIR|FOOTING/,MEPC=/FLOW|DUCT|PIPE|AIRTERMINAL|CABLE|DISTRIBUTION|SANITARY|LIGHT|OUTLET|VALVE|DAMPER|FAN|COIL|FILTER|PUMP/;
function isAir(e){const t=[e.name,e.type,e.objtype].join(' ');return e.cls==='IFCAIRTERMINAL'||e.tcls==='IFCAIRTERMINALTYPE'||/^IFC(FLOWTERMINAL|BUILDINGELEMENTPROXY|DISTRIBUTION\w*)$/.test(e.cls)&&/制気口|吹出|吸込|アネモ|ガラリ|ディフューザ|ノズル|\b(VHS|VS|HS|GVS|GV|VH|C2|E2|KL|BL)\b/i.test(t)}
// 図面に書いてある情報を1つ読む（値だけ）
const pv=(e,k)=>{const v=e&&e.props[k];return v==null?null:typeof v==='object'?v.v:v};
// 制気口の吹く向き：レブロ・Tfas は「主の向き×副の向き」が口の裏へ向くので、その反対。書いていなければ、表の面にある「基準点」が外側の寸法のどの面に近いかで決める。分からなければ null
function frontOf(M,e){const V=k=>{const s=String(pv(e,k+'or')||pv(e,k+'er')||'').split(',').map(Number);return s.length===3&&s.every(isFinite)&&Math.hypot(...s)>.5?s:null},m1=V('main_vect'),m2=V('sub_vect');
  if(m1&&m2){const n=[m2[1]*m1[2]-m2[2]*m1[1],m2[2]*m1[0]-m2[0]*m1[2],m2[0]*m1[1]-m2[1]*m1[0]],a=-M.turn*Math.PI/180,c=Math.cos(a),q=Math.sin(a),v=[n[0]*c-n[1]*q,n[0]*q+n[1]*c,n[2]],i=[0,1,2].reduce((x,y)=>Math.abs(v[y])>Math.abs(v[x])+.01?y:x,0);if(Math.abs(v[i])>.5)return [['right','left'],['back','front'],['top','up']][i][v[i]>0?1:0]}
  const s=String(pv(e,'setting_basis_point')||'').split(',').map(v=>parseFloat(v)/1000);if(s.length<3||s.some(v=>!isFinite(v)))return null;const a=-M.turn*Math.PI/180,c=Math.cos(a),n=Math.sin(a),p=[s[0]*c-s[1]*n,s[0]*n+s[1]*c,s[2]],b=e.b;let m=.5,k=null;
  for(let i=0;i<3;i++){const h=(b[i+3]-b[i])/2,d=(p[i]-(b[i]+b[i+3])/2)/h;if(Math.abs(d)>1.5)return null;if(Math.abs(d)>m){m=Math.abs(d);k=[['right','left'],['back','front'],['top','up']][i][d>0?1:0]}}return k}
// 吹出しか吸込みか：つながっているダクトの用途番号（1 給気・2 還気・3 外気・4 排気）→給排の区別→名前 の順に見る
function isRet(M,e){const no=String(pv(e,'connecting_point_1')||'').split(',')[3],d=M.no.get(no)||null;for(const u of [d&&pv(d,'use'),pv(e,'use')])if(/^[1-4]$/.test(u||''))return u==='2'||u==='4';const k=pv(e,'給排の区別');if(k)return /吸/.test(k);return /還|排気|吸込|(^|[^A-Za-z])(RA|EA)([^A-Za-z]|$)/.test([e.name,e.type,e.objtype,e.sys].join(' '))}
const blocks=e=>!/COVERING|SLAB|ROOF/.test(e.cls);
// 壁の無い所を塗り分けて、つながった所に番号を付ける。cb(番号, マスの数, 端に届いたか, 範囲)
function flood(g,w,lab,id,cb){const N=g.nx*g.ny,st=[];for(let s=0;s<N;s++){if(w[s]||lab[s])continue;id++;lab[s]=id;st.push(s);let n=0,edge=false,bx=[1e9,1e9,-1,-1];while(st.length){const c=st.pop(),i=c%g.nx,j=(c-i)/g.nx;n++;if(i<bx[0])bx[0]=i;if(i>bx[2])bx[2]=i;if(j<bx[1])bx[1]=j;if(j>bx[3])bx[3]=j;if(!i||!j||i===g.nx-1||j===g.ny-1)edge=true;
      if(i&&!w[c-1]&&!lab[c-1]){lab[c-1]=id;st.push(c-1)}if(i<g.nx-1&&!w[c+1]&&!lab[c+1]){lab[c+1]=id;st.push(c+1)}if(j&&!w[c-g.nx]&&!lab[c-g.nx]){lab[c-g.nx]=id;st.push(c-g.nx)}if(j<g.ny-1&&!w[c+g.nx]&&!lab[c+g.nx]){lab[c+g.nx]=id;st.push(c+g.nx)}}cb(id,n,edge,bx)}return id}
function wallsIn(V,g,cut){const w=new Uint8Array(g.nx*g.ny);for(const e of V)if(e.b[3]>g.x0&&e.b[0]<g.x0+g.nx*g.r&&e.b[4]>g.y0&&e.b[1]<g.y0+g.ny*g.r)columns(e.F,g,(c,a,b)=>{if(a<cut&&b>cut)w[c]=1});return w}
const cellOf=(g,x,y)=>{const i=Math.floor((x-g.x0)/g.r),j=Math.floor((y-g.y0)/g.r);return i<0||j<0||i>=g.nx||j>=g.ny?-1:j*g.nx+i};
function floorPlan(M,si){const z0=M.storeys[si].z,z9=M.storeys[si+1]?.z??1e9,cut=z0+1.2,A=M.els.filter(e=>e.b[5]>z0+.02&&e.b[2]<Math.min(z9,z0+12)-.02),W=A.filter(e=>ARCH.test(e.cls)),V=W.filter(e=>blocks(e)&&e.b[2]<cut&&e.b[5]>cut),note=[];
  let X0=1e9,Y0=1e9;for(const e of W){X0=Math.min(X0,e.b[0]);Y0=Math.min(Y0,e.b[1])}
  // 近い壁どうしをかたまりにまとめる。離れた建物や別の図は、別々の方眼で調べる（大きい図面でも止まらないように）
  let C=V.map(e=>({b:[e.b[0],e.b[1],e.b[3],e.b[4]],n:1}));for(let go=true;go;){go=false;const D=[];for(const c of C){let t=null;for(const d of D)if(c.b[0]<d.b[2]+.12&&c.b[2]>d.b[0]-.12&&c.b[1]<d.b[3]+.12&&c.b[3]>d.b[1]-.12){t=d;break}if(t){t.b=[Math.min(t.b[0],c.b[0]),Math.min(t.b[1],c.b[1]),Math.max(t.b[2],c.b[2]),Math.max(t.b[3],c.b[3])];t.n+=c.n;go=true}else D.push(c)}C=D}
  const subs=[],rooms=[];let id=0;for(const {b} of C){if(b[2]-b[0]<1.2||b[3]-b[1]<1.2)continue;let r=.05;while((b[2]-b[0])*(b[3]-b[1])/r/r>12e6)r*=2;if(r>.05)note.push(`とても大きい建物なので、${r*100}cmのマスで部屋を探しています。薄い壁を見落とすことがあります。`);
    const o0=X0-2*r,p0=Y0-2*r,i0=Math.floor((b[0]-o0)/r)-2,j0=Math.floor((b[1]-p0)/r)-2,g={x0:o0+i0*r,y0:p0+j0*r,r};g.nx=Math.ceil((b[2]-g.x0)/r)+3;g.ny=Math.ceil((b[3]-g.y0)/r)+3;const w=wallsIn(V,g,cut),lab=new Int32Array(g.nx*g.ny),s={g,w,lab,out:new Set()};let any=0;
    id=flood(g,w,lab,id,(k,n,edge,bx)=>{if(edge)s.out.add(k);if(!edge&&n*r*r>=1.5){any=1;rooms.push({id:k,area:n*r*r,bx,name:'',s,up:0})}});if(any)subs.push(s)}
  const labAt=(x,y)=>{for(const s of subs){const c=cellOf(s.g,x,y);if(c>=0&&s.lab[c])return s.lab[c]}return 0},ids=new Set(rooms.map(R=>R.id));
  for(const s of M.spaces){if(s.b[2]>cut||s.b[5]<z0+.5)continue;for(const S of subs){const r=S.g.r,hit={};if(s.b[3]<S.g.x0||s.b[0]>S.g.x0+S.g.nx*r||s.b[4]<S.g.y0||s.b[1]>S.g.y0+S.g.ny*r)continue;columns(s.F,S.g,c=>{hit[S.lab[c]]=(hit[S.lab[c]]||0)+1});let b=0,m=0;for(const k in hit)if(+k&&hit[k]>m){m=hit[k];b=+k}const R=rooms.find(q=>q.id===b);if(R&&m*r*r>.4*s.b.length/6)R.name=R.name||s.name}}
  // 制気口がどの部屋にあるか（壁付けは、壁の前の部屋）
  // 図面に同じ制気口が重ねて描いてあるときは、1つとして数える（同じ名前・同じ風量で、上から見て5cm以内、高さの差30cm以内）
  const air=[];let dup=0;for(const e of A.filter(isAir)){if(air.some(q=>q.name===e.name&&pv(q,'air_volume')===pv(e,'air_volume')&&[0,1,3,4].every(i=>Math.abs(q.b[i]-e.b[i])<.05)&&Math.abs(q.b[2]-e.b[2])<.3))dup++;else air.push(e)}if(dup)note.push(`同じ所に重ねて描いてある制気口が${dup}個あったので、1つずつとして数えています。`);
  const T=air.map(e=>{const b=e.b,cx=(b[0]+b[3])/2,cy=(b[1]+b[4])/2,dir=frontOf(M,e),ret=isRet(M,e);let q=labAt(cx,cy),face='top';const wx=b[3]-b[0],wy=b[4]-b[1],wz=b[5]-b[2],flat=dir?dir==='top':wz<=Math.min(wx,wy)*1.01||b[2]-z0>1.9&&Math.min(wx,wy)>.6*Math.max(wx,wy);
    if(dir==='up')return {e,room:0,face:'up',dir,flat,ret};
    if(!flat||!ids.has(q)){const ax=dir&&!flat?(dir==='left'||dir==='right'?0:1):wx<wy?0:1,half=(ax?wy:wx)/2;for(const s of dir&&!flat?[dir==='left'||dir==='front'?1:-1]:[1,-1])for(let d=half+.03;d<half+.4;d+=.05){const l=labAt(cx+(ax?0:s*d),cy+(ax?s*d:0));if(ids.has(l)&&!flat){q=l;face=ax?(s>0?'front':'back'):(s>0?'left':'right');d=9}if(d===9)break}}
    if(!flat&&face==='top'){face=dir||null;if(dir)q=0}
    return {e,room:q,face,dir,flat,ret}});for(const R of rooms){R.n=T.filter(t=>t.room===R.id&&t.face).length;R.up=T.filter(t=>t.face==='up'&&labAt((t.e.b[0]+t.e.b[3])/2,(t.e.b[1]+t.e.b[4])/2)===R.id).length}rooms.sort((a,b)=>b.n-a.n||b.area-a.area);
  // 外かどうか：壁のかたまりの外側とつながっている所（s.out）か、かたまりの範囲の外
  const outAt=(x,y)=>{let any=false;for(const s of subs){const c=cellOf(s.g,x,y);if(c<0)continue;any=true;if(s.lab[c])return s.out.has(s.lab[c]);if(s.w[c])return null}return any?null:true};
  return {rooms,subs,V,W,A,T,z0,cut,labAt,outAt,ids,G:A.filter(isGlass),north:M.north,note}}
// 図面の窓：窓の部品と、ガラスの板（カーテンウォール）
function isGlass(e){return e.cls==='IFCWINDOW'||e.cls==='IFCWINDOWSTANDARDCASE'||e.cls==='IFCCURTAINWALL'||e.cls==='IFCPLATE'&&/CURTAIN_PANEL|ガラス|硝子|GLASS|GLAZ/i.test([e.name,e.type,e.objtype,e.tkind].join(' '))}
// 部屋に面した窓を拾う。外に面した物だけ（向こう側が別の部屋の物は使わない）。すぐ隣の同じ高さの窓は1つにまとめる
function roomWins(pl,R,X,Y,at){const {g,lab}=R.s,inn=(x,y)=>{const c=cellOf(g,x,y);return c>=0&&lab[c]===R.id},f=v=>+v.toFixed(3),L=[];let inside=0,flat=0;
  for(const e of pl.G){const b=e.b,wx=b[3]-b[0],wy=b[4]-b[1],wz=b[5]-b[2],cx=(b[0]+b[3])/2,cy=(b[1]+b[4])/2;if(b[3]<X-1||b[4]<Y-1||b[0]>X+g.nx*g.r+1||b[1]>Y+g.ny*g.r+1)continue;if(wz<Math.min(wx,wy)){if(inn(cx,cy))flat++;continue}if(Math.max(wx,wy)<.2||wz<.2)continue;
    const ax=wx<wy?0:1,h=(ax?wy:wx)/2,first=(s,t)=>{for(let d=0;d<h+.5;d+=.01)if(t(cx+(ax?0:s*d),cy+(ax?s*d:0)))return d;return null};let s=0,d=null;for(const k of [1,-1]){const q=first(k,inn);if(q!=null&&(d==null||q<d)){d=q;s=k}}if(!s)continue;
    const o=first(-s,(x,y)=>pl.ids.has(pl.labAt(x,y))||inn(x,y));if(o!=null){inside++;continue}
    const face=ax?(s>0?'front':'back'):(s>0?'left':'right'),px=cx+(ax?0:s*d),py=cy+(ax?s*d:0),zt=at(px-X+(ax?0:s*.03),py-Y+(ax?s*.03:0))||9,z=Math.max(0,b[2]-pl.z0),z1=Math.min(zt,b[5]-pl.z0);if(z1-z<.2)continue;
    const tx=[e.name,e.type,e.objtype,...Object.values(e.props).map(v=>typeof v==='object'?v&&v.v:v)].join(' '),uv=parseFloat(pv(e,'ThermalTransmittance')),U=uv>=.5&&uv<=7?uv:0,gl=/Low[-‐－ ]?E/i.test(tx)?'遮熱Low-Eペア':/ペア|複層|二重|DOUBLE/i.test(tx)?'透明ペア':U&&U<2.4?'遮熱Low-Eペア':U&&U<4?'透明ペア':null;
    const p=Math.round((ax?py-Y:px-X)/g.r)*g.r,m=ax?cx-X:cy-Y,w=(ax?wx:wy)/2;L.push({face,p,a:Math.max(0,m-w),b:Math.min((ax?R.bx[2]-R.bx[0]+1:R.bx[3]-R.bx[1]+1)*g.r,m+w),z,z1,gl,U})}
  L.sort((a,b)=>a.face<b.face?-1:a.face>b.face?1:a.p-b.p||a.z-b.z||a.a-b.a);const O=[];for(const w of L){const q=O.find(q=>q.face===w.face&&Math.abs(q.p-w.p)<.11&&Math.abs(q.z-w.z)<.1&&Math.abs(q.z1-w.z1)<.1&&w.a<q.b+.15&&w.b>q.a-.15);if(q){q.a=Math.min(q.a,w.a);q.b=Math.max(q.b,w.b);q.gl=q.gl||w.gl;q.U=q.U||w.U}else O.push({...w})}
  return {inside,flat,wins:O.map(w=>{const X=w.face==='left'||w.face==='right',m=f((w.a+w.b)/2);return {name:'窓',win:w.face,w:f(w.b-w.a),d:.1,h:f(w.z1-w.z),z:f(w.z),x:X?f(w.p):m,y:X?m:f(w.p),gl:w.gl||'透明1枚',blind:0,...(w.gl?{}:{gg:1}),...(w.U?{U:w.U}:{})}})}}
// 部屋の壁が、面ごとにどれだけ外に面しているか（0〜1）。壁の厚さ80cmまで先を見る。図面に「外部でない」と書いてある壁は除く
function outShare(pl,R){const {g,lab,w}=R.s,NO=pl.V.filter(e=>/WALL/.test(e.cls)&&/^\.?F/i.test(String(pv(e,'IsExternal')??''))),S={left:[0,0],right:[0,0],front:[0,0],back:[0,0]},D={left:[-1,0],right:[1,0],front:[0,-1],back:[0,1]};
  for(let j=R.bx[1];j<=R.bx[3];j++)for(let i=R.bx[0];i<=R.bx[2];i++){if(lab[j*g.nx+i]!==R.id)continue;for(const k in D){const [p,q]=D[k],a=i+p,b=j+q;if(a>=0&&b>=0&&a<g.nx&&b<g.ny&&lab[b*g.nx+a]===R.id)continue;S[k][1]++;if(a<0||b<0||a>=g.nx||b>=g.ny||!w[b*g.nx+a])continue;
      const x=g.x0+(i+.5)*g.r,y=g.y0+(j+.5)*g.r;if(NO.some(e=>x+p*.1>e.b[0]&&x+p*.1<e.b[3]&&y+q*.1>e.b[1]&&y+q*.1<e.b[4]))continue;for(let d=.075;d<.85;d+=.05){const X=x+p*d,Y=y+q*d;if(pl.labAt(X,Y)&&!pl.outAt(X,Y))break;if(pl.outAt(X,Y)){S[k][0]++;break}}}}
  return Object.fromEntries(Object.entries(S).map(([k,[a,b]])=>[k,b&&a/b>.02?+(a/b).toFixed(3):0]))}
// 壁の無い図面：図の上で囲んだ四角（x0,y0,x1,y1。m）を部屋とみなす。中に壁があれば除いて、一番広い所を使う
function frameRoom(pl,box){const r=.05,[x0,y0,x1,y1]=box,g={x0,y0,r,nx:Math.max(2,Math.round((x1-x0)/r)),ny:Math.max(2,Math.round((y1-y0)/r))},w=wallsIn(pl.V,g,pl.cut),lab=new Int32Array(g.nx*g.ny);let m=0,R=null;flood(g,w,lab,0,(k,n,e,bx)=>{if(n>m){m=n;R={id:k,area:n*r*r,bx,name:'囲んだ範囲',s:{g,w,lab},box}}});if(!R)return null;
  const inn=(x,y)=>{const c=cellOf(g,x,y);return c>=0&&lab[c]===R.id},NV={left:[1,0],right:[-1,0],front:[0,1],back:[0,-1]};R.T=[];R.up=0;
  for(const t of pl.T){const b=t.e.b,cx=(b[0]+b[3])/2,cy=(b[1]+b[4])/2,on=f=>{const n=NV[f],h=(n[0]?b[3]-b[0]:b[4]-b[1])/2+.1;return inn(cx+n[0]*h,cy+n[1]*h)};if(t.dir==='up'){if(inn(cx,cy))R.up++;continue}
    if(t.flat){if(inn(cx,cy))R.T.push({...t,face:'top',room:R.id});continue}
    let f=t.dir;if(!f){const c=b[3]-b[0]<b[4]-b[1]?['left','right']:['front','back'],ok=c.filter(on);f=ok.length<2?ok[0]:(c[0]==='left'?cx-x0<x1-cx:cy-y0<y1-cy)?c[0]:c[1]}if(f&&on(f))R.T.push({...t,face:f,room:R.id})}
  R.n=R.T.length;const L=R.T.filter(t=>t.face==='top').map(t=>t.e.b[2]-pl.z0).filter(z=>z>1.8).sort((a,b)=>a-b);const Y=R.T.filter(t=>t.face!=='top').map(t=>t.e.b[5]-pl.z0+.1);R.ceil0=L.length?Math.round(L[L.length>>1]*100)/100:Y.length?Math.max(2.7,Math.round(Math.max(...Y)*20)/20):null;return R}
// 選んだ部屋を、計算の条件（P）に直す。高さは天井の形（場所ごとの天井の高さ cm）で持つ
// opt.ceil＝天井の高さを決めて使う（囲んだ範囲）、opt.flip＝吹出しと吸込みを人が入れ替えた制気口
function roomScene(pl,R,opt={}){const {g,lab}=R.s,z0=pl.z0,r=g.r,i0=R.bx[0],j0=R.bx[1],nx=R.bx[2]-i0+1,ny=R.bx[3]-j0+1,X=g.x0+i0*r,Y=g.y0+j0*r,G={x0:X,y0:Y,r,nx,ny},N=nx*ny,Z=new Int16Array(N),top=new Float32Array(N).fill(99),inR=c=>lab[(j0+(c/nx|0))*g.nx+i0+c%nx]===R.id,near=e=>e.b[3]>X&&e.b[0]<X+nx*r&&e.b[4]>Y&&e.b[1]<Y+ny*r,note=[];
  if(!opt.ceil)for(const e of pl.W)if(near(e)&&/COVERING|SLAB|ROOF/.test(e.cls)&&e.b[5]>z0+1.6)columns(e.F,G,(c,a)=>{const h=a-z0;if(h>1.6&&h<top[c])top[c]=h});
  const H={};let has=0,tot=0;for(let c=0;c<N;c++)if(inR(c)){tot++;if(top[c]<50){has++;const k=Math.round(top[c]*20);H[k]=(H[k]||0)+1}}
  let mode=+Object.entries(H).sort((a,b)=>b[1]-a[1])[0]?.[0]/20||0;if(opt.ceil)mode=opt.ceil;else if(!mode){mode=2.7;note.push('天井が図面に無いので、高さ2700mmで仮に計算しています。')}else if(has<tot*.9)note.push('天井の無い所は、まわりと同じ高さにしています。');
  for(let c=0;c<N;c++)if(inR(c))Z[c]=Math.round((top[c]<50?top[c]:mode)*100);
  let ceil=0;for(const v of Z)if(v>ceil*100)ceil=v/100;const at=(x,y)=>{const i=Math.floor(x/r),j=Math.floor(y/r);return i<0||j<0||i>=nx||j>=ny?0:Z[j*nx+i]/100},f=v=>+v.toFixed(3),boxes=[];
  // 部屋の中に出ている物：梁・垂れ壁・家具・機器・露出ダクト
  for(const e of pl.A){if(!near(e)||isAir(e)||/COVERING|SLAB|ROOF|DOOR|WINDOW/.test(e.cls)&&!0)continue;const b=e.b,hang=b[2]>z0+1.2,arch=ARCH.test(e.cls);if(arch&&!hang&&b[5]>z0+1.2)continue; // 床から立つ壁・柱は、部屋の形のほうに入っている
    let n=0,lo=1e9,hi=-1e9,ax=1e9,ay=1e9,bx=-1e9,by=-1e9;columns(e.F,G,(c,a,t)=>{const h=Z[c]/100;a-=z0;t-=z0;if(!h||a>h-.05||t<.05)return;n++;const x=c%nx*r,y=(c/nx|0)*r;ax=Math.min(ax,x);ay=Math.min(ay,y);bx=Math.max(bx,x+r);by=Math.max(by,y+r);lo=Math.min(lo,a);hi=Math.max(hi,Math.min(t,h))});
    if(n<2||hi-lo<.05)continue;const E=(v,a,c)=>Math.min(c,Math.max(a,v)),x0=E(b[0]-X,ax-r,ax+r),x1=E(b[3]-X,bx-r,bx+r),y0=E(b[1]-Y,ay-r,ay+r),y1=E(b[4]-Y,by-r,by+r);boxes.push({name:e.name||'物',x:f((x0+x1)/2),y:f((y0+y1)/2),w:f(x1-x0),d:f(y1-y0),h:f(hi-Math.max(0,lo)),z:f(Math.max(0,lo)),fix:1,v:n*(hi-lo)})}
  boxes.sort((a,b)=>b.v-a.v);if(boxes.length>40){note.push(`部屋の中の物が${boxes.length}個あるので、大きい40個だけ使っています。`);boxes.length=40}for(const b of boxes)delete b.v;
  const outs=[],rets=[];let slant=0,over=0;for(const t of R.T||pl.T)if(t.room===R.id&&t.face){const e=t.e,b=e.b,tx=[e.name,e.type,e.objtype,e.sys].join(' '),x=f((b[0]+b[3])/2-X),y=f((b[1]+b[4])/2-Y),z=f((b[2]+b[5])/2-z0);
    let Q=null;for(const [k,v] of Object.entries(e.props))if(k==='air_volume'){const n=parseFloat(typeof v==='object'?v.v:v);if(n>0){Q=n;break}}else if(/風量|AirFlow|FlowRate|VolumeFlow/i.test(k)){const n=parseFloat(typeof v==='object'?v.v:v);if(n>0){Q=n<10||v?.t==='IFCVOLUMETRICFLOWRATEMEASURE'&&n<20?n*3600:n;break}}
    const ret=t.ret!==!!opt.flip?.has(e.id);let w=t.face==='top'||t.face==='front'||t.face==='back'?b[3]-b[0]:b[4]-b[1],h=t.face==='top'?b[4]-b[1]:b[5]-b[2];
    const T=tx+' '+e.tkind,kind=/アネモ|\bC2|\bE2|シーリング|ANEMO|ディフューザ|DIFFUSER/i.test(T)&&!/ライン|LINEAR/i.test(T)?'アネモ':/ライン|スリット|\b[KBCT]L\b|\b(?:[KB]L[SDTKQ]|VT?L)\b|LINEAR/i.test(T)?'ライン':/ノズル|NOZZLE|パンカ/i.test(T)?'ノズル':/(^|[^V])HS/.test(T)?'HS':'VHS',mn=kind==='ライン'?.01:.1,la=parseFloat(pv(e,'la'))/1000,wa=parseFloat(pv(e,'wa'))/1000;
    // 斜めに付いた物は外側の寸法が大きく出るので、図面に書いてある口の寸法（la＝横、wa＝縦）を使う
    if(/ライン|HS/.test(kind)&&la>0&&wa>0){if(t.face==='top'){const l=Math.max(la,wa),s=Math.min(la,wa),X=w>=h;if(l>s*2&&Math.min(w,h)>s+.15)slant++;w=X?l:s;h=X?s:l}else{w=la;h=wa}}
    const o={eid:e.id,name:e.name||e.type||'制気口',face:t.face,ow:f(Math.min(kind==='ライン'?6:2,Math.max(mn,w))),oh:f(Math.min(kind==='ライン'?6:1.2,Math.max(mn,h))),ox:x,oy:y,oz:z,Q:Q==null?null:Math.round(Q),kind};
    if(kind==='アネモ'){const c=/E2|角/.test(T)?'E2':/C2|丸/.test(T)?'C2':null,n=T.match(/(?:[#＃]|[CE]2[-‐－ 　]*)(12\.5|37\.5|15|20|25|30|35|40|45)(?![\d.])/);if(c)o.cone=c;if(n)o.no=+n[1]} // 型番（C2 #20 など）
    if(kind==='ライン'){const a=T.match(/(?:^|[^A-Z])[BK]L[-‐－ 　]?([SDTKQ])(?![A-Z])/),b=T.match(/V(?:TL|L)[-‐－ 　]?([1-4])(?!\d)/);if(a)o.slot={S:1,D:2,T:3,K:4,Q:4}[a[1]];else if(b)o.slot=+b[1];else{const c=T.match(/(?:^|[^A-Z])KL[-‐－ 　#＃]?(\d{1,2})(?![\d.])/);if(c)o.kl=+c[1]}} // スロットの本数（BL-S・D・T・K、VTL-1〜4）
    if(t.face==='left')o.ox=f(b[3]-X);if(t.face==='right')o.ox=f(b[0]-X);if(t.face==='front')o.oy=f(b[4]-Y);if(t.face==='back')o.oy=f(b[1]-Y);
    const op=parseFloat(pv(e,'開口比[%]'));if(op>=30&&op<=100&&/HS/.test(kind))o.open=op;
    // 後ろに壁や天井が無い物（部屋の中のダクトに付いた制気口）は、その場所に浮いた口として扱う（free）
    if(b[2]-z0>(at(o.ox,o.oy)||ceil)+.3){over++;continue}
    const n={left:[1,0],right:[-1,0],front:[0,1],back:[0,-1]}[t.face];if(!n){const c=at(o.ox,o.oy);if(c&&c-(b[2]-z0)>.25&&b[2]-z0>.3){o.free=1;o.oz=f(b[2]-z0)}}else if(at(o.ox-n[0]*.35,o.oy-n[1]*.35)&&at(o.ox+n[0]*.03,o.oy+n[1]*.03))o.free=1;else if(R.box){for(let k=0;k<20&&at(o.ox-n[0]*.02,o.oy-n[1]*.02);k++){o.ox=f(o.ox-n[0]*.02);o.oy=f(o.oy-n[1]*.02)}}
    (ret?rets:outs).push(o)}
  if(slant)note.push(`斜めに付いたラインが${slant}つあり、まっすぐな向きに直して計算しています。`);if(over)note.push(`天井より上にある制気口${over}つは使っていません。`);if(R.up)note.push(`上向きの制気口${R.up}つは使っていません。`);
  const WN=roomWins(pl,R,X,Y,at),ex=outShare(pl,R);if(WN.wins.length>20){WN.wins.sort((a,b)=>b.w*b.h-a.w*a.h);WN.wins.length=20;note.push('窓が多いので、大きい20個だけ使っています。')}for(const w of WN.wins)if(!ex[w.win])ex[w.win]=1;
  if(WN.wins.length)note.push(`図面の窓を${WN.wins.length}つ拾いました${WN.wins.some(w=>w.gg)?'（ガラスの種類が図面に無い物は、仮に透明1枚です）':''}。`);if(WN.inside)note.push(`部屋と部屋の間の窓${WN.inside}つは使っていません。`);if(WN.flat)note.push(`天井や屋根の窓${WN.flat}つは使っていません。`);
  // 高さの表を短くする：[高さ, 続く数, …]
  const rle=[];for(let c=0;c<N;){let n=1;while(c+n<N&&Z[c+n]===Z[c])n++;rle.push(Z[c],n);c+=n}
  return {w:f(nx*r),d:f(ny*r),ceil,plan:{r,nx,ny,z:rle},boxes,outs,rets,wins:WN.wins,ex,north:pl.north,note,at}}
if(typeof module!=='undefined')module.exports={readIFC,columns,floorPlan,frameRoom,roomScene};
