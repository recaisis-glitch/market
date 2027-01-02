/* 종목 흐름 읽기: 봉별 EMA5·10·20·50 상태와 걸어온 길을 계산해 말로 옮긴다. 화면(flow.html)과 node 양쪽에서 쓴다.
   봉은 [시각(초), 시가, 고가, 저가, 종가, 거래량]. 상태를 나누는 기준은 btc_live/flow.html 의 shape() 와 같다.
   과거 비율이나 성적은 적지 않는다.
   EMA100(f.X)은 차트에 그리기만 하는 선이다. 상태, 꼬임, 간격, 글로 읽기에는 넣지 않는다. */
const Flow=(()=>{
const EN=[5,10,20,50],NAME=['위로 쌓임','짧은 선만 위','꼬임','짧은 선만 아래','아래로 쌓임'],side=s=>s<2?1:s>2?-1:0,MIN=50,WARM=120;
const shape=([a,b,d,f],c)=>a>b&&b>d&&c>d?(d>f?0:1):a<b&&b<d&&c<d?(d<f?4:3):2;

/* ---- 봉 만들기 ---- */
function frame(key,name,sec,bars,opt={}){const f={key,name,sec,t:[],o:[],h:[],l:[],c:[],v:[],E:EN.map(()=>[]),X:[],S:[],...opt};for(const b of bars)push(f,b);return f}
function calc(f,j){const c=f.c[j];EN.forEach((n,e)=>{const E=f.E[e],p=j?E[j-1]:c;E[j]=p+2/(n+1)*(c-p)});const x=j?f.X[j-1]:f.x0??c;f.X[j]=x+2/101*(c-x);f.S[j]=shape(f.E.map(E=>E[j]),c)}
function push(f,[t,o,h,l,c,v]){f.t.push(t);f.o.push(o);f.h.push(h);f.l.push(l);f.c.push(c);f.v.push(v||0);calc(f,f.t.length-1)}
/* 작은 봉을 묶는다. key 가 같은 봉끼리 한 봉. whole 이면 앞이 잘린 첫 봉은 버린다 */
function group(bars,key,start,whole){const out=[];let k=null;for(const b of bars){const q=key(b[0]);if(q!==k){k=q;out.push([start?start(b[0]):b[0],...b.slice(1)])}else{const g=out.at(-1);g[2]=Math.max(g[2],b[2]);g[3]=Math.min(g[3],b[3]);g[4]=b[4];g[5]+=b[5]}}
  if(whole&&out.length&&bars[0][0]!==out[0][0])out.shift();return out}
const by=(bars,sec)=>group(bars,t=>Math.floor(t/sec),t=>Math.floor(t/sec)*sec,true);
/* 실시간 5분봉 하나를 모든 봉에 반영한다(하루 24시간 거래되는 시세만). dv 는 새로 늘어난 거래량 */
function live(F,[t,o,h,l,c],dv){for(const f of F){const g=Math.floor(t/f.sec)*f.sec,j=f.t.length-1;if(g<f.t[j])continue;if(g===f.t[j]){f.h[j]=Math.max(f.h[j],h);f.l[j]=Math.min(f.l[j],l);f.c[j]=c;f.v[j]+=dv;calc(f,j)}else push(f,[g,o,h,l,c,dv])}}

/* EMA100 을 그리기 시작할 봉(xf). 상장 때부터 다 있는 시세(whole)는 100봉이 쌓인 뒤부터, 앞이 잘린 시세는 200봉이 쌓인 뒤부터 그린다(첫 값의 몫이 2% 아래로 줄어드는 때).
   받은 봉보다 앞의 값을 알면 first=[앞 봉까지의 EMA100, 그것을 만든 봉 수]로 이어서 센다 */
function hundred(f,whole,first){let n=0;if(first?.[1]){let x=f.x0=first[0];n=first[1];f.c.forEach((c,j)=>f.X[j]=x+=2/101*(c-x))}f.xf=Math.max(0,(whole?99:200)-Math.floor(n));return f}
/* 앞의 일봉들(days)로 작은 봉의 first 를 만든다. per 는 하루의 봉 수. 24봉보다 촘촘하면 일봉으로는 거칠어서 쓰지 않는다 */
function before(days,per){let e=null;if(per>24)return null;for(const[,o,h,l,c]of days){const m=(o+h+l+c)/4;e=e==null?m:e+(1-(99/101)**per)*(m-e)}return[e,days.length*per]}

/* ---- 봉 하나 읽기 ---- */
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
const atr=(f,j=f.t.length-1,n=14)=>{const r=[];for(let i=Math.max(0,j-n);i<j;i++)r.push(f.h[i]-f.l[i]);return mean(r)||f.h[j]-f.l[j]||1e-9};
function walk(f,j=f.t.length-1,k=5){const o=[];for(let i=j;i>=0&&i>=j-400;i--){const s=side(f.S[i]);if(o.length&&o[0].d===s){o[0].n++;o[0].full||=f.S[i]===0||f.S[i]===4}else{if(o.length===k)break;o.unshift({d:s,n:1,full:f.S[i]===0||f.S[i]===4})}}return o}
/* 순환의 어디쯤: 꼬임 → 풀리는 중 → 막 쌓임 → 이어짐 → 쉬는 중 → 다시 꼬임 */
function stage(f){const j=f.t.length-1,s=f.S[j],d=side(s),w=walk(f),u=d>0?'위로':'아래로';
  if(!d){const p=w.at(-2),n=w.at(-1).n;return{k:0,t:n>=20?'오래 꼬여 누움':p?`${p.d>0?'위로':'아래로'} 가다 꼬임`:'꼬임'}}
  if(s===1||s===3)return{k:1,t:u+' 풀리는 중'};
  let n=0;while(j-n>=0&&f.S[j-n]===s)n++;if(n<=3)return{k:2,t:'막 '+u+' 쌓임'};
  const gap=i=>d*(f.E[0][i]-f.E[2][i]);return d*(f.c[j]-f.E[1][j])<0||gap(j)<gap(j-3)*.8?{k:4,t:u+' 쌓인 채 쉼'}:{k:3,t:u+' 이어짐'}}
const slope=(f,e,j=f.t.length-1,n=3)=>j<n?0:(f.E[e][j]-f.E[e][j-n])/n/atr(f,j);
const tilt=x=>{const a=Math.abs(x);return a<.03?'누움':(x>0?(a>.15?'가파르게 오름':'오름'):(a>.15?'가파르게 내림':'내림'))};
function streak(f,e){let j=f.t.length-1;const u=f.c[j]>=f.E[e][j];let n=0;while(j>=0&&f.c[j]>=f.E[e][j]===u){n++;j--}return u?n:-n}
function row(f){const j=f.t.length-1,c=f.c[j],n=f.real??f.t.length;if(f.t.length<MIN)return{f,few:n};const vb=f.v.slice(Math.max(0,j-20),j),vm=mean(vb);
  return{f,s:f.S[j],d:side(f.S[j]),w:walk(f),stage:stage(f),pos:place(f),now:events(f,j),last:events(f,j-1),short:f.t.length<WARM?n:0,E:EN.map((q,e)=>({q,v:f.E[e][j],gap:c/f.E[e][j]-1,tilt:tilt(slope(f,e)),run:streak(f,e)})),vol:vm&&j?f.v[j-1]/vm:null}}
/* 봉 위치: 그 봉의 종가가 네 선의 어디인지와, 그 봉에서 생긴 일.
   넘음·깨짐 = 앞 봉과 종가의 쪽이 바뀜. 받침·막힘 = 20·50선을 꼬리로만 건드리고 종가는 원래 쪽에 남음 */
function events(f,j){const o=[];if(j<1)return o;for(let e=0;e<4;e++){const E=f.E[e],u=f.c[j]>=E[j],p=f.c[j-1]>=E[j-1];if(u!==p){let n=0;for(let i=j-1;i>=0&&f.c[i]>=f.E[e][i]===p;i--)n++;o.push({e,k:u?'넘음':'깨짐',up:u,was:n})}else if(e>1){if(u&&f.l[j]<=E[j])o.push({e,k:'받침',up:true});else if(!u&&f.h[j]>=E[j])o.push({e,k:'막힘',up:false})}}return o}
function place(f,j=f.t.length-1){const c=f.c[j],L=EN.map((q,e)=>[q,f.E[e][j]]),a=L.filter(x=>x[1]>c).sort((x,y)=>x[1]-y[1]),b=L.filter(x=>x[1]<=c).sort((x,y)=>y[1]-x[1]);
  return!a.length?'네 선 모두 위':!b.length?'네 선 모두 아래':`${b[0][0]}선 위, ${a[0][0]}선 아래`}
/* 양옆 두 봉보다 낮은 저점, 높은 고점. 굳은 것만 */
function swings(f){const L=[],H=[],n=f.t.length;for(let i=n-4;i>=2&&(L.length<2||H.length<2)&&i>n-240;i--){const a=f.l.slice(i-2,i+3),b=f.h.slice(i-2,i+3);if(L.length<2&&f.l[i]===Math.min(...a)&&f.l[i-1]>f.l[i])L.unshift({i,v:f.l[i]});if(H.length<2&&f.h[i]===Math.max(...b)&&f.h[i-1]<f.h[i])H.unshift({i,v:f.h[i]})}return{L,H}}
const stateAt=(f,T)=>{let j=f.t.length-1;while(j>=0&&f.t[j]+f.sec>T)j--;return j<MIN?null:side(f.S[j])};

/* ---- 모두 합쳐 읽기 ---- */
const vote=r=>{const n=r.length;if(!n)return 0;const u=r.filter(x=>x>0).length/n,d=r.filter(x=>x<0).length/n;return u>=.6&&d<=.2?1:d>=.6&&u<=.2?-1:0};
function headline(B,M,S,knot){const D=B||M||S;if(!D)return'거의 모든 봉이 꼬이거나 갈려서 방향이 안 보여요';
  const u=D>0?'위':'아래',o=D>0?'아래':'위',push=D>0?'눌리고':'되오르고',b=B*D,m=M*D,s=S*D;
  if(b)return m>0?(s>0?`큰 봉부터 작은 봉까지 ${u}로 이어지고 있어요`:s?`${u}로 가던 중에 작은 봉부터 ${push} 있어요`:`${u}로 가다가 작은 봉이 쉬고 있어요`)
    :!m?(s>0?`${u}로 가다 꼬였고, 작은 봉이 다시 ${u}로 풀리고 있어요`:s?`${u}로 가던 흐름이 ${push} 있고, 중간 봉까지 꼬였어요`:`${u}로 가던 흐름이 꼬이고 있어요`)
    :(s>0?`큰 봉은 ${u}, 중간 봉은 ${o}로 갈렸고 작은 봉이 다시 ${u}로 움직여요`:`큰 봉은 아직 ${u}인데 중간 봉까지 ${o}로 돌아섰어요`);
  const g=knot?'큰 봉은 꼬여 있고':'큰 봉은 서로 갈려 있고';
  return m?(s>0?`${g}, 중간 봉과 작은 봉은 ${u}로 풀려 있어요`:`${g}, 중간 봉은 ${u}로 풀렸는데 작은 봉이 ${s?push:'쉬고'} 있어요`):`${g} 중간 봉도 방향이 없어요. 작은 봉만 ${u}로 움직여요`}
const names=a=>a.length>2?`${a[0].name}~${a.at(-1).name}`:a.map(f=>f.name).join('·');

function read(F,{back,backName,money,hasVol}){
  const rows=F.map(row),ok=rows.filter(r=>!r.few),get=k=>F.find(f=>f.key===k&&f.t.length>=MIN),H=get('h1'),Q=get('h4'),px=F[0].c.at(-1);
  if(!H||ok.length<4)return{rows,few:true};
  const sec=r=>r.f.sec,cls=(a,b)=>ok.filter(r=>sec(r)>=a&&sec(r)<=b),S=vote(cls(0,900).map(r=>r.d)),M=vote(cls(1800,7200).map(r=>r.d)),bg=cls(14400,1e9),B=vote(bg.map(r=>r.d)),D=B||M||S;
  const lines=[],pro=[],con=[],W=mean(H.h.slice(-169,-1).map((h,i)=>h-H.l.slice(-169,-1)[i]))||atr(H),pct=x=>(Math.abs(x)*100).toFixed(Math.abs(x)<.0995?2:1)+'%';
  /* 1. 번짐: 큰 흐름과 다른 색이 작은 봉부터 어디까지 올라왔나, 앞과 견주면 */
  const reach=f=>{let k=0;while(k<f.length&&f[k]!=null&&f[k]!==D)k++;return k};
  if(D){const G=ok.map(r=>r.f),a=reach(ok.map(r=>r.d)),T=back,p=G.map(f=>stateAt(f,T)),b=p[0]==null?null:reach(p),col=D>0?'위':'아래';
    const wh=k=>k===G.length?'모든 봉':k?`${G[k-1].name}까지`:'';
    lines.push(a?(a===1?`${G[0].name}봉만 ${col}로 풀려 있지 않아요.`:`${col}로 풀려 있지 않은 봉이 ${G[0].name}봉부터 ${a===G.length?'끝':G[a-1].name}까지예요.`)+(b==null||!backName?'':a>b?` ${backName}에는 ${b?wh(b)+'였으니':'없었으니'} 꼬임이나 반대색이 큰 봉 쪽으로 번졌어요.`:a<b?` ${backName}에는 ${wh(b)}였으니 물러났어요.`:` ${backName}에도 같은 자리였어요.`):`${names(G.slice(0,(()=>{let k=0;while(k<ok.length&&ok[k].d===D)k++;return k})()))}이 ${col}로 풀려 있어요.`+(b?` ${backName}에는 ${wh(b)} 풀려 있지 않았으니 넓어진 거예요.`:''));
    if(b!=null){if(a-b>=2)con.push(`${backName}보다 꼬임이나 반대색이 큰 봉 쪽으로 번졌어요(${G[a-1].name}까지)`);else if(b-a>=2)pro.push(`${backName}보다 꼬임이나 반대색이 물러났어요`)}}
  /* 2. 1시간봉과 4시간봉이 걸어온 길 */
  const say=f=>walk(f,f.t.length-1,4).map((x,i,a)=>`${x.d?(x.d>0?'위로 ':'아래로 '):'꼬임 '}${x.n}봉${i===a.length-1?'째':''}`).join(' → ');
  lines.push(`1시간봉은 ${say(H)}예요.`+(Q?` 4시간봉은 ${say(Q)}예요.`:''));
  /* 3. 풀린 뒤 정말 가고 있나 */
  const w=walk(H,H.t.length-1,2),L=w.at(-1),d=L.d,j=H.t.length-1,z=j-L.n+1;
  if(d&&w.length>1&&w[0].d===0&&w[0].n>=3&&L.n>=2&&L.n<=12){const mv=d*(H.c[j]-H.c[z])/W,vv=hasVol?mean(H.v.slice(z+1,j+(j>z+1?0:1)))/(mean(H.v.slice(Math.max(0,z-24),z))||1e9):null;
    const u=d>0?'위로':'아래로',vt=vv==null?'':` 거래량은 풀리기 전 하루의 ${vv.toFixed(1)}배예요.`;
    lines.push(mv<=0?`1시간봉이 ${u} 풀린 지 ${L.n}봉째인데 가격은 풀린 값보다 ${mv<0?(d>0?'아래예요':'위예요'):'그대로예요'}.${vt} 길은 열렸는데 안 가는 모습이에요.`
      :`1시간봉이 ${u} 풀린 지 ${L.n}봉째이고, 풀린 값에서 평소 한 시간 폭의 ${mv.toFixed(1)}배를 갔어요.${vt}`);
    if(d===D){if(mv<=0)con.push('1시간봉 길은 열렸는데 가격이 안 가고 있어요');else if(mv>1&&(vv==null||vv>1.1))pro.push('풀린 뒤 가격이 실제로 가고 있어요')}}
  /* 4. 지키는 것과 깨지는 것 */
  const sw=swings(H),up=D>0,keep=(up?sw.L:sw.H).at(-1);
  if(D&&keep){const bad=H.c.slice(keep.i+1).some(c=>D*(c-keep.v)<0),nm=up?'저점':'고점',g=px/keep.v-1;(bad?con:pro).push(bad?`마지막 1시간봉 ${nm}(${money(keep.v)})이 깨졌어요`:`마지막 1시간봉 ${nm}(${money(keep.v)})을 지키고 있어요. 지금 가격에서 ${pct(g)} 거리예요`)}
  if(D&&sw.L.length>1&&sw.H.length>1){const a=sw.L[1].v-sw.L[0].v,b=sw.H[1].v-sw.H[0].v;if(a*D>0&&b*D>0)pro.push(up?'1시간봉 고점과 저점이 함께 높아졌어요':'1시간봉 고점과 저점이 함께 낮아졌어요');else if(a*D<0&&b*D<0)con.push(up?'1시간봉 고점과 저점이 함께 낮아졌어요':'1시간봉 고점과 저점이 함께 높아졌어요')}
  if(D){const e=H.E[2][j],g=D*(px-e)/W;if(g>=.5)pro.push(`1시간봉 20선 ${up?'위':'아래'}에 넉넉히 있어요(${pct(px/e-1)})`);else if(g<0)con.push(`1시간봉 20선 ${up?'아래로 내려왔어요':'위로 올라왔어요'}(${pct(px/e-1)})`);
    if(Q){const q=Q.t.length-1,a=slope(Q,2,q)*D,b=slope(Q,2,q-6)*D;if(a>.03&&a>=b*.7)pro.push(`4시간봉 20선이 ${a>.15?'가파르게 ':''}${up?'오르고':'내리고'} 있어요`);else if(a<=.03)con.push(a<-.03?`4시간봉 20선이 ${up?'내리기':'오르기'} 시작했어요`:'4시간봉 20선이 누웠어요');else con.push(`4시간봉 20선이 ${up?'오르는':'내리는'} 힘이 앞보다 줄었어요`)}
    if(hasVol){const a=[],b=[];for(let i=Math.max(0,j-24);i<j;i++)(D*(H.c[i]-H.o[i])>0?a:b).push(H.v[i]);const x=mean(a)/(mean(b)||1e9);if(a.length>3&&b.length>3){if(x>1.25)pro.push(`${up?'오르는':'내리는'} 봉에 거래량이 더 실려요(${x.toFixed(1)}배)`);else if(x<.8)con.push(`${up?'내리는':'오르는'} 봉에 거래량이 더 실려요(${(1/x).toFixed(1)}배)`)}}}
  /* 5. 바로 위아래 선: 가까운 것끼리는 한 자리로 묶는다 */
  const lv=[];for(const r of ok)if(sec(r)>=900)for(const e of[2,3])lv.push([r.f.E[e].at(-1),`${r.f.name} EMA${EN[e]}`]);for(const f of[H,Q])if(f){const s=swings(f);for(const x of s.L)lv.push([x.v,`${f.name} 저점`]);for(const x of s.H)lv.push([x.v,`${f.name} 고점`])}
  const near=k=>{const o=[];for(const[v,n]of lv.filter(x=>k*(x[0]-px)>0).sort((a,b)=>k*(a[0]-b[0]))){const g=o.at(-1);if(g&&Math.abs(v-g.v)<W*.3)g.n.includes(n)||g.n.push(n);else if(o.length<3)o.push({v,n:[n]});else break}return o.map(x=>({...x,gap:x.v/px-1}))};
  return{rows,D,head:headline(B,M,S,bg.filter(r=>!r.d).length>=bg.length/2),lines,pro,con,up:near(1),dn:near(-1),px}}

return{EN,NAME,MIN,side,shape,frame,hundred,before,push,group,by,live,walk,stage,swings,events,place,tilt,slope,row,read,atr}})();
if(typeof module!=='undefined')module.exports=Flow;
