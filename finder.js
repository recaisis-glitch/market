/* 이름 찾기. 종목 차트(stock/flow.html), 응축 종목(squeeze.html), 첫 화면(home.html), 지수·환율·ETF(assets.html)가 함께 써서 어디서 찾아도 같은 종목이 같은 순서로 나온다.
   목록은 stock/find.json(stock/find.py 가 만든다)에 하이퍼리퀴드의 24시간 선물과 코인을 더한 것이다. 선물 목록은 브라우저가 바로 받고, 못 받으면 그것만 빠진다
   한 줄은 {id, code, names[], live, old}. live 는 하이퍼리퀴드 이름, old 는 저장된 일봉(앞 글자 @ 코인, ~ 지수·환율·원자재, + 일봉만 있는 나머지 상장 종목, 없으면 큰 종목) */
(function(){
'use strict';
const API='https://api.hyperliquid.xyz/info',MAX=30;
const XN={SMSN:['삼성전자'],SKHX:['SK하이닉스','에스케이하이닉스'],SKHY:['SK하이닉스 미국 상장'],HYUNDAI:['현대차','현대자동차'],KR200:['코스피200'],SP500:['S&P500'],XYZ100:['나스닥100'],JP225:['닛케이225'],NIFTY:['인도 니프티50'],GOLD:['금'],SILVER:['은'],COPPER:['구리'],PLATINUM:['백금'],PALLADIUM:['팔라듐'],CL:['서부텍사스유','원유 WTI'],BRENTOIL:['브렌트유'],NATGAS:['천연가스'],EUR:['유로/달러'],GBP:['파운드/달러'],JPY:['엔/달러'],EWY:['한국 ETF'],EWJ:['일본 ETF'],EWT:['대만 ETF'],EWZ:['브라질 ETF'],KORU:['한국 3배 ETF'],SOXS:['반도체 하락 3배','속스'],SOXL:['반도체 상승 3배','속슬'],TQQQ:['나스닥100 상승 3배'],SMH:['반도체 ETF'],SOFTBANK:['소프트뱅크'],KIOXIA:['키옥시아'],TENCENT:['텐센트'],ADVANTEST:['어드반테스트'],OPENAI:['오픈AI','오픈에이아이'],STRIPE:['스트라이프'],KRAKEN:['크라켄'],
  BTC:['비트코인'],ETH:['이더리움'],SOL:['솔라나'],XRP:['리플'],DOGE:['도지코인'],ADA:['에이다'],BNB:['비앤비'],HYPE:['하이퍼리퀴드'],LINK:['체인링크'],AVAX:['아발란체'],SUI:['수이'],TRX:['트론'],LTC:['라이트코인'],BCH:['비트코인캐시'],DOT:['폴카닷'],NEAR:['니어'],XLM:['스텔라루멘']};
const TWIN={SMSN:'005930.KS',SKHX:'000660.KS',HYUNDAI:'005380.KS'};      // 이름이 다른 같은 회사
const sleep=t=>new Promise(r=>setTimeout(r,t)),lim=t=>AbortSignal.timeout?.(t),ten=()=>Math.floor(Date.now()/600000);let L=[],busy=null;
async function hl(body,wait){for(let n=0;;n++){try{const r=await fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal:lim(12000)});if(r.ok)return await r.json();if(r.status!==429||n>2)throw Error(r.status);wait?.();await sleep(6000)}catch(e){if(n>2||/^\d+$/.test(e.message))throw e;await sleep(700*(n+1))}}}
const J=u=>fetch(u+'?'+ten()).then(r=>r.ok?r.json():Promise.reject(r.status));
/* 찾기 목록을 못 받으면 큰 종목만이라도 쓴다 */
const names=()=>J('stock/find.json').catch(()=>J('stock/index.json').then(j=>({at:j.at,core:j.list.map(x=>x.filter(n=>n!=='ETF')),wide:[],coin:[],world:[]})));
async function load(wait){
  const[ix,xyz,main]=await Promise.allSettled([names(),hl({type:'metaAndAssetCtxs',dex:'xyz'},wait),hl({type:'metaAndAssetCtxs'},wait)]),j=ix.status==='fulfilled'?ix.value:{at:0,core:[],wide:[],coin:[],world:[]},top=[];
  const kr=t=>/\.K[SQ]$/.test(t)||t==='^KS11'||t==='^KQ11',row=far=>x=>[x[0],{id:x[0],code:x[0].replace(/\.K[SQ]$/,'').replace('^',''),names:x.slice(1),old:(far?'+':'')+x[0],kr:kr(x[0]),far}],M=new Map([...j.core.map(row(false)),...j.wide.map(row(true))]);
  for(const[r,coin]of[[xyz,0],[main,1]])if(r.status==='fulfilled'){const[m,c]=r.value;m.universe.map((u,i)=>[u,+c[i].dayNtlVlm]).filter(([u])=>!u.isDelisted).sort((a,b)=>b[1]-a[1]).forEach(([u,vol])=>{const t=u.name.replace('xyz:',''),tw=coin?null:M.get(TWIN[t]||t);
    if(coin&&vol<1e5)return;if(tw){tw.live=u.name;tw.vol=vol;if(TWIN[t])tw.usd=1;else for(const n of [...XN[t]||[]].reverse())if(!tw.names.includes(n))tw.names.unshift(n);M.delete(tw.id);top.push(tw)}else top.push({id:(coin?'C:':'X:')+t,code:t,names:XN[t]||[t],live:u.name,vol,coin,usd:/^(KR200|JP225|NIFTY|SOFTBANK|KIOXIA|TENCENT|ADVANTEST|IBIDEN|RELIANCE)$/.test(t)?1:0})})}
  /* 코인은 저장된 일봉으로도 연다. 실시간 목록에 없으면 저장된 것만 있다 */
  const less=[];for(const[t,n]of j.coin){const x=top.find(x=>x.id==='C:'+t);if(x){x.old='@'+t;if(!x.names.includes(n))x.names.push(n)}else less.push({id:'C:'+t,code:t,names:[n],old:'@'+t,coin:1})}
  const a=[...M.values()];L=[...top,...a.filter(x=>!x.far),...less,...j.world.map(([t,n,g])=>({id:'~'+t,code:t,names:[n,g],old:'~'+t,world:g})),...a.filter(x=>x.far)];
  for(const x of L){x.k=x.names.map(norm);x.c=x.k.map(cho);x.t=norm(x.code)}if(!L.length)throw Error('목록 없음');return{L,at:j.at}}
const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',cho=s=>[...s].map(c=>{const k=c.charCodeAt(0)-44032;return k>=0&&k<11172?CHO[k/588|0]:c}).join(''),norm=s=>s.toLowerCase().replace(/[\s.,&'’()·/-]/g,'');
/* 맞는 것 모두. 코드나 이름이 똑같은 것, 이름 앞이 맞는 것, 코드 앞이 맞는 것, 초성, 이름 가운데가 맞는 것 차례 */
function find(s){const n=norm(s);if(!n)return[];const only=/^[ㄱ-ㅎ]+$/.test(n);
  return L.map((x,i)=>[x.t===n?0:x.k.includes(n)?1:x.k.some(k=>k.startsWith(n))?2:x.t.startsWith(n)?3:only&&x.c.some(k=>k.startsWith(n))?4:x.k.some(k=>k.includes(n))?5:only&&x.c.some(k=>k.includes(n))?6:9,i,x]).filter(a=>a[0]<9).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(a=>a[2])}
const where=x=>x.world?x.world:x.coin?'코인':x.kr?'한국':x.old?'미국':'해외·원자재',href=x=>x.id==='C:BTC'?'btc.html':'stockflow.html#'+encodeURIComponent(x.id);
/* 종목 차트가 아닌 화면에서 쓰는 줄: 누르면 종목 차트가 열린다 */
function link(x,note){const l=document.createElement('li'),a=document.createElement('a'),b=document.createElement('b'),s=document.createElement('span');a.className='fl';a.href=href(x);b.textContent=x.names[0]||x.code;s.textContent=`${where(x)} ${x.code}${note?' · '+note:''} ›`;a.append(b,s);l.append(a);return l}
const more=n=>n>MAX?`맞는 종목이 ${n.toLocaleString()}개라 ${MAX}개만 보여 드려요. 이름을 더 적으면 좁혀져요.`:'';
document.head.append(Object.assign(document.createElement('style'),{textContent:'.fl{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:44px;padding:6px 0;border-top:1px solid #212a3b;color:inherit;text-decoration:none}.fl span{font-size:14px;color:#95a1b7;text-align:right}'}));
window.Finder={MAX,hl,find,norm,where,href,link,more,load:w=>busy??=load(w).catch(e=>{busy=null;throw e}),ready:()=>L.length>0};
})();
