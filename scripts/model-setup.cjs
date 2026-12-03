// Resumable installation progress; runs independently of Codex or a terminal.
const fs=require('node:fs'),path=require('node:path');
const root=process.env.PC_AGENT_HOME||path.join(process.env.LOCALAPPDATA,'PC-Agent');
const file=path.join(root,'data','model-progress.json');fs.mkdirSync(path.dirname(file),{recursive:true});
let lastWrite=0;function progress(value,force=false){if(!force&&Date.now()-lastWrite<1000)return;lastWrite=Date.now();fs.writeFileSync(file,JSON.stringify({...value,updated:new Date().toISOString()}));}
(async()=>{
  const tags=await(await fetch('http://127.0.0.1:11434/api/tags')).json();
  if(tags.models.some(m=>m.name==='pc-agent:local')){progress({status:'ready'},true);return;}
  const response=await fetch('http://127.0.0.1:11434/api/pull',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({model:'qwen3.5:4b',stream:true}),signal:AbortSignal.timeout(7200000)});
  if(!response.ok)throw new Error(await response.text());let pending='';
  for await(const bytes of response.body){pending+=Buffer.from(bytes).toString('utf8');let index;while((index=pending.indexOf('\n'))>=0){const line=pending.slice(0,index);pending=pending.slice(index+1);if(!line.trim())continue;const data=JSON.parse(line);if(data.error)throw new Error(data.error);progress(data,data.status==='success');}}
  progress({status:'configurando modelo'},true);
  const created=await fetch('http://127.0.0.1:11434/api/create',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({model:'pc-agent:local',from:'qwen3.5:4b',stream:false,parameters:{num_ctx:16384,temperature:0.2}}),signal:AbortSignal.timeout(120000)});
  const result=await created.json();if(!created.ok||result.error)throw new Error(JSON.stringify(result));
  progress({status:'ready'},true);console.log('Modelo pc-agent:local preparado.');
})().catch(e=>{progress({status:'error',error:e.message},true);console.error(e.message);process.exitCode=1;});
