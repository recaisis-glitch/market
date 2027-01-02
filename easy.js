/* 주식을 모르는 사람도 읽는 말과 그림. 지난 값만 쓰고 앞날은 말하지 않는다. 첫 화면과 종목 차트가 함께 쓴다.
   say(종가들, 날짜들)  석 달 그림을 한두 문장으로. 로그 종가에 이어진 직선 1~3개를 맞춰 보고, 꺾였다고 볼 만큼(GAIN) 나아질 때만 토막을 늘린다.
                       토막마다 석 달 동안 움직인 폭의 FLAT 배 넘게 움직이면 오름이나 내림, 아니면 옆으로 본다 */
(function(){
'use strict';
const DAYS=63,YEAR=252,LEAST=8,FLAT=.3,GAIN=.35;
const abs=x=>{const v=Math.abs(x);return(v<10?v.toFixed(1):Math.round(v)+'').replace(/\.0$/,'')+'%'};
/* 1년 종가 가운데 지금 자리 y(0~100) 를 말로 */
const where=y=>y<=5?'1년 중 거의 가장 낮아요':y<35?'1년 중 낮은 쪽이에요':y<=65?'1년 중 가운데쯤이에요':y<95?'1년 중 높은 쪽이에요':'1년 중 거의 가장 높아요';
const than=(m,w='석 달 전')=>Math.abs(m)<1?`${w}과 비슷해요`:`${w}보다 ${abs(m)} ${m>0?'높아요':'낮아요'}`;
/* 꺾이는 곳 K 를 정했을 때 이어진 직선들의 맞춤. 마디 값은 최소제곱으로 푼다 */
function fit(y,K){const X=[0,...K,y.length-1],m=X.length,A=Array.from({length:m},()=>new Float64Array(m+1)),n=y.length;let s=0;for(let i=0;i<n;i++){while(s<m-2&&i>X[s+1])s++;const t=(i-X[s])/(X[s+1]-X[s]),a=1-t;A[s][s]+=a*a;A[s][s+1]+=a*t;A[s+1][s]+=a*t;A[s+1][s+1]+=t*t;A[s][m]+=a*y[i];A[s+1][m]+=t*y[i]}
  for(let i=0;i<m;i++)for(let j=i+1;j<m;j++){const q=A[j][i]/A[i][i];for(let k=i;k<=m;k++)A[j][k]-=q*A[i][k]}const v=new Array(m);for(let i=m-1;i>=0;i--){let q=A[i][m];for(let k=i+1;k<m;k++)q-=A[i][k]*v[k];v[i]=q/A[i][i]}
  let e=0;s=0;for(let i=0;i<n;i++){while(s<m-2&&i>X[s+1])s++;const t=(i-X[s])/(X[s+1]-X[s]);e+=(y[i]-v[s]*(1-t)-v[s+1]*t)**2}return{e,X,v}}
function parts(p){const y=p.map(Math.log),n=y.length,R=Math.max(...y)-Math.min(...y)||1e-9,tag=f=>f.v.slice(1).map((v,i)=>{const d=v-f.v[i];return Math.abs(d)<FLAT*R?0:Math.sign(d)});
  const best=k=>{let b=null;if(k===1)for(let i=LEAST;i<n-LEAST;i++){const f=fit(y,[i]);if(!b||f.e<b.e)b=f}else for(let i=LEAST;i<n-2*LEAST;i++)for(let j=i+LEAST;j<n-LEAST;j++){const f=fit(y,[i,j]);if(!b||f.e<b.e)b=f}return b};
  let f=fit(y,[]);if(n>=30)for(const k of[1,2]){const g=best(k),t=tag(g);if(g.e<f.e*(1-GAIN)&&t.every((x,i)=>!i||x!==t[i-1]))f=g}const t=tag(f);const a=y.reduce((p,v)=>p+v,0)/n;return{t,X:f.X,R,clean:1-f.e/y.reduce((p,v)=>p+(v-a)**2,1e-12)>.75}}
/* 달의 처음, 중순, 끝 */
const when=d=>{const t=new Date(d),q=t.getUTCDate();return`${t.getUTCMonth()+1}월 ${q<=10?'초':q<=20?'중순':'말'}`};
/* c 종가들, t 날짜들(초 또는 밀리초), y0 1년 가운데 자리(c 가 1년치면 여기서 잰다) */
function say(c,t,y0){const unit='석 달';const n=Math.min(DAYS+1,c.length);if(n<20)return null;const p=c.slice(-n),D=t.slice(-n).map(x=>x<1e11?x*1000:x),{t:g,X,R,clean}=parts(p),m=(p[n-1]/p[0]-1)*100,now={'1':'오르고 있어요','-1':'내리고 있어요','0':'옆으로 움직이고 있어요'},was={'1':'오르다가','-1':'내리다가','0':'옆으로 움직이다가'},and={'1':'올랐고','-1':'내렸고','0':'옆으로 움직였고'};
  const span=n<DAYS?`${n}일`:unit;let s;
  if(g.length===1)s=g[0]?clean?`${span} 동안 꾸준히 ${now[g[0]]}`:`${span} 동안 오르내리면서 조금씩 ${g[0]>0?'올랐어요':'내렸어요'}`:R<.06?`${span} 동안 거의 움직이지 않았어요`:`${span} 동안 오르내렸지만 크게 보면 옆으로 움직이고 있어요`;
  else if(g.length===2)s=`${span} 동안 ${was[g[0]]} ${when(D[X[1]])}부터 ${now[g[1]]}`;
  else s=`${span} 동안 ${was[g[0]]} ${when(D[X[1]])}부터 ${and[g[1]]}, ${when(D[X[2]])}부터 ${now[g[2]]}`;
  const l=(p[n-1]/p[n-6]-1),e=g.at(-1),o=[s+'.'];if(Math.abs(l)>.3*R&&Math.abs(l)>.02&&Math.sign(l)!==e)o.push(`다만 마지막 닷새는 ${abs(l*100)} ${l>0?'올랐어요':'내렸어요'}.`);
  /* 오래 이어진 오름이나 내림이 최근 한 달에는 절반 넘게 느려졌나 */
  if(e&&n-1-X.at(-2)>=35&&o.length<2){const q=fit(p.slice(-21).map(Math.log),[]).v,a=fit(p.slice(X.at(-2)).map(Math.log),[]).v,k=(q[1]-q[0])/20/((a[1]-a[0])/(n-1-X.at(-2)));if(k<.5)o.push(k>0?`최근 한 달은 ${e>0?'오르는':'내리는'} 폭이 줄었어요.`:`다만 최근 한 달은 조금 ${e>0?'내렸어요':'올랐어요'}.`)}
  const h=c.length>=190?c.slice(-YEAR):null,y=h?(h.at(-1)-Math.min(...h))/(Math.max(...h)-Math.min(...h)||1)*100:y0??null;o.push((y!=null?than(m,unit+' 전').replace('높아요','높고, ').replace('낮아요','낮고, ').replace('비슷해요','비슷하고, '):than(m,unit+' 전')+'.')+(y!=null?where(y)+'.':''));return{head:o[0],more:o.slice(1).join(' '),tags:g,at:X.slice(1,-1)}}
/* 석 달 선 그림: 점선은 석 달 전 값, 끝의 점은 지금 */
function line(cv,p,o={}){const W=cv.clientWidth,H=cv.clientHeight;if(!W)return;const K=Math.min(devicePixelRatio||1,3),g=cv.getContext('2d');cv.width=W*K;cv.height=H*K;g.scale(K,K);const lo=Math.min(...p),hi=Math.max(...p),b=o.bare?4:8,X=i=>2+i/(p.length-1)*(W-10),Y=v=>b+(hi-v)/(hi-lo||1)*(H-2*b),c=o.color||'#6ba5ff';
  if(!o.bare){g.strokeStyle='#4a566c';g.setLineDash([4,4]);g.beginPath();g.moveTo(0,Y(p[0]));g.lineTo(W,Y(p[0]));g.stroke();g.setLineDash([])}
  g.beginPath();p.forEach((v,i)=>i?g.lineTo(X(i),Y(v)):g.moveTo(X(0),Y(v)));g.strokeStyle=c;g.lineWidth=o.bare?1.8:2.4;g.lineJoin='round';g.stroke();g.lineTo(X(p.length-1),H);g.lineTo(X(0),H);g.closePath();g.globalAlpha=.1;g.fillStyle=c;g.fill();g.globalAlpha=1;
  g.beginPath();g.arc(X(p.length-1),Y(p.at(-1)),o.bare?2.6:4,0,7);g.fillStyle='#e9edf5';g.fill()}
window.Easy={say,parts,line,where,than,abs,DAYS};
})();
