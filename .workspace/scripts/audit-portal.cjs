const {chromium,expect}=require('@playwright/test');
const fs=require('node:fs');
const path=require('node:path');
const zlib=require('node:zlib');
const {createExportServer}=require('./serve-export.cjs');
const dir=path.resolve(__dirname,'../../.build/cmyk/landing-page/out');
const before=process.argv.includes('--antes');
const folder=path.resolve(__dirname,'../../.build/evidencias-cmyk',before?'antes':'depois');
// KiB gzip dos scripts declarados pelo export padrão, sem integrações opcionais.
const budgets = {
  '/': 270, '/catalogo/': 225, '/catalogo/kit-premium/': 220,
  '/contato/': 230, '/servicos/': 225, '/apps/livro/': 215,
  '/blog/': 180, '/blog/fundamentos/': 180, '/blog/trilha/': 180, '/blog/tutoriais/': 180,
  '/blog/workshop/': 180, '/blog/workshop/capa-dura/': 180,
  '/blog/workshop/pedido-da-grafica/': 180, '/blog/workshop/capa-dura/gabarito-e-viradas/': 180,
  '/blog/calcular-lombada-de-livro/': 205, '/blog/boneco-de-papel-ordem-das-paginas/': 205,
};
const pages = Object.keys(budgets);
const captures = new Set([
  '/', '/blog/', '/catalogo/', '/blog/fundamentos/', '/blog/workshop/',
  '/blog/workshop/capa-dura/', '/blog/calcular-lombada-de-livro/',
  '/blog/workshop/pedido-da-grafica/', '/blog/workshop/capa-dura/gabarito-e-viradas/',
]);
const sizes=new Map();
function jsSize(route) {
  const html=fs.readFileSync(path.join(dir,route,'index.html'),'utf8');
  const sources=new Set([...html.matchAll(/<script\b[^>]*\bsrc="(\/[^"]+\.js)"/g)].map(m=>m[1]));
  let total=0;
  for (const src of sources){
    if (!sizes.has(src)) sizes.set(src,zlib.gzipSync(fs.readFileSync(path.join(dir,decodeURIComponent(src)))).length);
    total+=sizes.get(src);
  }
  return +(total/1024).toFixed(1);
}
async function main(){
  const server=createExportServer(dir);
  const data={}, errors=[];
  fs.mkdirSync(folder,{recursive:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  let browser;
  try {
    browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||'chrome'});
    for(const width of [390,1440]){
      const mobile=width===390;
      const context=await browser.newContext({viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
      await context.addInitScript(()=>localStorage.setItem('hasSeenImmersiveModal','true'));
      await context.route('**/*',route=>{
        const r=route.request();
        return new URL(r.url()).origin===origin&&r.method()==='GET'?route.continue():route.abort();
      });
      const page=await context.newPage();
      let active;
      page.on('pageerror',err=>errors.push([active,err.message.slice(0,110)]));
      for(const route of pages) {
        active=width+'-'+(route.split('/').filter(Boolean).join('-')||'inicio');
        const res=await page.goto(origin+route,{waitUntil:'domcontentloaded',timeout:80000});
        await page.waitForFunction(()=>window.next?.router?.isReady,{},{timeout:35000});
        await page.evaluate(()=>document.fonts.ready);
        await page.waitForTimeout(320);
        const state=await page.evaluate(()=>({
          overflow:document.documentElement.scrollWidth-innerWidth,
          h1:document.querySelectorAll('h1').length,main:document.querySelectorAll('main').length,
          canonical:document.querySelector('link[rel="canonical"]')?.href,
        }));
        data[active]={...state,status:res.status(),jsKiB:jsSize(route)};
        if(!res.ok()||state.overflow>1||state.h1!==1||state.main!==1||!state.canonical)errors.push([active,state]);
        if(!before && data[active].jsKiB>budgets[route])errors.push([active,'KiB gzip',data[active].jsKiB,budgets[route]]);
        if(captures.has(route))
          await page.screenshot({path:path.join(folder,active+'.png')});
        await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
        const issues=await page.evaluate(async()=> (await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>[v.id,v.nodes.length,v.nodes.slice(0,3).map(n=>[n.target[0],n.failureSummary?.slice(0,190)])]));
        if(issues.length)errors.push([active,issues]);
        fs.writeFileSync(path.join(folder,'telas.json'),JSON.stringify({data,errors},null,2));
      }
      await context.close();
    }
    console.log('Rotas e larguras:',Object.keys(data).length,' Alertas:',errors.length);
    if(errors.length)console.log(JSON.stringify(errors).slice(0,2900));
    if(!before)expect(errors).toHaveLength(0);
  } finally {await browser?.close();server.close();server.closeAllConnections()}
}
main().catch(e=>{console.error(e.message?.slice(0,600));process.exitCode=1});
