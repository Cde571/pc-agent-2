const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.env.PC_AGENT_HOME||path.join(process.env.LOCALAPPDATA,'PC-Agent');
const {chromium}=require(path.join(root,'runtime','node_modules','playwright'));
const {installButtons,receiveDraft}=require('../app/chatgpt-bridge.cjs');
const settings=JSON.parse(fs.readFileSync(path.join(root,'config','local.json'),'utf8'));
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true,chromiumSandbox:true});
  try{
    const page=await browser.newPage();await page.exposeBinding('pcAgentDraft',receiveDraft);await page.addInitScript(installButtons);
    // Serve a controlled DOM fixture at this origin; nothing is sent to ChatGPT.
    await page.route('https://chatgpt.com/**',route=>route.fulfill({contentType:'text/html',body:'<title>PC Agent controlled handoff test</title><main><article data-message-author-role="assistant"><p>PC_AGENT_BRIDGE_OK: inspecciona la carpeta de prueba sin modificar archivos.</p></article></main>'}));
    await page.goto('https://chatgpt.com/pc-agent-controlled-test');
    await page.getByRole('button',{name:'Enviar instrucciones a PC Agent',exact:true}).click();await page.getByRole('button',{name:'Borrador enviado · revisa PC Agent',exact:true}).waitFor();
    const state=await (await fetch('http://127.0.0.1:47821/api/state',{headers:{Authorization:'Bearer '+settings.bridgeToken}})).json();
    assert(state.drafts.some(x=>x.text.includes('PC_AGENT_BRIDGE_OK')&&x.source==='chatgpt'));
    assert(!state.tasks.some(x=>x.title.includes('PC_AGENT_BRIDGE_OK')),'Bridge must never execute automatically');
    console.log('PASS bridge: trusted browser click -> production binding -> authenticated local inbox; no automatic execution');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
