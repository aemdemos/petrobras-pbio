import { chromium } from '@playwright/test';
const UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const b=await chromium.launch();
async function meas(url,isLocal,vw){
  const ctx=await b.newContext({viewport:{width:vw,height:1000},userAgent:UA});
  const p=await ctx.newPage();
  await p.goto(url,{waitUntil:'networkidle',timeout:30000}); await p.waitForTimeout(700);
  const r=await p.evaluate((isLocal)=>{
    const box=(el)=>{if(!el)return null;const r=el.getBoundingClientRect();return{l:Math.round(r.left),r:Math.round(r.right),w:Math.round(r.width)};};
    let sb;
    if(isLocal){ sb=box(document.querySelector('.aih-sidebar')); }
    else{ const m=[...document.querySelectorAll('[role="menubar"],[class*="menu"]')].map(m=>({m,r:m.getBoundingClientRect()})).filter(x=>x.r.top>150&&x.r.height>200).sort((a,b)=>b.r.height-a.r.height)[0]; sb=m?box(m.m):null; }
    const para=[...document.querySelectorAll('p')].find(p=>/economia mista/.test(p.textContent)); 
    return {sb,ct:box(para)};
  },isLocal);
  await ctx.close(); return r;
}
for(const vw of [1440,1728]){
  const s=await meas('https://pbio.com.br/web/pbio/acesso-a-informacao/acoes-e-programas',false,vw);
  const l=await meas('http://localhost:3000/acesso-a-informacao/acoes-e-programas',true,vw);
  console.log(`@${vw}  SRC sb=${JSON.stringify(s.sb)} content=${JSON.stringify(s.ct)}`);
  console.log(`      LOC sb=${JSON.stringify(l.sb)} content=${JSON.stringify(l.ct)}`);
}
await b.close();
