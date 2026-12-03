const fs=require('node:fs'),path=require('node:path');
const ROOT=process.env.PC_AGENT_HOME||path.resolve(__dirname,'..');
const {chromium}=require(path.join(ROOT,'runtime','node_modules','playwright'));
const settings=JSON.parse(fs.readFileSync(path.join(ROOT,'config','local.json'),'utf8'));
async function installButtons(){
  if(location.hostname!=='chatgpt.com')return;
  const add=()=>document.querySelectorAll('[data-message-author-role="assistant"]').forEach(message=>{
    if(message.querySelector('[data-pc-agent-send]'))return;
    const button=document.createElement('button');button.dataset.pcAgentSend='true';button.type='button';
    button.textContent='Enviar instrucciones a PC Agent';
    Object.assign(button.style,{display:'block',margin:'16px 0',padding:'8px 12px',background:'#29654b',color:'#fff',border:'1px solid #56856d',borderRadius:'8px',cursor:'pointer',fontSize:'14px'});
    button.addEventListener('click',async event=>{
      if(!event.isTrusted)return;event.preventDefault();event.stopPropagation();
      const clone=message.cloneNode(true);clone.querySelectorAll('[data-pc-agent-send]').forEach(x=>x.remove());
      button.disabled=true;button.textContent='Enviando…';
      try{await window.pcAgentDraft({text:clone.innerText||clone.textContent});button.textContent='Borrador enviado · revisa PC Agent';}
      catch(e){button.disabled=false;button.textContent='Reintentar envío a PC Agent';}
    });message.append(button);
  });
  const start=()=>{add();new MutationObserver(add).observe(document.body,{childList:true,subtree:true});};
  if(document.body)start();else addEventListener('DOMContentLoaded',start,{once:true});
}
async function receiveDraft({page,frame},payload){
  if(frame!==page.mainFrame()||new URL(frame.url()).origin!=='https://chatgpt.com')throw new Error('Origen no autorizado');
  if(typeof payload?.text!=='string'||payload.text.length>100000)throw new Error('Instrucciones no válidas');
  const response=await fetch('http://127.0.0.1:47821/api/inbox',{method:'POST',headers:{Authorization:`Bearer ${settings.bridgeToken}`,'content-type':'application/json'},body:JSON.stringify({source:'chatgpt',text:payload.text})});
  if(!response.ok)throw new Error('PC Agent no está disponible');return response.json();
}
async function main(){
  const browser=await chromium.launchPersistentContext(path.join(ROOT,'data','chatgpt-profile'),{channel:'msedge',headless:false,chromiumSandbox:true,viewport:null,args:['--start-maximized'],acceptDownloads:false});
  // This can only queue a draft. Execution always requires the local UI.
  await browser.exposeBinding('pcAgentDraft',receiveDraft);
  await browser.addInitScript(installButtons);
  const page=browser.pages()[0]||await browser.newPage();await page.goto('https://chatgpt.com/',{timeout:90000,waitUntil:'domcontentloaded'});
  browser.on('close',()=>process.exit(0));
}
module.exports={installButtons,receiveDraft};
if(require.main===module)main().catch(e=>{console.error(e);process.exit(1);});
