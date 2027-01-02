/* 선 간격: 한 봉에서 EMA5·10·20·50 가운데 맨 위와 맨 아래의 차이를 종가로 나눈 값(%).
   부호 간격 = (EMA5·10·20 의 평균 - EMA50) / 종가(%). 짧은 선들이 50선 아래면 마이너스, 위면 플러스이고, 모일수록 0 으로 간다. 어느 쪽으로 갈지는 알려 주지 않는다.
   좁은 때 = 그 봉의 최근 365개 간격 가운데 좁은 쪽 3분의 1. 봉마다 평소 간격이 달라서 자기 기록과만 견준다. 뒤에 올 봉은 쓰지 않는다.
   btc.html, soxl.html, flow.html, stockflow.html 이 함께 쓴다. 이 파일이 없어도 차트는 그대로 돈다. */
(function(){
'use strict';
const EN=[5,10,20,50],YEAR=365,WARM=60,LEAST=60,INK='#f2f2f2',BAND='#4a3d10',UP='rgba(31,184,146,.62)',DN='rgba(240,86,109,.62)';
const of=(e,c)=>(Math.max(e[0],e[1],e[2],e[3])-Math.min(e[0],e[1],e[2],e[3]))/c*100,signed=(e,c)=>((e[0]+e[1]+e[2])/3-e[3])/c*100;
/* 종가 배열로 간격 배열과 부호 간격 배열, 봉마다의 네 선 값을 만든다 */
function make(c){const e=[c[0],c[0],c[0],c[0]],g=[],s=[];let was=[...e];c.forEach((x,i)=>{was=[...e];EN.forEach((n,k)=>e[k]+=2/(n+1)*(x-e[k]));g.push(of(e,x));s.push(signed(e,x))});return{g,s,was}}   // was = 맨 끝 봉 바로 앞의 네 선
const step=(was,c)=>EN.map((n,k)=>was[k]+2/(n+1)*(c-was[k])),next=(was,c)=>of(step(was,c),c),nextS=(was,c)=>signed(step(was,c),c);
/* j번째 봉이 좁은 때인가. v 를 주면 그 봉의 값으로 v 를 쓴다(아직 안 닫힌 봉) */
function tight(g,j,v=g[j]){const a=Math.max(WARM,j-YEAR+1),n=j-a+1;if(n<LEAST)return false;let lo=0,eq=1;for(let i=a;i<j;i++)if(g[i]<v)lo++;else if(g[i]===v)eq++;return(lo+(eq+1)/2)/n<=1/3}
/* 부호 간격의 봉우리와 골. 끝에서 보이는 폭(all)의 PART 만큼 되돌아가면 그 끝을 봉우리(k 1)나 골(k -1)로 정하고, 그보다 작은 흔들림은 넘긴다.
   from 은 볼 첫 봉이고, 화면 첫머리가 봉우리로 잘못 잡히지 않게 그 앞 봉(v 의 앞쪽)부터 센다. wait 는 아직 안 되돌아간 맨 끝의 것, p 는 양옆 끝과 견준 크기 */
const PART=.16,HI='#ff9aa8',LO='#7fe3bf';
function peaks(v,from=0,all=Math.max(0,...v.slice(from))-Math.min(0,...v.slice(from)),part=PART){const need=all*part,P=[],n=v.length;if(!(need>0))return P;let k=0,i=0,lo=0,hi=0;for(let j=1;j<n;j++){
    if(!k){if(v[j]>v[hi])hi=j;if(v[j]<v[lo])lo=j;if(v[hi]-v[j]>=need){P.push({i:hi,k:1});k=-1;i=j}else if(v[j]-v[lo]>=need){P.push({i:lo,k:-1});k=1;i=j}continue}
    if(k*(v[j]-v[i])>0)i=j;else if(k*(v[i]-v[j])>=need){P.push({i,k});k=-k;i=j}}
  if(k&&n-1-i>=2)P.push({i,k,wait:true});P.forEach((q,a)=>{q.v=v[q.i];const d=[P[a-1],P[a+1]].filter(Boolean).map(w=>Math.abs(v[w.i]-q.v));q.p=d.length?Math.min(...d):all});return P.filter(q=>q.i>=from&&q.i>0)}
/* 봉우리와 골에 점과 값을 적는다. 큰 것부터 자리를 잡고, 겹치면 작은 것은 점만 남긴다. o={g,P,x(i) 한가운데,Y,y0,y1,PW,max 값을 적을 수} */
function values(o){const{g,Y,x,y0,y1,PW}=o,box=[],P=[...o.P].sort((a,b)=>b.p-a.p).slice(0,o.max||99);g.save();g.setLineDash([]);g.textBaseline='middle';g.textAlign='center';g.lineJoin='round';for(const q of P){const c=q.k>0?HI:LO,X=x(q.i),y=Y(q.v),s=(q.v<0?'−':'+')+Math.abs(q.v).toFixed(Math.abs(q.v)<1?2:1),w=g.measureText(s).width,cx=Math.max(w/2+2,Math.min(PW-w/2-2,X)),cy=Math.max(y0+6,Math.min(y1-6,y-q.k*10)),b=[cx-w/2-2,cy-6,cx+w/2+2,cy+6];
    g.beginPath();g.arc(X,y,2.2,0,7);g.fillStyle=q.wait?'#0b0e14':c;g.fill();g.strokeStyle=q.wait?c:'#0b0e14';g.lineWidth=1;g.stroke();if(box.some(r=>b[0]<r[2]&&b[2]>r[0]&&b[1]<r[3]&&b[3]>r[1]))continue;box.push(b);g.strokeStyle='rgba(6,8,13,.85)';g.lineWidth=3;g.strokeText(s,cx,cy);g.fillStyle=c;g.fillText(s,cx,cy)}g.restore()}
/* 캔버스에 그리기. o={g,PW,W,y,h,j0,r,x(j)왼쪽 끝,u,sign(j)부호 간격,tight(j),now 간격,nowS 부호 간격, plain 이면 부호 간격만, values false 면 봉우리와 골의 값을 안 적음} : 이름표 한 줄(14px)과 그 아래 h 높이의 띠. 0 위는 초록, 아래는 빨강, 바탕의 노란 칸은 좁은 때 */
function draw(o){const{g,PW,W,h,j0,r,x,u}=o,y=o.y+15,v=[];for(let j=j0;j<=r;j++)v.push(o.sign(j));if(!v.length)return;let hi=Math.max(0,...v),lo=Math.min(0,...v);const all=(hi-lo)||1,mark=o.values!==false&&h>=50,pad=mark?all*13/(h-26):0;hi+=hi>0?pad:0;lo-=lo<0?pad:0;if(hi<all*.12)hi=all*.12;if(-lo<all*.12)lo=-all*.12;const Y=q=>y+(hi-q)/(hi-lo)*h,z=Y(0),ft=g.font;g.save();g.setLineDash([]);g.textBaseline='middle';
  g.save();g.beginPath();g.rect(0,y,PW,h+1);g.clip();g.fillStyle='#0c0c0e';g.fillRect(0,y,PW,h);g.fillStyle=BAND;if(!o.plain)for(let j=j0,s=-1;j<=r+1;j++){const k=j<=r&&o.tight(j);if(k&&s<0)s=j;else if(!k&&s>=0){g.fillRect(x(s),y,x(j)-x(s),h);s=-1}}
  const X=i=>x(j0+i)+u/2;for(const[c,t,b]of[[UP,y,z-y],[DN,z,y+h-z]]){g.save();g.beginPath();g.rect(0,t,PW,b);g.clip();g.fillStyle=c;g.beginPath();g.moveTo(X(0)-u/2,z);g.lineTo(X(0)-u/2,Y(v[0]));v.forEach((q,i)=>g.lineTo(X(i),Y(q)));g.lineTo(X(v.length-1)+u/2,Y(v[v.length-1]));g.lineTo(X(v.length-1)+u/2,z);g.fill();g.restore()}
  g.fillStyle='#c9c9cd';g.fillRect(0,Math.round(z),PW,1);g.restore();
  if(mark){const a=Math.max(0,j0-60),V=[];for(let j=a;j<j0;j++)V.push(o.sign(j));V.push(...v);values({g,P:peaks(V,j0-a,all),x:i=>x(a+i)+u/2,Y,y0:y,y1:y+h,PW})}
  const n=(q,d)=>(q<0?'−':'+')+Math.abs(q).toFixed(d)+'%',f=q=>n(q,Math.abs(q)<10?2:1);g.font=ft.replace('600 ','');g.textAlign='left';let w=8;const put=(t,c)=>{g.fillStyle=c;g.fillText(t,w,o.y+7);w+=g.measureText(t).width+10};put(`부호 간격 ${f(o.nowS)}`,o.nowS<0?'#f0566d':'#1fb892');if(!o.plain){put(`선 간격 ${o.now.toFixed(o.now<10?2:1)}%`,INK);g.fillStyle=BAND;g.fillRect(w,o.y+2,10,10);g.strokeStyle='#d8b23a';g.lineWidth=1;g.strokeRect(w+.5,o.y+2.5,9,9);w+=15;put('좁은 때','#9a9a9f')}
  g.textAlign='right';g.fillStyle='#8a8a90';const top=Math.max(...v),bot=Math.min(...v),d=all<10?2:1;if(z-y>=20)g.fillText(n(top,d),W-4,y+6);if(y+h-z>=20)g.fillText(n(bot,d),W-4,y+h-5);if(z-y<20||y+h-z<20)g.fillText('0%',W-4,Math.max(y+6,Math.min(y+h-5,z)));g.restore()}
window.LineGap={peaks,values,of,signed,make,next,nextS,tight,draw,WARM};
})();
