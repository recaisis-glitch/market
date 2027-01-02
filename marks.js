/* 계산 표시: 저점·고점, 응축 구간, 벽과 받침. 이미 받은 봉으로 브라우저 안에서만 센다. 사라, 팔라는 뜻은 없다.
   stockflow.html 과 squeeze.html 이 함께 쓴다. 이 파일이 없어도 차트는 그대로 돈다.
   꺾인 자리  끝 값에서 그때 하루 폭(ATR14)의 TURN 배 넘게 되돌아가면 그 끝을 고점이나 저점으로 정한다.
             HALF 배만 되돌아갔어도 HOLD 봉 동안 그 끝을 안 깨면 정한다. 그 전까지는 미확정이다. 고점과 저점은 늘 번갈아 나온다
   응축      네 선의 간격이 그 봉의 최근 year 개 가운데 좁은 쪽 3분의 1. 이틀까지 벗어난 것은 이어진 것으로 보되 날수에는 안 넣는다(stock/squeeze.py 와 같음)
   벽·받침    최근 LOOK 봉의 꺾인 자리 가운데 지금 값 바로 위와 바로 아래. 폭의 NEAR 배 안에 모인 자리는 하나로 묶고 몇 번인지 센다
   모든 셈은 그 봉까지의 값만 쓴다.
   첫눈에는 응축 바탕, 벽과 받침, 꺾인 점과 값이 보인다. 값은 마지막 고점·저점과 화면에서 가장 높은 고점·가장 낮은 저점을 꼭 적고 나머지는 크게 꺾인 것부터 자리가 날 때만 적는다. 나머지는 꺼 둔 채 '표시' 안에 있다(OFF) */
(function(){
'use strict';
const TURN=2,HALF=1.5,HOLD=5,LOOK=250,NEAR=.5,C='#8fc7ff',Z='#f3c64b',HI='#ff9aa8',LO='#7fe3bf',KEY='mk.set',OFF='lexsrm',NAMES=[['p','저점·고점'],['z','응축'],['w','벽·받침'],['k','선 꼬임'],['l','꺾임 잇는 선'],['e','화면 최고·최저']];
const off=()=>{try{return localStorage.getItem(KEY)??OFF}catch{return OFF}},on=k=>!off().includes(k);
const gapOf=(E,c,j)=>(Math.max(E[0][j],E[1][j],E[2][j],E[3][j])-Math.min(E[0][j],E[1][j],E[2][j],E[3][j]))/c[j]*100;
function atr(f){let a=f.h[0]-f.l[0];return f.c.map((c,i)=>i?a+=(Math.max(f.h[i],f.c[i-1])-Math.min(f.l[i],f.c[i-1])-a)/Math.min(i+1,14):a)}
/* {i 봉, v 값, k 1 고점 -1 저점, at 정해진 봉}. last 는 아직 안 정해진 끝 */
function turns(f,A){const P=[],n=f.c.length,V=k=>k>0?f.h:f.l;let k=0,i=0,lo=0,hi=0;for(let j=1;j<n;j++){
    if(!k){if(f.h[j]>f.h[hi])hi=j;if(f.l[j]<f.l[lo])lo=j;for(const[q,s]of[[hi,1],[lo,-1]])if(!k&&q<j&&s*(V(s)[q]-V(-s)[j])>TURN*A[q]){P.push({i:q,v:V(s)[q],k:s,at:j});k=-s;i=j}continue}
    const v=V(k),w=V(-k);if(k*(v[j]-v[i])>0){i=j;continue}
    let m=i+1;for(let q=m+1;q<=j;q++)if(k*(w[q]-w[m])<0)m=q;const back=k*(v[i]-w[m])/A[i];if(back>TURN||j-i>=HOLD&&back>=HALF){P.push({i,v:v[i],k,at:j});k=-k;i=m}}
  return{P,last:k?{i,v:V(k)[i],k}:null}}
function calc(f,o={}){const n=f.c.length,year=o.year||365,least=o.least||60,G=f.c.map((_,j)=>gapOf(f.E,f.c,j)),T=new Array(n).fill(false);
  for(let j=60;j<n;j++){const a=Math.max(60,j-year+1),m=j-a+1;if(m<least)continue;let u=0,e=0;for(let i=a;i<=j;i++)if(G[i]<G[j])u++;else if(G[i]===G[j])e++;T[j]=(u+(e+1)/2)/m<=1/3}
  const zones=[];for(let j=0;j<n;j++)if(T[j]){const q=zones.at(-1);if(q&&j-q.b<=3){q.b=j;q.n++}else zones.push({a:j,b:j,n:1})}
  const z=zones.at(-1),live=!!z&&n-1-z.b<=2,A=atr(f),{P,last}=turns(f,A),px=f.c[n-1],tol=NEAR*A[n-1],near=P.filter(p=>p.i>=n-LOOK);
  const side=k=>{const q=near.filter(p=>k*(p.v-px)>0).sort((a,b)=>k*(a.v-b.v));if(!q.length)return null;const g=q.filter(p=>k*(p.v-q[0].v)<=tol);return{v:q[0].v,n:g.length,b:Math.max(...g.map(p=>p.i)),d:q[0].v/px-1}};
  return{n,px,G,T,zones,live,P,last,up:side(1),dn:side(-1)}}
/* 봉이 늘거나 값이 바뀔 때만 다시 센다 */
function of(f,o){const n=f.c.length,k=[n,f.c[n-1],f.h[n-1],f.l[n-1]].join();if(f._mk?.k!==k)f._mk={k,v:calc(f,o)};return f._mk.v}
/* 캔들 뒤: 응축 구간의 바탕. 글씨는 지금 이어지는 구간에만 */
function back(o,M){if(!on('z'))return;const{g,j0,r,x,y0,y1,PW}=o,last=M.zones.at(-1);g.save();g.textBaseline='middle';g.textAlign='center';for(const q of M.zones){if(q.b<j0||q.a>r)continue;const a=Math.max(0,x(Math.max(q.a,j0))),b=Math.min(PW,x(Math.min(q.b,r)+1)),now=q===last&&M.live;g.fillStyle=Z;g.globalAlpha=now?.2:.09;g.fillRect(a,y0,b-a,y1-y0);if(!now)continue;
    g.globalAlpha=1;g.fillRect(a,y0,b-a,2);const s=`응축 ${q.n}${o.unit}째`,w=g.measureText(s).width,c=Math.min(PW-w/2-2,Math.max(w/2+2,(a+b)/2));g.fillText(s,c,y0+11);(o.box||=[]).push([c-w/2,y0+2,c+w/2,y0+20])}g.restore()}
const cut=(b,q)=>b.some(r=>q[0]<r[2]&&q[2]>r[0]&&q[1]<r[3]&&q[3]>r[1]);
/* 오른쪽 값 칸에 놓을 벽·받침 값. 지금 값 상자(at)를 피해 위아래로 비킨다. */
function tags(o,M){if(!on('w'))return[];return[[M.up,'벽',-1],[M.dn,'받침',1]].filter(([q])=>q).map(([q,n,k])=>{const y=o.Y(q.v);return{n,v:q.v,b:q.b,k,y,at:Math.abs(y-o.at)<18?o.at+k*18:y}}).filter(t=>t.y>=o.y0&&t.y<=o.y1)}
const gutter=o=>{const{g}=o;g.fillStyle=C;g.textAlign='right';for(const t of o.tags||[])g.fillText(o.f(t.v),o.W-4,t.at)};
/* 캔들 위. 점선과 글씨뿐이다 */
function front(o,M){const{g,j0,r,mid,Y,y0,y1,PW,f:num}=o,box=o.box||=[];g.save();g.textBaseline='middle';
  const halo=(s,x,y,c)=>{g.setLineDash([]);g.lineJoin='round';g.strokeStyle='rgba(6,8,13,.85)';g.lineWidth=3;g.strokeText(s,x,y);g.fillStyle=c;g.fillText(s,x,y)};
  for(const t of o.tags||[]){const a=Math.max(0,mid(Math.max(t.b,j0)));g.strokeStyle=C;g.lineWidth=1.2;g.setLineDash([2,4]);g.beginPath();g.moveTo(a,t.y);g.lineTo(PW,t.y);g.stroke();g.setLineDash([]);
    const s=t.n,w=g.measureText(s).width;g.textAlign='left';for(const e of[t.k,-t.k]){const q=[PW-w-4,t.y+e*9-8,PW,t.y+e*9+8];if(q[1]<y0-2||q[3]>y1+4||cut(box,q))continue;box.push(q);halo(s,q[0],t.y+e*9,C);break}}
  g.beginPath();g.rect(0,y0-2,PW,y1-y0+4);g.clip();
  if(on('p')){const all=[...M.P,...M.last?[{...M.last,wait:true}]:[]],see=[];for(const k of[1,-1]){const q=all.filter(p=>p.k===k),c=k>0?HI:LO;g.strokeStyle=c;g.lineWidth=1.3;if(on('l'))for(let i=1;i<q.length;i++){if(q[i].i<j0||q[i-1].i>r)continue;g.globalAlpha=q[i].wait?.35:.8;g.setLineDash([5,4]);g.beginPath();g.moveTo(mid(q[i-1].i),Y(q[i-1].v));g.lineTo(mid(q[i].i),Y(q[i].v));g.stroke()}g.setLineDash([]);
      const end=q.filter(p=>!p.wait).at(-1);for(const p of q){if(p.i<j0||p.i>r)continue;const x=mid(p.i),y=Y(p.v);g.globalAlpha=p===end||p.wait?1:.75;g.beginPath();g.arc(x,y,p===end?3:2.5,0,7);g.fillStyle=p.wait?'#0b0e14':c;g.fill();g.strokeStyle=p.wait?c:'#0b0e14';g.lineWidth=1;g.stroke();if(!o.ends?.includes(p.i))see.push({p,x,y,k,c,must:p===end||p.wait})}}
    /* 값: 마지막 고점과 저점(미확정 포함), 보이는 것 가운데 가장 높은 고점과 가장 낮은 저점은 꼭 적고, 나머지는 크게 꺾인 것부터 자리가 나면 적는다. 좁아서 못 적은 것은 점만 남는다 */
    g.globalAlpha=1;g.textAlign='center';all.sort((a,b)=>a.i-b.i);for(const e of see){const i=all.indexOf(e.p),d=[all[i-1],all[i+1]].filter(Boolean).map(q=>Math.abs(q.v-e.p.v));e.z=d.length?Math.min(...d):0}for(const k of[1,-1]){const a=see.filter(e=>e.k===k);if(a.length)a.reduce((p,q)=>k*(q.p.v-p.p.v)>0?q:p).must=true}see.sort((a,b)=>b.must-a.must||(a.must?b.p.i-a.p.i:b.z-a.z));
    for(const{p,x,y,k,c,must}of see){const s=num(p.v),w=g.measureText(s).width,in_=v=>Math.max(w/2+2,Math.min(PW-w/2-2,v)),up=[11,17,23].map(d=>[x,y-k*d]),at=must?[...up,[x-w/2-8,y],[x+w/2+8,y],[x-w/2-8,y-k*9],[x+w/2+8,y-k*9],...[12,18,25].map(d=>[x,y+k*d])]:up;
      for(const[vx,ty]of at){const cx=in_(vx),b=[cx-w/2,ty-7,cx+w/2,ty+7];if(ty<y0+4||ty>y1-4||ty===y&&b[0]<x+5&&b[2]>x-5||cut(box,b))continue;box.push(b);halo(s,cx,ty,c);break}}}
  g.restore()}
/* 화면에 보이는 봉 가운데 가장 높은 값과 낮은 값: 흰 글씨와 짧은 선 */
function ends(o){const{g,Y,h,l,j0,r,mid,PW,f,date,box=[],y0=0,y1=1e9}=o,bad=q=>q[0]<1||q[2]>PW-1||q[1]<y0-8||q[3]>y1+12||cut(box,q);let a=j0,b=j0;for(let j=j0;j<=r;j++){if(h[j]>h[a])a=j;if(l[j]<l[b])b=j}g.save();g.textBaseline='middle';g.fillStyle=g.strokeStyle='#fff';g.lineWidth=1;
  for(const[j,v,n,k]of[[a,h[a],'최고',-1],[b,l[b],'최저',1]]){const x=mid(j),s=`${n} ${f(v)}${date?' · '+date(j):''}`,w=g.measureText(s).width,v0=Y(v);let d=x<PW/2?1:-1,y=v0;const q=()=>d>0?[x+8,y-8,x+20+w,y+8]:[x-20-w,y-8,x-8,y+8];   // 이름표와 선을 피해 좌우, 위아래로 가까운 빈자리를 찾는다
    find:for(let n=0;n<14;n++)for(const e of n?[k,-k]:[k])for(const c of[1,-1]){d=(x<PW/2?1:-1)*c;y=v0+e*n*3;if(!bad(q()))break find;if(n===13&&e===-k&&c<0){d=x<PW/2?1:-1;y=v0}}
    g.beginPath();g.moveTo(x,v0);g.lineTo(x+d*14,y);g.stroke();g.lineJoin='round';g.strokeStyle='rgba(0,0,0,.8)';g.lineWidth=3;g.textAlign=d>0?'left':'right';g.strokeText(s,x+d*17,y);g.fillText(s,x+d*17,y);g.strokeStyle='#fff';g.lineWidth=1;box.push(q())}g.restore();return box}
const pct=x=>Math.abs(x)<5e-4?'바로 옆':(x<0?'−':'+')+Math.abs(x*100).toFixed(1)+'%';
const way=(M,k)=>{const q=M.P.filter(p=>p.k===k).slice(-2);if(q.length<2)return null;const d=q[1].v/q[0].v-1;return{q,s:Math.abs(d)<.005?'비슷함':d>0?'높아짐':'낮아짐'}};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
/* 차트 밑 한 줄. 차트에 글씨로 안 적은 것만 */
function line(M,unit,knot){const p=el('p','mkl'),z=M.zones.at(-1);for(const[c,a,b]of[['k','꼬임',knot&&on('k')&&`${knot}${unit}째`],['z','응축',M.live?!on('z')&&`${z.n}${unit}째`:'아님'],...[[1,'고점'],[-1,'저점']].map(([k,n])=>{const w=way(M,k)?.s;return[w==='높아짐'?'up':w==='낮아짐'?'dn':'',n,w]}),...on('w')?[['w','벽까지',M.up&&pct(M.up.d)],['w','받침까지',M.dn&&pct(M.dn.d)]]:[]])if(b){const s=el('span','',a+' ');s.append(el('b',c,b));p.append(s)}return p}
/* 접어 두는 자세한 값 */
function facts(M,o){const{unit,date,f:num}=o,z=M.zones.at(-1),R=[],was=M.zones.filter((q,i,a)=>!(M.live&&i===a.length-1)).slice(-2).reverse().map(q=>`${q.a===q.b?date(q.a):`${date(q.a)}~${date(q.b)}`} ${q.n}${unit}`);
  R.push(['응축',M.live?`지금 ${z.n}${unit}째`:'응축 아님',`네 선 간격 ${M.G[M.n-1].toFixed(1)}%`,[M.live&&`${date(z.a)}부터`,was.length&&'앞서 '+was.join(', ')].filter(Boolean).join(', ')]);
  for(const[k,n]of[[1,'고점'],[-1,'저점']]){const w=way(M,k);if(!w){R.push([n,'비교 못 함',`확정된 ${n}이 두 개가 안 됨`,'']);continue}R.push([n,w.s,`${num(w.q[0].v)} → ${num(w.q[1].v)}`,`${date(w.q[0].i)}, ${date(w.q[1].i)}`+(M.last?.k===k?` · 미확정 ${num(M.last.v)}(${date(M.last.i)})`:'')])}
  for(const[q,n,s]of[[M.up,'벽','위'],[M.dn,'받침','아래']])R.push([n,q?num(q.v):'없음',q?pct(q.d):`최근 ${LOOK}${unit} 안`,q?`이 근처에서 ${q.n}번 꺾임, 마지막 ${date(q.b)}`:`지금 값보다 ${s}에서 꺾인 자리가 없음`]);
  const t=el('dl','mkf');for(const[a,b,c,d]of R){const v=el('dd');v.append(el('b','',b),' ',el('span','',c));if(d)v.append(el('small','',d));t.append(el('dt',a==='응축'?'z':a==='고점'?'h':a==='저점'?'l':'w',a),v)}return t}
/* 켜고 끄는 단추. 고른 것은 두 화면이 함께 기억한다 */
const buttons=(redo,more=[])=>[...NAMES,...more].map(([k,n])=>{const b=el('button','mkb',n);b.type='button';b.setAttribute('aria-pressed',on(k));b.onclick=()=>{const s=off();try{localStorage.setItem(KEY,s.includes(k)?s.replace(k,''):s+k)}catch{}b.setAttribute('aria-pressed',on(k));redo()};return b});
const HOW=`분홍 점은 꺾인 고점, 초록 점은 꺾인 저점이에요. 평소 하루 폭(봉 폭)의 두 배 넘게 되돌아가거나, 1.5배 되돌아간 채 다섯 봉 동안 안 깨지면 확정으로 봐요. 빈 점은 미확정이라 값이 더 가면 옮겨져요. 값은 마지막 것과 화면에서 가장 높고 낮은 것부터 적고, 자리가 좁으면 점만 남아요. 하늘색 점선은 지금 값에서 가장 가까운 꺾인 자리로, 위가 벽이고 아래가 받침이에요. 모두 계산한 것이에요.`;
document.head.append(el('style','',`.mkl{display:flex;flex-wrap:wrap;gap:2px 14px;margin:0;padding:8px 14px 4px;font-size:15px;color:var(--dim,#95a1b7)}.mkl b{font-weight:600}.mkf{display:grid;grid-template-columns:auto 1fr;margin:0 0 8px;font-size:15px}.mkf dt{padding:6px 14px 6px 0;font-weight:600}.mkf dd{margin:0;padding:6px 0}.z{color:${Z}}.mkl .k{color:#d5dbe8}.mkl .up{color:#22c08a}.mkl .dn{color:#f2586e}.mkf .h{color:${HI}}.mkf .l{color:${LO}}.mkl .w,.mkf .w{color:${C}}.mkf span{margin-left:6px}.mkf small{display:block;font-size:13px;color:var(--dim,#95a1b7)}.mkb[aria-pressed=true]{background:#26334d!important;color:#fff!important;font-weight:600}.mkb[aria-pressed=false]{color:#7f8ba1}`.replace('}.z{','}.mkl .z,.mkf .z{')));
window.Marks={ends,knot:'#d5dbe8',calc,of,back,tags,gutter,front,line,facts,buttons,on,HOW};
})();
