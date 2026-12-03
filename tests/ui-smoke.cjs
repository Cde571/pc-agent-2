const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.env.PC_AGENT_HOME||path.join(process.env.LOCALAPPDATA,'PC-Agent');
const {chromium}=require(path.join(root,'runtime','node_modules','playwright'));
const settings=JSON.parse(fs.readFileSync(path.join(root,'config','local.json'),'utf8'));
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:47821/connect/'+settings.uiToken);await page.getByText(/Motor local conectado|Preparando modelo local…/).waitFor();
    assert.equal(await page.title(),'PC Agent');await page.getByRole('button',{name:'Chat local',exact:true}).click();
    await page.getByRole('heading',{name:'Chat local con Ollama'}).waitFor();await page.getByRole('button',{name:'Agente',exact:true}).click();
    const report=path.join(root,'logs','ui-verified.png');await page.screenshot({path:report,fullPage:true});
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);assert(!overflow,'Desktop horizontal overflow');
    await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(root,'logs','ui-mobile.png'),fullPage:true});
    assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),'Mobile horizontal overflow');assert.deepEqual(errors,[]);
    const denied=await fetch('http://127.0.0.1:47821/api/state');assert.equal(denied.status,401);
    const csrf=await page.request.post('http://127.0.0.1:47821/api/inbox',{data:{text:'must not enter'}});assert.equal(csrf.status(),403);
    const origin=await fetch('http://127.0.0.1:47821/api/inbox',{method:'POST',headers:{Authorization:'Bearer '+settings.bridgeToken,Origin:'https://example.com','content-type':'application/json'},body:JSON.stringify({text:'must not enter'})});assert.equal(origin.status,403);
    console.log('PASS UI: desktop/mobile, chat mode, no JS errors, authentication and CSRF/origin checks');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
