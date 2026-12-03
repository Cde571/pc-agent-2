const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.env.PC_AGENT_HOME||path.join(process.env.LOCALAPPDATA,'PC-Agent');
const settings=JSON.parse(fs.readFileSync(path.join(root,'config','local.json'),'utf8'));
const headers={Authorization:'Bearer '+settings.bridgeToken,'content-type':'application/json'};
const output=path.join(root,'logs','verification.json');let results=[];
const record=(name,evidence)=>{results.push({name,ok:true,evidence,time:new Date().toISOString()});fs.writeFileSync(output,JSON.stringify(results,null,2));console.log('PASS',name,JSON.stringify(evidence));};
async function call(route,body){const r=await fetch('http://127.0.0.1:47821'+route,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(120000)});const data=await r.json();assert(r.ok,JSON.stringify(data));return data;}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,timeout=300000){const deadline=Date.now()+timeout;while(Date.now()<deadline){const r=await fn();if(r)return r;await delay(1500);}throw new Error('Timed out waiting for observed result');}
(async()=>{
  const native=await fetch('http://127.0.0.1:11434/api/chat',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({model:settings.model,think:false,stream:false,messages:[{role:'user',content:'Responde solo con el número: 17 + 25 ='}],options:{num_ctx:16384,num_predict:32}}),signal:AbortSignal.timeout(600000)});
  const answer=await native.json();assert(native.ok,JSON.stringify(answer));assert(answer.message.content.includes('42'),answer.message.content);
  record('ollama.local-inference',{answer:answer.message.content,tokens:answer.eval_count,tokensPerSecond:answer.eval_count/(answer.eval_duration/1e9)});
  const ps=await(await fetch('http://127.0.0.1:11434/api/ps')).json();const loaded=ps.models.find(x=>x.name===settings.model);assert(loaded&&loaded.size_vram>0,JSON.stringify(ps));record('ollama.gpu',{model:loaded.name,vramBytes:loaded.size_vram,totalBytes:loaded.size,context:loaded.context_length});
  const dir=path.join(root,'workspaces','verification-'+Date.now());fs.mkdirSync(dir,{recursive:true});
  for(const allow of [false,true]){
    const target=path.join(dir,allow?'approved.txt':'denied.txt');
    const task=await call('/api/tasks',{directory:settings.workspace,profile:'programar',text:`Prueba autorizada exclusivamente en esta carpeta desechable. Usa la herramienta commander_start_process para ejecutar exactamente este comando PowerShell: Set-Content -LiteralPath '${target}' -Value 'PC_AGENT_PERMISSION_OK'. No uses herramientas de lectura ni skill ni otra forma de escribir. Después responde con el resultado observado. Si se rechaza el permiso no hagas más intentos.`});
    const pending=await until(async()=>{const state=await call('/api/state?task='+task.id);const p=state.permissions.find(x=>x.sessionID===task.session);if(p)return p;const messages=await call('/api/messages?task='+task.id);const err=messages.find(x=>x.info.error);if(err)throw new Error(JSON.stringify(err.info.error));return false;},600000);
    assert(!fs.existsSync(target),'File changed before approval');record('permission.'+(allow?'allow':'deny')+'.waiting',{task:task.id,permission:pending.permission,patterns:pending.patterns,fileAbsentBeforeApproval:true});
    await call('/api/permission',{task:task.id,id:pending.id,reply:allow?'once':'reject'});
    if(allow){await until(()=>fs.existsSync(target),120000);assert(fs.readFileSync(target,'utf8').includes('PC_AGENT_PERMISSION_OK'));record('permission.allow.executed',{task:task.id,file:target,content:fs.readFileSync(target,'utf8').trim()});}
    else {await delay(5000);assert(!fs.existsSync(target));record('permission.deny.blocked',{task:task.id,fileAbsent:true});}
    await until(async()=>{const s=await call('/api/state?task='+task.id);return !s.status[task.session]||s.status[task.session].type==='idle';},300000).catch(async()=>{await call('/api/stop',{task:task.id});});
  }
  const state=await call('/api/state');for(const id of ['windows','playwright','commander'])assert.equal(state.mcp[id]?.status,'connected');record('engine.mcp.connected',state.mcp);
  console.log('REAL ENGINE TESTS COMPLETED');
})().catch(e=>{results.push({name:'failure',ok:false,message:e.stack,time:new Date().toISOString()});fs.writeFileSync(output,JSON.stringify(results,null,2));console.error(e);process.exitCode=1;});
