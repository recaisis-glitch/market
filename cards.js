/* 작은 차트 카드. 첫 화면(home.html)과 지수·환율·ETF(assets.html)가 함께 쓴다.
   c=[마지막을 10000 으로 놓은 종가들, 첫 봉의 네 선 값과 EMA100 값]. 선과 간격은 여기서 이어 계산한다(stock/board.py 의 small)
   EMA100 은 그리기만 한다. 간격에는 넣지 않고, 값이 없는 옛 자료면 그 선만 빠진다 */
(function(){
'use strict';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},LC=['#9aa8ee','#f3c64b','#e552b6','#8f6fd0'],C100='#ff7f2a',UP='#22c08a',DN='#f2586e';
const sg=x=>(x<0?'−':'+')+Math.abs(x).toFixed(1)+'%',num=v=>v.toLocaleString('en-US',{maximumFractionDigits:v>=10000?0:v>=100?1:v>=10?2:4}),J=u=>fetch(u+'?'+Math.floor(Date.now()/600000)).then(r=>r.ok?r.json():Promise.reject(r.status));
/* 5일선과 50일선의 간격이 5거래일 전보다 어떻게 됐나. 좁은 때면 노랑 */
const state=r=>{const d=r.f-r.f5,up=r.f>0;return Math.abs(d)<.05?[up?'위에서 제자리':'아래에서 제자리',r.k?'T':'']:up===d>0?[up?'위로 벌어짐':'아래로 벌어짐',up?'L':'S']:[up?'위에서 모임':'아래에서 모임',r.k?'T':'']};
function calc([p,s]){const E=[5,10,20,50].map((q,k)=>{let e=s[k];return p.map((c,i)=>i?e+=(c-e)*2/(q+1):e)});let e1=s[4];const X=e1==null?null:p.map((c,i)=>i?e1+=(c-e1)*2/101:e1);return{p,E,X,F:p.map((c,i)=>E[0][i]/E[3][i]-1)}}
/* 간격 띠. 0 위는 초록, 아래는 빨강 */
function band(x,F,W,y,h){const a=Math.max(0,...F),b=Math.min(0,...F),z=y+a/(a-b||1)*h,w=W/F.length;F.forEach((v,i)=>{const q=Math.abs(v)/(a-b||1)*h;x.fillStyle=v>=0?UP:DN;x.fillRect(i*w+.3,v>=0?z-q:z,Math.max(.6,w-.6),q)});x.fillStyle='#4a566c';x.fillRect(0,z-.5,W,1)}
function fit(cv){const W=cv.clientWidth,H=cv.clientHeight;if(!W)return null;const K=Math.min(devicePixelRatio||1,3),x=cv.getContext('2d');cv.width=W*K;cv.height=H*K;x.scale(K,K);return[x,W,H]}
/* 100선까지 보이게 위아래를 넓히되, 멀면 30%까지만 */
function wider(a,X){const lo=Math.min(...a),hi=Math.max(...a),d=(hi-lo)*.3;return X?[Math.min(lo,Math.max(lo-d,Math.min(...X))),Math.max(hi,Math.min(hi+d,Math.max(...X)))]:[lo,hi]}
/* 캔들 자료를 못 받았을 때의 차트: 위는 종가와 네 선, 아래는 5선과 50선의 간격. tight 는 오른쪽 끝에서 모여 있던 날수 */
function chart(cv,c,tight=0){const f=fit(cv);if(!f)return;const[x,W,H]=f,{p,E,X:E1,F}=calc(c),h=H-40,all=[...p,...E.flat()],[lo,hi]=wider(all,E1),w=W/p.length,X=i=>(i+.5)*w,Y=v=>2+(hi-v)/(hi-lo||1)*(h-4);
  const line=(a,c,t)=>{x.strokeStyle=c;x.lineWidth=t;x.beginPath();a.forEach((v,i)=>i?x.lineTo(X(i),Y(v)):x.moveTo(X(0),Y(v)));x.stroke()};if(tight){const n=Math.min(tight,p.length);x.fillStyle='rgba(243,198,75,.15)';x.fillRect(W-n*w,0,n*w,h)}x.lineJoin='round';if(E1){x.save();x.beginPath();x.rect(0,0,W,h);x.clip();line(E1,C100,1.6);x.restore()}line(p,'#7d879a',1);for(const k of[3,2,1,0])line(E[k],LC[k],1.6);
  band(x,F,W,h+8,26);}
/* 첫 화면의 차트: 캔들과 다섯 선, 고점·저점, 응축 바탕. 그 아래 막대는 5선과 50선의 간격(EMA5/EMA50 - 1, %)이고 흐린 막대는 앞 봉보다 줄어든 날이다. 봉우리와 골의 값은 line-gap.js 가 적는다
   o: px 지금 값, bars 보일 봉 수, gap 간격 칸 높이, axis 오른쪽 값 칸 너비(0 이면 없음), dates 날짜를 적을지, size 글자 크기, keep 고점과 저점을 몇 개씩, max 간격 값을 몇 개까지, won 원 단위 */
const gapOf=c=>{const E=calc(c).E;return E[0].map((v,i)=>(v/E[3][i]-1)*100)};
function flow(cv,c,o){const f=fit(cv);if(!f)return;const[g,W,H]=f,[p,,[d,u,l],Z,P,live,T]=c,n=p.length,a=Math.max(0,n-(o.bars||n)),AX=o.axis||0,PW=W-(AX||4),bt=o.dates&&T?18:0,h=H-o.gap-bt,w=PW/(n-a),q=calc(c),O=p.map((v,i)=>v+d[i]),hi=p.map((v,i)=>Math.max(v,O[i])+u[i]),lo=p.map((v,i)=>Math.min(v,O[i])-l[i]),k=o.px/1e4,M=window.Marks,val=v=>o.won?num(Math.round(v*k)):num(v*k);
  let[bot,top]=wider([...hi.slice(a),...lo.slice(a),...q.E.flatMap(e=>e.slice(a))],q.X?.slice(a));const m=(top-bot)*.1||1;top+=m;bot-=m;const Y=v=>(top-v)/(top-bot)*h,x=i=>(i-a)*w,mid=i=>x(i)+w/2,FT='-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif',z=o.size||12;g.textBaseline='middle';
  if(AX){g.font=`12px ${FT}`;for(let i=0;i<4;i++){const v=bot+(top-bot)*(i+.5)/4;g.fillStyle='#1a2130';g.fillRect(0,Y(v),PW,1);g.fillStyle='#95a1b7';g.fillText(val(v),PW+6,Y(v))}}g.font=`600 ${z}px ${FT}`;
  const at=P.map(([i,s,wait,v])=>({i,k:s,wait,v:v!=null?v/k:(s>0?hi:lo)[i]})).sort((a,b)=>a.i-b.i),pt=[1,-1].flatMap(s=>at.filter(t=>t.k===s).slice(-(o.keep||3))),D={P:pt.filter(t=>!t.wait),last:pt.find(t=>t.wait)||null,zones:Z.map(([a,b,n])=>({a,b,n})),live:!!live},t={g,j0:a,r:n-1,x,mid,Y,y0:0,y1:h,PW,W,unit:'일',f:val,box:[],tags:[]};
  if(M)M.back(t,D);for(let i=a;i<n;i++){const y=Y(Math.max(O[i],p[i]));g.fillStyle=p[i]>=O[i]?'#4fa377':'#e14f5c';g.fillRect(mid(i)-.5,Y(hi[i]),1,Math.max(1,Y(lo[i])-Y(hi[i])));g.fillRect(mid(i)-w*.36,y,w*.72,Math.max(1,Y(Math.min(O[i],p[i]))-y))}
  g.save();g.beginPath();g.rect(0,0,PW,h);g.clip();g.lineJoin='round';for(const e of[4,3,2,1,0]){const v=e>3?q.X:q.E[e];if(!v)continue;g.strokeStyle=e>3?C100:LC[e];g.lineWidth=e===3?1.8:1.3;g.beginPath();for(let i=a;i<n;i++)g.lineTo(mid(i),Y(v[i]));g.stroke()}g.restore();if(M)M.front(t,D);
  const G=q.E[0].map((v,i)=>(v/q.E[3][i]-1)*100),S=G.slice(a),y0=h+6,y1=h+o.gap,g1=Math.max(0,...S),g0=Math.min(0,...S),all=g1-g0||1,room=y1-y0-(g1>0?12:0)-(g0<0?12:0),top0=y0+(g1>0?12:0),V=v=>top0+(g1-v)/all*room;
  g.fillStyle='#212a3b';g.fillRect(0,h+2,PW,1);for(let i=a;i<n;i++){const v=G[i],y=Math.min(V(0),V(v));g.fillStyle=v>=0?UP:DN;g.globalAlpha=i&&Math.abs(v)<Math.abs(G[i-1])?.42:1;g.fillRect(mid(i)-w*.38,y,w*.76,Math.max(.6,Math.abs(V(v)-V(0))))}g.globalAlpha=1;g.fillStyle='#4a566c';g.fillRect(0,V(0)-.5,PW,1);
  g.font=`12px ${FT}`;const L=window.LineGap;if(L?.peaks&&(!M||M.on('p')))L.values({g,P:L.peaks(G,a),x:mid,Y:V,y0,y1,PW,max:o.max});
  if(AX){g.fillStyle='#95a1b7';g.textAlign='left';g.fillText('간격',PW+6,y0+9);g.fillStyle=G[n-1]<0?DN:UP;g.fillText(sg(G[n-1]),PW+6,y0+25)}
  if(bt){const D=[];let s=0;T.forEach(v=>D.push(s+=v));g.fillStyle='#95a1b7';g.textAlign='center';for(const r of[.12,.5,.88]){const i=a+Math.round((n-a-1)*r),e=new Date(D[i]*864e5);g.fillText(`${e.getUTCMonth()+1}/${e.getUTCDate()}`,mid(i),H-8)}}}
/* 지수·환율·ETF 카드. 누르면 그 차트로 간다. 캔들 자료(stock/cards_build.js)는 화면에 보일 때 받고, 못 받으면 종가 선으로 그린다 */
const got=new Map,see=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){see.unobserve(e.target);e.target.load()}},{rootMargin:'400px'});
function asset(r,code){const l=el('li'),a=el('a','card'),[t,c]=state(r),cv=el('canvas'),b=el('b','',r.n);if(code)b.append(el('small','cd',code));a.href=r.go.endsWith('.html')?r.go:'stockflow.html#'+encodeURIComponent(r.go)+'~old~d';
  const d=el('small');d.append(el('span',r.d1<0?'S':r.d1>0?'L':'',sg(r.d1)),` 하루 · ${sg(r.d5)} 5일`);cv.setAttribute('role','img');cv.setAttribute('aria-label',`${r.n} 일봉 캔들과 평균선, 고점과 저점, 5일선과 50일선의 간격 ${sg(r.f)}`);a.append(b,el('span','w '+c,t),cv,el('small','px',num(r.px)),d);l.append(a);const o={px:r.px,bars:60,gap:54,axis:58,dates:true,keep:3,max:5};cv.draw=()=>{const v=got.get(r.t);if(v)flow(cv,v,o);else if(v===null)chart(cv,r.c,r.k)};cv.load=()=>got.has(r.t)?cv.draw():J(`stock/board/c/${encodeURIComponent(r.t)}.json`).catch(()=>null).then(v=>{got.set(r.t,v?.[2]?v:null);cv.draw()});see.observe(cv);return l}
const key=el('details','key');key.innerHTML='<summary>그림 읽는 법</summary>'+[5,10,20,50,100].map((n,i)=>`<span><i style="background:${LC[i]||C100}"></i>${n}일선</span>`).join('')+'<span><i class="bx" style="background:#ff9aa8"></i>고점</span><span><i class="bx" style="background:#7fe3bf"></i>저점</span><span><i class="bx" style="background:var(--tt)"></i>노란 바탕은 응축</span><span><i class="bx" style="background:var(--up)"></i>아래 막대는 간격, 5일선이 50일선 위</span><span><i class="bx" style="background:var(--dn)"></i>아래</span><span>흐린 막대는 간격이 줄어든 날</span>';
const redraw=r=>{for(const l of r.querySelectorAll('li,canvas'))l.draw?.()};
window.Cards={flow,gapOf,LC:[...LC,C100],el,sg,num,J,state,chart,asset,key:()=>key.cloneNode(true),redraw,watch:r=>new ResizeObserver(()=>redraw(r)).observe(r)};
})();
