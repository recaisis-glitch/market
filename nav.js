/* 모든 화면 맨 위의 메뉴. 메뉴를 바꾸려면 여기만 고친다. 화면마다 body 가 열린 바로 뒤에서 이 파일을 부른다.
   큰 칸 넷: 홈(첫 화면), 종목, 실시간 차트, 지수·환율·ETF. 둘째 줄은 그 칸 안의 화면들이다. 같이 보기(pair.html) 안에 들어간 차트에는 그리지 않는다. */
(function(){
'use strict';
const me=document.currentScript;try{for(const k of Object.keys(localStorage))if(k.startsWith('claude.signal'))localStorage.removeItem(k)}catch{}      // 전에 저장된 판단을 지운다
if(/[?&]pair\b/.test(location.search)){me.remove();return}
const M=[['홈','./'],
  ['종목','stockflow.html',[['종목 차트','stockflow.html'],['응축 종목','squeeze.html']]],
  ['실시간 차트','btc.html',[['비트코인','btc.html'],['SOXL','soxl.html'],['같이 보기','pair.html'],['비트코인 흐름','flow.html']]],
  ['지수·환율·ETF','assets.html',[['지수·환율·ETF','assets.html'],['미국 시장','market.html']]]];
const at=location.pathname.split('/').pop().replace('index.html','')||'./',has=m=>m[1]===at||(m[2]||[]).some(s=>s[1]===at);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;return e},link=([n,h],on,c)=>{const a=el('a',c,n);a.href=h;if(on)a.setAttribute('aria-current','page');return a};
const css=el('style');css.textContent=`#me-nav{flex:none;background:#0b0e14;color:#e9edf5;border-bottom:1px solid #212a3b;font:15px/1.4 -apple-system,"Apple SD Gothic Neo","Pretendard","Noto Sans KR",sans-serif;word-break:keep-all}#me-nav>div{display:flex;align-items:center;gap:clamp(14px,4.4vw,28px);max-width:1160px;margin:auto;padding:0 16px;white-space:nowrap;overflow-x:auto;scrollbar-width:none}#me-nav>div::-webkit-scrollbar{display:none}#me-nav a{color:#95a1b7;text-decoration:none;line-height:48px;border-bottom:2px solid transparent;margin:0}#me-nav .lg{display:flex;align-items:center;gap:8px;color:#e9edf5;font-weight:750;font-size:16px;margin-right:auto}#me-nav svg{display:block;width:24px;height:24px}#me-nav [aria-current]{color:#e9edf5;font-weight:650;border-color:#6ba5ff}#me-nav .n2{border-top:1px solid #171e2b}#me-nav .n2 a{line-height:40px;font-size:14px;border:0}#me-nav a:focus-visible{outline:2px solid #e9edf5;outline-offset:-2px}@media(max-width:479px){#me-nav .lg span{display:none}}`;
/* 표식: 네 선이 한곳으로 모였다가 벌어지는 모습 */
const mark='<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path stroke="#95a1b7" d="M2 4C8 6 9 11 13 12"/><path stroke="#95a1b7" d="M2 20C8 18 9 13 13 12"/><path stroke="#6ba5ff" d="M2 12h11c4 0 5-4 9-8"/></svg>';
const nav=el('nav'),top=el('div'),lg=link(['','./'],false,'lg');lg.innerHTML=mark+'<span>마켓엔진</span>';lg.setAttribute('aria-label','마켓엔진 첫 화면');nav.id='me-nav';nav.setAttribute('aria-label','메뉴');top.append(lg,...M.map(m=>link(m,has(m))));nav.append(top);
if(!document.querySelector('link[rel=icon]')){const i=el('link');i.rel='icon';i.href='data:image/svg+xml,'+encodeURIComponent(mark.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"'));document.head.append(i)}
const sub=M.find(has)?.[2];if(sub){const s=el('div','n2');s.append(...sub.map(x=>link(x,x[1]===at)));nav.append(s)}
document.head.append(css);me.replaceWith(nav);
})();
